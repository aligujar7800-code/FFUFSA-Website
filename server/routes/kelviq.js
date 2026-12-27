import express from 'express';
import crypto from 'crypto';
import pool from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { sendPaymentReceiptEmail } from '../services/resendService.js';
import { activateToolForUser, normalizeToolName } from '../services/toolProvisioner.js';
import { resolveBaseAppUrl } from '../utils/security.js';
import {
  KELVIQ_CATALOG,
  KELVIQ_CUSTOMER_PREFIX,
  toKelviqCustomerId,
  parseFfufsaUserIdFromCustomerId,
  getKelviqClient,
  getKelviqEnvironment,
  ensureKelviqCustomer,
  getAllEntitlements,
  invalidateCustomerCache,
  syncCustomerSubscriptionsFromKelviq,
  handleToolCancellationFromEvent,
  validateEvent,
  WebhookVerificationError,
} from '../services/kelviqService.js';

const router = express.Router();
const WEBHOOK_MAX_SKEW_MS = 300 * 1000;

export function getCatalogPlan(planIdentifier) {
  if (typeof planIdentifier !== 'string' || !planIdentifier) return null;
  return Object.hasOwn(KELVIQ_CATALOG, planIdentifier) ? KELVIQ_CATALOG[planIdentifier] : null;
}

export function isWebhookTimestampFresh(rawTimestamp, nowMs = Date.now()) {
  if (rawTimestamp === undefined || rawTimestamp === null) return false;
  const val = Array.isArray(rawTimestamp) ? rawTimestamp[0] : String(rawTimestamp).trim();
  if (!val) return false;

  let tsMs = NaN;
  if (/^\d+(\.\d+)?$/.test(val)) {
    const num = Number(val);
    tsMs = num < 1e12 ? num * 1000 : num;
  } else {
    tsMs = Date.parse(val);
  }

  if (!Number.isFinite(tsMs)) return false;
  return Math.abs(nowMs - tsMs) <= WEBHOOK_MAX_SKEW_MS;
}

function extractCustomerIdFromPayload(data = {}) {
  return (
    data?.customer_id ||
    data?.customerId ||
    data?.customer?.customer_id ||
    data?.customer?.customerId ||
    data?.metadata?.kelviqCustomerId ||
    data?.metadata?.userId ||
    null
  );
}

export function isFfufsaWebhookPayload(customerId, metadata = {}) {
  const rawCust = String(customerId ?? '').trim();
  if (rawCust.startsWith(KELVIQ_CUSTOMER_PREFIX)) return true;
  if (metadata && metadata.app === 'ffufsa') return true;
  return false;
}

function extractPlanIdentifierFromPayload(data = {}) {
  return (
    data?.plan?.identifier ||
    data?.plan_identifier ||
    data?.planIdentifier ||
    data?.metadata?.planIdentifier ||
    null
  );
}

function extractSubscriptionIdFromPayload(data = {}) {
  return (
    data?.subscription_id ||
    data?.subscriptionId ||
    (typeof data?.subscription === 'string' ? data.subscription : data?.subscription?.id) ||
    (String(data?.id || '').startsWith('sub') ? data.id : null) ||
    null
  );
}

/**
 * Raw-body Webhook Handler (mounted BEFORE express.json() in server.js)
 * Route: POST /api/kelviq/webhooks
 */
