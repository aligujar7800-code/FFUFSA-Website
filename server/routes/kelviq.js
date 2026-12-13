import express from 'express';
import pool from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { sendPaymentReceiptEmail } from '../services/resendService.js';
import { activateToolForUser, normalizeToolName } from '../services/toolProvisioner.js';
import {
  KELVIQ_CATALOG,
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

function resolveBaseAppUrl(req) {
  const configured = (process.env.APP_URL || process.env.FRONTEND_URL || 'https://ffufsa.com').replace(/\/+$/, '');
  const origin = String(req.headers.origin || '').trim().replace(/\/+$/, '');
  if (origin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    return origin;
  }
  return configured;
}

function extractCustomerIdFromPayload(data = {}) {
  return (
    data?.customer_id ||
    data?.customerId ||
    data?.customer?.customer_id ||
    data?.customer?.customerId ||
    data?.metadata?.userId ||
    null
  );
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

  // Idempotency check: skip duplicate event IDs
  if (eventId) {
    try {
      const [existing] = await pool.query(
        `SELECT id FROM kelviq_webhook_events WHERE event_id = ? LIMIT 1`,
        [eventId]
      );
      if (existing.length > 0) {
        return res.status(200).json({ received: true, duplicate: true });
      }
      await pool.query(
        `INSERT INTO kelviq_webhook_events (event_id, event_type, payload_json) VALUES (?, ?, ?)`,
        [eventId, eventType, JSON.stringify(event)]
      );
    } catch (dbErr) {
      if (dbErr?.code === 'ER_DUP_ENTRY') {
        return res.status(200).json({ received: true, duplicate: true });
      }
      console.warn('[KELVIQ WEBHOOK IDEMPOTENCY NOTICE]', dbErr.message);
    }
  }

  const customerId = extractCustomerIdFromPayload(data);
  const planIdentifier = extractPlanIdentifierFromPayload(data);
  const subscriptionId = extractSubscriptionIdFromPayload(data);
  const metadata = data?.metadata || {};

  if (customerId) {
    await invalidateCustomerCache(customerId);
  }

  try {
    switch (eventType) {
      case 'checkout.completed': {
        // TODO: Add any extra analytics, referral, or onboarding notifications on checkout.completed.
        const orderNumber = metadata?.orderNumber || null;
        const catalogItem = planIdentifier ? KELVIQ_CATALOG[planIdentifier] : null;
        const numericUserId = customerId && /^\d+$/.test(String(customerId)) ? Number(customerId) : null;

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

      case 'subscription.created': {
        // TODO: Customize welcome onboarding or provisioning hooks for newly created subscriptions.
        const numericUserId = customerId && /^\d+$/.test(String(customerId)) ? Number(customerId) : null;
        if (numericUserId) {
          await syncCustomerSubscriptionsFromKelviq(numericUserId, metadata?.businessName || null);
        }
        break;
      }

      case 'subscription.updated': {
        // TODO: Handle mid-cycle quantity updates or renewal period extensions here.
        const numericUserId = customerId && /^\d+$/.test(String(customerId)) ? Number(customerId) : null;
        if (numericUserId) {
          await syncCustomerSubscriptionsFromKelviq(numericUserId, metadata?.businessName || null);
        }
        break;
      }

      case 'subscription.plan_changed': {
        // TODO: Grant/revoke tier-specific resources or notify user when plan changes.
        const numericUserId = customerId && /^\d+$/.test(String(customerId)) ? Number(customerId) : null;
        if (numericUserId) {
          await syncCustomerSubscriptionsFromKelviq(numericUserId, metadata?.businessName || null);
        }
        break;
      }

      case 'subscription.cancelled': {
        // Fires when the subscription actually ends (not when cancellation is scheduled).
        // TODO: Add win-back email or offboarding cleanup hooks if needed.
        const numericUserId = customerId && /^\d+$/.test(String(customerId)) ? Number(customerId) : null;
        const catalogItem = planIdentifier ? KELVIQ_CATALOG[planIdentifier] : null;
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
        // Fires on a failed subscription renewal.
        // TODO: Send a dunning/payment-retry email prompting the customer to update their card in the Kelviq portal.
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

    const plan = KELVIQ_CATALOG[planIdentifier];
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

    const customerId = String(req.user.id);
    await ensureKelviqCustomer({
      customerId,
      email: req.user.email,
      name: req.user.fullName,
    });

    const baseUrl = resolveBaseAppUrl(req);
    const orderNumber = `KLV-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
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
        userId: customerId,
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

    const customerId = String(req.user.id);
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
    const catalogItem = KELVIQ_CATALOG[order.item_id] || null;

    if (order.payment_status !== 'completed') {
      const syncResult = await syncCustomerSubscriptionsFromKelviq(req.user.id, order.sender_name || null);
      const matchingSub = (syncResult.subscriptions || []).find(
        (sub) => sub?.plan?.identifier === order.item_id
      );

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
    const customerId = String(req.user.id);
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
