import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import pool from '../db/connection.js';

dotenv.config();

const DB_CONFIG = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
};

export const SHARED_TOOL_DATABASES = {
  storedude: 'storedude',
  nextchef: 'nextchef',
  pharma: 'pharma',
  weaving: 'weaving',
};

async function getRootConnection() {
  return mysql.createConnection(DB_CONFIG);
}

export function normalizeToolName(toolName = '') {
  const clean = String(toolName || '').trim().toLowerCase();
  if (clean === 'weavemaster' || clean === 'weaving') return 'weaving';
  if (clean === 'storedude') return 'storedude';
  if (clean === 'nextchef') return 'nextchef';
  if (clean === 'pharma') return 'pharma';
  return clean;
}

/**
 * Single shared database name per product (`storedude`, `nextchef`, `pharma`, `weaving`).
 * Per-user tenant isolation is enforced via `tenant_id` / `tenantId` inside each shared DB.
 */
export function getTenantDatabaseName(_userId, toolName) {
  const cleanTool = normalizeToolName(toolName);
  return SHARED_TOOL_DATABASES[cleanTool] || cleanTool;
}

function parseToolsAccessible(rawTools) {
  if (!rawTools) return [];
  try {
    const parsed = typeof rawTools === 'string' ? JSON.parse(rawTools) : rawTools;
    return Array.isArray(parsed)
      ? parsed.map((t) => String(t).toLowerCase()).filter(Boolean)
      : [];
  } catch {
    return [];
  }
}

async function getActiveToolEndDateSummary(userId) {
  const [rows] = await pool.query(
    `SELECT
       COUNT(*) AS activeCount,
       SUM(CASE WHEN end_date IS NULL THEN 1 ELSE 0 END) AS undatedCount,
       MAX(end_date) AS maxEndDate
     FROM \`user_databases&businesses\`
     WHERE user_id = ? AND status = 'active'`,
    [userId]
  );
  const row = rows[0] || {};
  return {
    activeCount: Number(row.activeCount || 0),
    hasUndatedActiveDb: Number(row.undatedCount || 0) > 0,
    maxEndDate: row.maxEndDate || null,
  };
}

/**
 * Ensures the single shared MySQL database exists for a tool (`storedude`, `nextchef`, `pharma`, `weaving`).
 * Individual product servers seed per-tenant rows automatically on first authenticated request.
 */
export async function ensureSharedToolDatabase(toolName) {
  const cleanTool = normalizeToolName(toolName);
  const dbName = SHARED_TOOL_DATABASES[cleanTool];
  if (!dbName) return { success: true, skipped: true, toolName: cleanTool };

  const rootConn = await getRootConnection();
  try {
    await rootConn.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
    return { success: true, databaseName: dbName };
  } finally {
    await rootConn.end();
  }
}

export async function provisionWeavingDatabase({ userId }) {
  const res = await ensureSharedToolDatabase('weaving');
  return { ...res, tenantId: userId };
}

export async function provisionStoreDudeDatabase({ userId }) {
  const res = await ensureSharedToolDatabase('storedude');
  return { ...res, tenantId: userId };
}

export async function provisionNextChefDatabase({ userId }) {
  const res = await ensureSharedToolDatabase('nextchef');
  return { ...res, tenantId: userId };
}

export async function provisionPharmaDatabase({ userId }) {
  const res = await ensureSharedToolDatabase('pharma');
  return { ...res, tenantId: userId };
}

export async function provisionToolDatabase({ userId, toolName, businessName }) {
  const cleanTool = normalizeToolName(toolName);
  if (!SHARED_TOOL_DATABASES[cleanTool]) {
    return { success: true, skipped: true, toolName: cleanTool };
  }
  const res = await ensureSharedToolDatabase(cleanTool);
  return { ...res, tenantId: userId, businessName };
}