export async function kelviqWebhookHandler(req, res) {
  const secret = (process.env.KELVIQ_WEBHOOK_SECRET || '').trim();
  if (!secret) {
    console.error('[KELVIQ WEBHOOK] KELVIQ_WEBHOOK_SECRET is not configured.');
    return res.status(403).json({ success: false, error: 'Webhook secret not configured.' });
  }

  // Reject stale webhook-timestamp (> 300s skew) to prevent replay attacks
  if (!isWebhookTimestampFresh(req.headers['webhook-timestamp'])) {
    console.warn('[KELVIQ WEBHOOK] Rejected stale or missing webhook-timestamp header.');
    return res.status(403).json({ success: false, error: 'Stale or invalid webhook timestamp.' });
  }

  let event;
  try {
    event = validateEvent(req.body, req.headers, secret);
  } catch (err) {
    if (err instanceof WebhookVerificationError) {
      console.warn('[KELVIQ WEBHOOK] Signature verification failed:', err.message);
      return res.status(403).json({ success: false, error: 'Invalid webhook signature.' });
    }
    console.error('[KELVIQ WEBHOOK] Payload error:', err.message);
    return res.status(403).json({ success: false, error: 'Invalid webhook payload.' });
  }

  const eventId = String(event.id || event.event_id || req.headers['webhook-id'] || '').trim();
  const eventType = String(event.type || event.event_type || 'unknown').trim();
  const data = event.data || event.payload || {};

  const customerId = extractCustomerIdFromPayload(data);
  const planIdentifier = extractPlanIdentifierFromPayload(data);
  const subscriptionId = extractSubscriptionIdFromPayload(data);
  const metadata = data?.metadata || {};

  // Shared Kelviq org isolation: ignore events belonging to other apps (e.g. aitoolssystem raw numeric customerIds)
  if (!isFfufsaWebhookPayload(customerId, metadata)) {
    return res.status(200).json({ received: true, ignored: true, reason: 'non_ffufsa_customer' });
  }

  const numericUserId = parseFfufsaUserIdFromCustomerId(customerId)
    || (metadata?.app === 'ffufsa' && metadata?.userId && /^\d+$/.test(String(metadata.userId)) ? Number(metadata.userId) : null);

  // Idempotency check (fail closed on DB errors so paid webhooks are retried rather than dropped/duplicated)
  let idempotencyInserted = false;
  if (eventId) {
    try {
      await pool.query(
        `INSERT INTO kelviq_webhook_events (event_id, event_type, payload_json) VALUES (?, ?, ?)`,
        [eventId, eventType, JSON.stringify(event)]
      );
      idempotencyInserted = true;
    } catch (dbErr) {
      if (dbErr?.code === 'ER_DUP_ENTRY') {
        return res.status(200).json({ received: true, duplicate: true });
      }
      console.error('[KELVIQ WEBHOOK IDEMPOTENCY ERROR]', dbErr.message);
      return res.status(500).json({ success: false, error: 'Webhook idempotency check unavailable.' });
    }
  }

  try {
    if (customerId) {
      await invalidateCustomerCache(customerId);
    }

    switch (eventType) {
      case 'checkout.completed': {
        const orderNumber = metadata?.orderNumber || null;
        const catalogItem = getCatalogPlan(planIdentifier);

        if (orderNumber) {
          await pool.query(
            `UPDATE orders
             SET payment_status = 'completed',
                 verified_at = NOW(),
                 kelviq_subscription_id = COALESCE(?, kelviq_subscription_id),
                 transaction_id = COALESCE(transaction_id, ?)
             WHERE order_number = ?`,
            [subscriptionId, data?.id || eventId || `KLV-${Date.now()}`, orderNumber]
          );
        }

        if (numericUserId && catalogItem?.kind === 'tool') {
          const cycle = String(metadata?.chargePeriod || 'MONTHLY').toLowerCase() === 'yearly' ? 'yearly' : 'monthly';
          await activateToolForUser({
            userId: numericUserId,
            toolName: catalogItem.toolName,
            businessName: metadata?.businessName || null,
            planName: catalogItem.name,
            billingCycle: cycle,
            endDate: data?.billing_period_end_time || data?.end_date || null,
            kelviqSubscriptionId: subscriptionId,
            priceUsd: catalogItem.pricesUsd[cycle.toUpperCase()] || catalogItem.pricesUsd.MONTHLY || 0,
          });
        }

        if (numericUserId && catalogItem) {
          const [users] = await pool.query(`SELECT email, full_name FROM users WHERE id = ? LIMIT 1`, [numericUserId]);
          if (users.length > 0 && users[0].email) {
            await sendPaymentReceiptEmail({
              to: users[0].email,
              fullName: users[0].full_name,
              orderNumber: orderNumber || subscriptionId || 'KELVIQ-ORDER',
              amount: catalogItem.pricesUsd?.[String(metadata?.chargePeriod || 'MONTHLY').toUpperCase()] ?? 0,
              currency: 'USD',
              planName: catalogItem.name,
              billingCycle: String(metadata?.chargePeriod || 'monthly').toLowerCase(),
              endDate: data?.billing_period_end_time || null,
              launchUrl: catalogItem.launchUrl,
              provider: 'Kelviq',
            }).catch((mailErr) => console.warn('[KELVIQ RECEIPT EMAIL NOTICE]', mailErr.message));
          }
        }
        break;
      }

      case 'subscription.created':
      case 'subscription.updated':
      case 'subscription.plan_changed': {
        if (numericUserId) {
          await syncCustomerSubscriptionsFromKelviq(numericUserId, metadata?.businessName || null);
        }
        break;
      }

      case 'subscription.cancelled': {
        const catalogItem = getCatalogPlan(planIdentifier);
        if (numericUserId) {
          await handleToolCancellationFromEvent({
            userId: numericUserId,
            toolName: catalogItem?.toolName || null,
            kelviqSubscriptionId: subscriptionId,
          });
        }
        break;
      }

      case 'invoice.payment_failed': {
        console.warn(`[KELVIQ RENEWAL FAILED] customerId=${customerId}, plan=${planIdentifier}, sub=${subscriptionId}`);
        if (subscriptionId) {
          await pool.query(
            `UPDATE subscriptions SET status = 'past_due', updated_at = NOW() WHERE kelviq_subscription_id = ?`,
            [subscriptionId]
          ).catch(() => null);
        }
        break;
      }

      default:
        console.log(`[KELVIQ WEBHOOK] Unhandled event type: ${eventType}`);
    }

    return res.status(200).json({ received: true, eventType });
  } catch (err) {
    // Delete idempotency row on processing failure so Kelviq retries are not silently dropped as duplicates
    if (idempotencyInserted && eventId) {
      await pool.query(`DELETE FROM kelviq_webhook_events WHERE event_id = ?`, [eventId]).catch(() => null);
    }
    console.error(`[KELVIQ WEBHOOK PROCESS ERROR] (${eventType}):`, err);
    return res.status(500).json({ success: false, error: 'Failed to process webhook event.' });
  }
}

