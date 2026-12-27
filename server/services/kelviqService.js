import dotenv from 'dotenv';
import {
  Kelviq,
  environmentFromEnv,
  validateEvent,
  WebhookVerificationError,
} from '@kelviq/node-sdk';
import pool from '../db/connection.js';
import {
  activateToolForUser,
  normalizeToolName,
  suspendToolForUser,
} from './toolProvisioner.js';

dotenv.config({ override: true });

export const KELVIQ_CATALOG = {
  'storedude-pro': {
    planIdentifier: 'storedude-pro',
    kind: 'tool',
    toolName: 'storedude',
    name: 'StoreDude Cloud Pro',
    product: 'storedude-cloud',
    entitlement: 'storedude-cloud-access',
    allowedPeriods: ['MONTHLY'],
    pricesUsd: { MONTHLY: 11 },
    approxPkr: 3000,
    trialDays: 0,
    launchUrl: 'https://storedude.ffufsa.com',
  },
  'nextchef-pro': {
    planIdentifier: 'nextchef-pro',
    kind: 'tool',
    toolName: 'nextchef',
    name: 'NextChef Cloud Pro',
    product: 'nextchef-cloud',
    entitlement: 'nextchef-cloud-access',
    allowedPeriods: ['MONTHLY'],
    pricesUsd: { MONTHLY: 18 },
    approxPkr: 5000,
    trialDays: 0,
    launchUrl: 'https://nextchef.ffufsa.com',
  },
  'pharma-pro': {
    planIdentifier: 'pharma-pro',
    kind: 'tool',
    toolName: 'pharma',
    name: 'SmartBiz Pharma Cloud',
    product: 'smartbiz-pharma',
    entitlement: 'pharma-cloud-access',
    allowedPeriods: ['MONTHLY'],
    pricesUsd: { MONTHLY: 11 },
    approxPkr: 3000,
    trialDays: 0,
    launchUrl: 'https://pharma.ffufsa.com',
  },
  'weavemaster-pro': {
    planIdentifier: 'weavemaster-pro',
    kind: 'tool',
    toolName: 'weaving',
    name: 'WeaveMaster Textile ERP',
    product: 'weavemaster-erp',
    entitlement: 'weavemaster-cloud-access',
    allowedPeriods: ['MONTHLY'],
    pricesUsd: { MONTHLY: 54 },
    approxPkr: 15000,
    trialDays: 0,
    launchUrl: 'https://weaving.ffufsa.com',
  },
};

export const TOOL_TO_PLAN = {
  storedude: 'storedude-pro',
  nextchef: 'nextchef-pro',
  pharma: 'pharma-pro',
  weaving: 'weavemaster-pro',
  weavemaster: 'weavemaster-pro',
};

export const TOOL_TO_ENTITLEMENT = {
  storedude: 'storedude-cloud-access',
  nextchef: 'nextchef-cloud-access',
  pharma: 'pharma-cloud-access',
  weaving: 'weavemaster-cloud-access',
  weavemaster: 'weavemaster-cloud-access',
};

export const KELVIQ_CUSTOMER_PREFIX = 'ffufsa_';

/**
 * Namespaces FFUFSA Kelviq customer IDs (`ffufsa_<userId>`) so FFUFSA and
 * TOOLS SYS can safely share the `Azan` Kelviq organization
 * without user-ID collisions across separate MySQL `users` tables.
 */
export function toKelviqCustomerId(userId) {
  const raw = String(userId ?? '').trim();
  if (!raw) return '';
  if (raw.startsWith(KELVIQ_CUSTOMER_PREFIX)) return raw;
  return `${KELVIQ_CUSTOMER_PREFIX}${raw}`;
}