export async function activateToolForUser({
  userId,
  toolName,
  businessName = null,
  planName = 'Pro',
  billingCycle = 'monthly',
  endDate = null,
  kelviqSubscriptionId = null,
  priceUsd = 0,
}) {
  const cleanTool = normalizeToolName(toolName);
  const dbName = getTenantDatabaseName(userId, cleanTool);
  const validCycle = String(billingCycle).toLowerCase() === 'yearly' ? 'yearly' : 'monthly';
  const defaultBiz = (businessName && String(businessName).trim()) || `${cleanTool.toUpperCase()} Workspace #${userId}`;
  const endDateVal = endDate ? new Date(endDate) : null;
  const hasValidEnd = Boolean(endDateVal && !Number.isNaN(endDateVal.getTime()));
  const endDateExpr = hasValidEnd
    ? '?'
    : (validCycle === 'yearly' ? 'DATE_ADD(NOW(), INTERVAL 1 YEAR)' : 'DATE_ADD(NOW(), INTERVAL 1 MONTH)');

  const udbParams = [
    userId,
    cleanTool,
    userId,
    defaultBiz,
    dbName,
    planName,
    validCycle,
    ...(hasValidEnd ? [endDateVal] : []),
    kelviqSubscriptionId || null,
  ];

  await pool.query(
    `INSERT INTO \`user_databases&businesses\`
       (user_id, tool_name, tenant_id, business_name, database_name, plan_name, billing_cycle, start_date, end_date, status, scheduled_deletion_date, kelviq_subscription_id)
     VALUES
       (?, ?, ?, ?, ?, ?, ?, NOW(), ${endDateExpr}, 'active', NULL, ?)
     ON DUPLICATE KEY UPDATE
       tenant_id = VALUES(tenant_id),
       database_name = VALUES(database_name),
       business_name = COALESCE(NULLIF(?, ''), business_name),
       plan_name = VALUES(plan_name),
       billing_cycle = VALUES(billing_cycle),
       start_date = IFNULL(start_date, NOW()),
       end_date = VALUES(end_date),
       status = 'active',
       scheduled_deletion_date = NULL,
       kelviq_subscription_id = COALESCE(VALUES(kelviq_subscription_id), kelviq_subscription_id),
       updated_at = NOW()`,
    [...udbParams, businessName ? String(businessName).trim() : '']
  );

  const [existingSubs] = await pool.query(
    `SELECT id, tools_accessible FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`,
    [userId]
  );

  const summary = await getActiveToolEndDateSummary(userId);
  const toolsSet = new Set(existingSubs.length > 0 ? parseToolsAccessible(existingSubs[0].tools_accessible) : []);
  toolsSet.add(cleanTool);
  const toolsJson = JSON.stringify(Array.from(toolsSet));

  if (existingSubs.length > 0) {
    const subEndExpr = summary.maxEndDate ? '?' : endDateExpr;
    const subEndParams = summary.maxEndDate
      ? [summary.maxEndDate]
      : (hasValidEnd ? [endDateVal] : []);

    await pool.query(
      `UPDATE subscriptions
       SET plan_name = ?,
           billing_cycle = ?,
           status = 'active',
           price = COALESCE(?, price),
           tools_accessible = ?,
           start_date = IFNULL(start_date, NOW()),
           end_date = ${subEndExpr},
           kelviq_subscription_id = COALESCE(?, kelviq_subscription_id),
           canceled_at = NULL,
           warning_email_sent_at = NULL,
           updated_at = NOW()
       WHERE id = ?`,
      [
        planName,
        validCycle,
        Number(priceUsd) || null,
        toolsJson,
        ...subEndParams,
        kelviqSubscriptionId || null,
        existingSubs[0].id,
      ]
    );
  } else {
    const insertEndParams = hasValidEnd ? [endDateVal] : [];
    await pool.query(
      `INSERT INTO subscriptions
         (user_id, plan_name, billing_cycle, status, price, tools_accessible, start_date, end_date, kelviq_subscription_id)
       VALUES (?, ?, ?, 'active', ?, ?, NOW(), ${endDateExpr}, ?)`,
      [userId, planName, validCycle, Number(priceUsd) || 0, toolsJson, ...insertEndParams, kelviqSubscriptionId || null]
    );
  }

  const provRes = await provisionToolDatabase({
    userId,
    toolName: cleanTool,
    businessName: businessName || defaultBiz,
  });

  return {
    success: true,
    toolName: cleanTool,
    tenantId: userId,
    databaseName: dbName,
    provisioned: provRes,
  };
}

export async function suspendToolForUser({ userId, toolName = null, kelviqSubscriptionId = null }) {
  const cleanTool = toolName ? normalizeToolName(toolName) : null;

  let whereSql = 'WHERE user_id = ?';
  const params = [userId];
  if (kelviqSubscriptionId) {
    whereSql += ' AND (kelviq_subscription_id = ?';
    params.push(kelviqSubscriptionId);
    if (cleanTool) {
      whereSql += ' OR tool_name = ?)';
      params.push(cleanTool);
    } else {
      whereSql += ')';
    }
  } else if (cleanTool) {
    whereSql += ' AND (tool_name = ? OR database_name = ?)';
    params.push(cleanTool, getTenantDatabaseName(userId, cleanTool));
  }

  await pool.query(
    `UPDATE \`user_databases&businesses\`
     SET status = 'suspended', end_date = NOW(), updated_at = NOW()
     ${whereSql}`,
    params
  );

  const summary = await getActiveToolEndDateSummary(userId);
  const [subRows] = await pool.query(
    `SELECT id, tools_accessible FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`,
    [userId]
  );

  if (subRows.length > 0) {
    const toolsList = parseToolsAccessible(subRows[0].tools_accessible);
    const remainingTools = cleanTool ? toolsList.filter((t) => t !== cleanTool) : toolsList;

    if (summary.activeCount > 0) {
      if (summary.maxEndDate && !summary.hasUndatedActiveDb) {
        await pool.query(
          `UPDATE subscriptions SET tools_accessible = ?, end_date = ?, updated_at = NOW() WHERE id = ?`,
          [JSON.stringify(remainingTools), summary.maxEndDate, subRows[0].id]
        );
      } else {
        await pool.query(
          `UPDATE subscriptions SET tools_accessible = ?, updated_at = NOW() WHERE id = ?`,
          [JSON.stringify(remainingTools), subRows[0].id]
        );
      }
    } else {
      await pool.query(
        `UPDATE subscriptions SET status = 'expired', tools_accessible = ?, end_date = NOW(), updated_at = NOW() WHERE id = ?`,
        [JSON.stringify(remainingTools), subRows[0].id]
      );
    }
  }

  return { success: true, toolName: cleanTool };
}