router.get('/catalog', (_req, res) => {
  return res.status(200).json({
    success: true,
    environment: getKelviqEnvironment(),
    plans: KELVIQ_CATALOG,
  });
});

router.post('/checkout', requireAuth, async (req, res) => {
  try {
    const {
      planIdentifier,
      chargePeriod = 'MONTHLY',
      businessName = '',
      uiMode = 'embedded',
      redirect = false,
    } = req.body || {};

    const plan = getCatalogPlan(planIdentifier);
    if (!plan) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or unsupported plan selected.',
      });
    }

    const period = String(chargePeriod || 'MONTHLY').toUpperCase();
    if (!plan.allowedPeriods.includes(period)) {
      return res.status(400).json({
        success: false,
        error: `Billing period '${period}' is not available for ${plan.name}.`,
      });
    }

    const client = getKelviqClient();
    if (!client) {
      return res.status(503).json({
        success: false,
        error: 'Kelviq billing is not configured on this server.',
      });
    }

    const customerId = toKelviqCustomerId(req.user.id);
    await ensureKelviqCustomer({
      customerId,
      email: req.user.email,
      name: req.user.fullName,
    });

    const baseUrl = resolveBaseAppUrl(req);
    const orderNumber = `FFU-${Date.now()}-${crypto.randomInt(1000, 10000)}`;
    const successUrl = `${baseUrl}/checkout?status=success&order=${encodeURIComponent(orderNumber)}&plan=${encodeURIComponent(planIdentifier)}`;
    const cancelUrl = `${baseUrl}/checkout?status=cancel&order=${encodeURIComponent(orderNumber)}&plan=${encodeURIComponent(planIdentifier)}`;
    const cleanBusinessName = String(businessName || '').trim().slice(0, 120);

    const sessionPayload = {
      planIdentifier,
      chargePeriod: period,
      customerId,
      email: req.user.email,
      lockEmail: true,
      uiMode: uiMode === 'hosted' ? 'hosted' : 'embedded',
      successUrl,
      cancelUrl,
      metadata: {
        app: 'ffufsa',
        kelviqCustomerId: customerId,
        userId: String(req.user.id),
        orderNumber,
        planIdentifier,
        chargePeriod: period,
        kind: 'tool',
        toolName: plan.toolName,
        businessName: cleanBusinessName,
      },
    };

    const session = await client.checkout.createSession(sessionPayload);
    const amountUsd = plan.pricesUsd[period] ?? 0;

    await pool.query(
      `INSERT INTO orders
         (order_number, user_id, item_type, item_id, item_title, amount, currency, payment_method, payment_status, kelviq_checkout_session_id, tool_name, sender_name)
       VALUES (?, ?, 'business_tool', ?, ?, ?, 'USD', 'kelviq', 'pending', ?, ?, ?)`,
      [
        orderNumber,
        req.user.id,
        planIdentifier,
        `${plan.name} (${period})`,
        amountUsd,
        session.checkoutSessionId || null,
        plan.toolName,
        cleanBusinessName || req.user.fullName || null,
      ]
    );

    if (redirect === true && session.checkoutUrl) {
      return res.redirect(303, session.checkoutUrl);
    }

    return res.status(200).json({
      success: true,
      orderNumber,
      checkoutSessionId: session.checkoutSessionId,
      checkoutUrl: session.checkoutUrl,
      planIdentifier,
      chargePeriod: period,
      amountUsd,
    });
  } catch (err) {
    console.error('[KELVIQ CHECKOUT ERROR]', err);
    return res.status(err?.statusCode === 400 ? 400 : 500).json({
      success: false,
      error: err.message || 'Failed to create Kelviq checkout session.',
    });
  }
});