export function parseFfufsaUserIdFromCustomerId(customerId) {
  const raw = String(customerId ?? '').trim();
  if (!raw.startsWith(KELVIQ_CUSTOMER_PREFIX)) return null;
  const idPart = raw.slice(KELVIQ_CUSTOMER_PREFIX.length);
  if (!/^\d+$/.test(idPart)) return null;
  const num = Number(idPart);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

let kelviqClient = null;

export function getKelviqEnvironment() {
  try {
    return environmentFromEnv(process.env.KELVIQ_ENV);
  } catch (err) {
    console.warn(`[KELVIQ ENV WARNING] ${err.message} Falling back to sandbox.`);
    return 'sandbox';
  }
}

export function getKelviqClient() {
  if (kelviqClient) return kelviqClient;
  const accessToken = (process.env.KELVIQ_SERVER_API_KEY || '').trim();
  if (!accessToken) {
    console.warn('[KELVIQ] KELVIQ_SERVER_API_KEY is not configured; Kelviq API calls disabled.');
    return null;
  }

  kelviqClient = new Kelviq({
    accessToken,
    environment: getKelviqEnvironment(),
  });
  return kelviqClient;
}

function isAlreadyExistsError(err) {
  const msg = String(err?.message || '').toLowerCase();
  const detailsStr = JSON.stringify(err?.details || '').toLowerCase();
  return (
    err?.statusCode === 409 ||
    msg.includes('already exists') ||
    detailsStr.includes('already exists')
  );
}

/**
 * Ensures the signed-in user exists as a Kelviq customer WITH their email address.
 */
export async function ensureKelviqCustomer({ customerId, email, name }) {
  const client = getKelviqClient();
  if (!client) throw new Error('Kelviq client is not configured.');

  const id = toKelviqCustomerId(customerId);
  const numericUserId = parseFfufsaUserIdFromCustomerId(id);
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanName = String(name || '').trim() || undefined;

  if (!id) {
    throw new Error('Customer ID is required for Kelviq billing.');
  }
  if (!cleanEmail) {
    throw new Error('Customer email is required for Kelviq billing.');
  }

  try {
    await client.customers.create({
      customerId: id,
      email: cleanEmail,
      name: cleanName,
    });
  } catch (err) {
    if (isAlreadyExistsError(err) || err?.statusCode === 400) {
      try {
        await client.customers.update({
          customerId: id,
          email: cleanEmail,
          name: cleanName,
        });
      } catch (updateErr) {
        console.warn(`[KELVIQ CUSTOMER UPDATE NOTICE] customerId=${id}:`, updateErr.message);
        if (!isAlreadyExistsError(err)) throw err;
      }
    } else {
      throw err;
    }
  }

  if (numericUserId) {
    await pool.query(
      `UPDATE users SET kelviq_customer_id = ? WHERE id = ? AND (kelviq_customer_id IS NULL OR kelviq_customer_id != ?)`,
      [id, numericUserId, id]
    ).catch(() => null);
  }

  return id;
}

/**
 * Fail-closed entitlement check via Kelviq.
 */
export async function hasFeature(customerId, featureId) {
  const id = toKelviqCustomerId(customerId);
  if (!id) return false;
  const client = getKelviqClient();
  if (!client) return false;

  try {
    const allowed = await client.entitlements.hasAccess({
      customerId: id,
      featureId,
    });
    return Boolean(allowed);
  } catch (err) {
    console.error(`[KELVIQ ENTITLEMENT FAIL-CLOSED] customerId=${id}, featureId=${featureId}:`, err.message);
    return false;
  }
}

export async function getAllEntitlements(customerId) {
  const id = toKelviqCustomerId(customerId);
  if (!id) return {};
  const client = getKelviqClient();
  if (!client) return {};

  try {
    return await client.entitlements.getEntitlements({
      customerId: id,
    });
  } catch (err) {
    console.warn(`[KELVIQ GET ENTITLEMENTS NOTICE] customerId=${id}:`, err.message);
    return {};
  }
}

export async function invalidateCustomerCache(customerId) {
  const client = getKelviqClient();
  const id = toKelviqCustomerId(customerId);
  if (!client || !id) return;
  try {
    await client.entitlements.invalidateCache({ customerId: id });
  } catch (err) {
    console.warn(`[KELVIQ CACHE INVALIDATE NOTICE] customerId=${id}:`, err.message);
  }
}

/**
 * Reconciles active/trialing Kelviq business-system subscriptions into local MySQL
 * (`user_databases&businesses`, `subscriptions`, and tenant database provisioning).
 */
export async function syncCustomerSubscriptionsFromKelviq(userId, fallbackBusinessName = null) {
  const client = getKelviqClient();
  const id = toKelviqCustomerId(userId);
  const numericUserId = parseFfufsaUserIdFromCustomerId(id);
  if (!client || !numericUserId) return { synced: false, subscriptions: [] };

  let activeSubs = [];
  try {
    const res = await client.subscriptions.list({
      customerId: id,
      status: ['active', 'trialing'],
    });
    activeSubs = res?.results || [];
  } catch (err) {
    console.warn(`[KELVIQ SYNC NOTICE] Failed listing subscriptions for user #${numericUserId} (${id}):`, err.message);
    return { synced: false, subscriptions: [] };
  }

  const activeSubIds = new Set(activeSubs.map((s) => s?.id).filter(Boolean));
  const activeToolNames = new Set();

  for (const sub of activeSubs) {
    const planId = sub?.plan?.identifier || '';
    const catalogItem = Object.hasOwn(KELVIQ_CATALOG, planId) ? KELVIQ_CATALOG[planId] : null;
    if (!catalogItem || catalogItem.kind !== 'tool') continue;

    activeToolNames.add(normalizeToolName(catalogItem.toolName));
    const cycle = String(sub?.recurrenceType || sub?.recurrence || 'monthly').toLowerCase().includes('year')
      ? 'yearly'
      : 'monthly';
    const endDate = sub?.billingPeriodEndTime || sub?.endDate || sub?.nextInvoiceDate || null;

    await activateToolForUser({
      userId: numericUserId,
      toolName: catalogItem.toolName,
      businessName: fallbackBusinessName,
      planName: catalogItem.name,
      billingCycle: cycle,
      endDate,
      kelviqSubscriptionId: sub.id,
      priceUsd: catalogItem.pricesUsd[cycle.toUpperCase()] || catalogItem.pricesUsd.MONTHLY || 0,
    });
  }

  // Suspend any Kelviq-backed workspaces whose Kelviq subscription is no longer active/trialing
  try {
    const [kelviqToolRows] = await pool.query(
      `SELECT tool_name, kelviq_subscription_id
       FROM \`user_databases&businesses\`
       WHERE user_id = ? AND status = 'active' AND kelviq_subscription_id IS NOT NULL`,
      [numericUserId]
    );

    let suspendedAny = false;
    for (const row of kelviqToolRows) {
      const normalizedTool = normalizeToolName(row.tool_name);
      if (!activeSubIds.has(row.kelviq_subscription_id) && !activeToolNames.has(normalizedTool)) {
        await suspendToolForUser({
          userId: numericUserId,
          toolName: row.tool_name,
          kelviqSubscriptionId: row.kelviq_subscription_id,
        });
        suspendedAny = true;
      }
    }

    if (suspendedAny) {
      await invalidateCustomerCache(id);
    }
  } catch (suspErr) {
    console.warn(`[KELVIQ SYNC SUSPEND NOTICE] userId=${numericUserId} (${id}):`, suspErr.message);
  }

  return {
    synced: true,
    subscriptions: activeSubs,
  };
}

export async function handleToolCancellationFromEvent({ userId, toolName, kelviqSubscriptionId }) {
  if (!userId) return;
  await suspendToolForUser({
    userId: Number(userId),
    toolName: toolName ? normalizeToolName(toolName) : null,
    kelviqSubscriptionId,
  });
}

export { validateEvent, WebhookVerificationError };