router.post('/portal', requireAuth, async (req, res) => {
  try {
    const client = getKelviqClient();
    if (!client) {
      return res.status(503).json({ success: false, error: 'Kelviq billing is not configured.' });
    }

    const customerId = toKelviqCustomerId(req.user.id);
    if (!req.user.email) {
      return res.status(400).json({
        success: false,
        code: 'MISSING_EMAIL',
        error: 'An email address on your account is required to open the billing portal.',
      });
    }

    await ensureKelviqCustomer({
      customerId,
      email: req.user.email,
      name: req.user.fullName,
    });

    const portalSession = await client.portal.createSession({ customerId });
    const portalUrl = portalSession?.customerPortalUrl && portalSession?.token
      ? `${portalSession.customerPortalUrl}?token=${encodeURIComponent(portalSession.token)}`
      : portalSession?.customerPortalUrl;

    if (!portalUrl) {
      return res.status(400).json({
        success: false,
        code: 'PORTAL_UNAVAILABLE',
        error: 'Billing portal is unavailable until you have an active billing record.',
      });
    }

    return res.status(200).json({
      success: true,
      portalUrl,
    });
  } catch (err) {
    if (err?.statusCode === 400 || err?.statusCode === 404) {
      return res.status(400).json({
        success: false,
        code: 'NO_BILLING_PROFILE',
        error: err.message || 'No Kelviq billing profile or subscription found yet for your account.',
      });
    }
    console.error('[KELVIQ PORTAL ERROR]', err);
    return res.status(500).json({
      success: false,
      error: 'Failed to open Kelviq billing portal.',
    });
  }
});

router.get('/session-status/:orderNumber', requireAuth, async (req, res) => {
  try {
    const { orderNumber } = req.params;
    const [orders] = await pool.query(
      `SELECT * FROM orders WHERE order_number = ? AND user_id = ? LIMIT 1`,
      [orderNumber, req.user.id]
    );

    if (orders.length === 0) {
      return res.status(404).json({ success: false, error: 'Order not found.' });
    }

    let order = orders[0];
    const catalogItem = getCatalogPlan(order.item_id);

    if (order.payment_status !== 'completed') {
      const syncResult = await syncCustomerSubscriptionsFromKelviq(req.user.id, order.sender_name || null);
      const subs = syncResult.subscriptions || [];

      // Collect subscription IDs already bound to OTHER completed orders so we never falsely match an older plan
      const [claimedRows] = await pool.query(
        `SELECT kelviq_subscription_id FROM orders WHERE user_id = ? AND id != ? AND payment_status = 'completed' AND kelviq_subscription_id IS NOT NULL`,
        [req.user.id, order.id]
      );
      const claimedSubIds = new Set(claimedRows.map((r) => r.kelviq_subscription_id));
      const orderCreatedMs = order.created_at ? new Date(order.created_at).getTime() : 0;

      const matchingSub = subs.find((sub) => {
        if (!sub) return false;
        if (order.kelviq_subscription_id && sub.id === order.kelviq_subscription_id) return true;
        if (order.kelviq_checkout_session_id && sub.checkoutSessionId && sub.checkoutSessionId === order.kelviq_checkout_session_id) {
          return true;
        }
        if (sub.metadata?.orderNumber && sub.metadata.orderNumber === order.order_number) return true;
        // Fallback only for a newly created unclaimed subscription created at/after this checkout order
        if (sub.plan?.identifier === order.item_id && sub.id && !claimedSubIds.has(sub.id)) {
          const subTimeMs = Date.parse(sub.createdOn || sub.startDate || '');
          if (Number.isFinite(subTimeMs) && orderCreatedMs > 0 && subTimeMs >= orderCreatedMs - 60_000) {
            return true;
          }
        }
        return false;
      });

      if (matchingSub) {
        await pool.query(
          `UPDATE orders
           SET payment_status = 'completed',
               verified_at = NOW(),
               kelviq_subscription_id = COALESCE(?, kelviq_subscription_id)
           WHERE id = ?`,
          [matchingSub.id || null, order.id]
        );
        const [refreshed] = await pool.query(`SELECT * FROM orders WHERE id = ? LIMIT 1`, [order.id]);
        if (refreshed.length > 0) order = refreshed[0];
        await invalidateCustomerCache(req.user.id);
      }
    }

    return res.status(200).json({
      success: true,
      orderNumber: order.order_number,
      planIdentifier: order.item_id,
      planName: catalogItem?.name || order.item_title,
      toolName: catalogItem?.toolName || order.tool_name || null,
      launchUrl: catalogItem?.launchUrl || '/dashboard',
      paymentStatus: order.payment_status,
      isCompleted: order.payment_status === 'completed',
    });
  } catch (err) {
    console.error('[KELVIQ SESSION STATUS ERROR]', err);
    return res.status(500).json({ success: false, error: 'Failed to check order status.' });
  }
});

router.get('/my-access', requireAuth, async (req, res) => {
  try {
    const customerId = toKelviqCustomerId(req.user.id);
    await syncCustomerSubscriptionsFromKelviq(req.user.id).catch(() => null);

    const [dbRows] = await pool.query(
      `SELECT tool_name, business_name, database_name, plan_name, billing_cycle, status, end_date
       FROM \`user_databases&businesses\`
       WHERE user_id = ? AND status != 'purged'`,
      [req.user.id]
    );

    const entitlements = await getAllEntitlements(customerId);
    const toolConfig = {
      storedude: { planIdentifier: 'storedude-pro', launchUrl: 'https://storedude.ffufsa.com', entitlement: 'storedude-cloud-access' },
      nextchef: { planIdentifier: 'nextchef-pro', launchUrl: 'https://nextchef.ffufsa.com', entitlement: 'nextchef-cloud-access' },
      pharma: { planIdentifier: 'pharma-pro', launchUrl: 'https://pharma.ffufsa.com', entitlement: 'pharma-cloud-access' },
      weaving: { planIdentifier: 'weavemaster-pro', launchUrl: 'https://weaving.ffufsa.com', entitlement: 'weavemaster-cloud-access' },
    };

    const tools = {};
    for (const [toolKey, cfg] of Object.entries(toolConfig)) {
      const dbMatch = dbRows.find((r) => {
        const prefix = String(r.database_name || '').split('_')[0];
        const normalizedPrefix = normalizeToolName(prefix);
        if (['storedude', 'nextchef', 'pharma', 'weaving'].includes(normalizedPrefix)) {
          return normalizedPrefix === toolKey;
        }
        return normalizeToolName(r.tool_name) === toolKey;
      });
      const isDbActive = Boolean(
        dbMatch &&
        dbMatch.status === 'active' &&
        (!dbMatch.end_date || new Date(dbMatch.end_date).getTime() > Date.now())
      );
      const hasKelviqEnt = Boolean(entitlements[cfg.entitlement]?.hasAccess);
      tools[toolKey] = {
        active: isDbActive || hasKelviqEnt,
        status: isDbActive ? 'active' : (dbMatch?.status || (hasKelviqEnt ? 'active' : 'inactive')),
        businessName: dbMatch?.business_name || null,
        databaseName: dbMatch?.database_name || null,
        endDate: dbMatch?.end_date || null,
        planIdentifier: cfg.planIdentifier,
        launchUrl: cfg.launchUrl,
      };
    }

    return res.status(200).json({
      success: true,
      tools,
    });
  } catch (err) {
    console.error('[KELVIQ MY ACCESS ERROR]', err);
    return res.status(500).json({ success: false, error: 'Failed to load Kelviq access state.' });
  }
});

export default router;
