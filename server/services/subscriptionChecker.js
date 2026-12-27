import pool from '../db/connection.js';
import dotenv from 'dotenv';
import { sendSubscriptionWarningEmail, sendSubscriptionExpiredEmail } from './resendService.js';
import { SHARED_TOOL_DATABASES, normalizeToolName } from './toolProvisioner.js';
import { hasFeature, TOOL_TO_ENTITLEMENT } from './kelviqService.js';

dotenv.config();

const FRONTEND_URL = process.env.APP_URL || process.env.FRONTEND_URL || 'https://ffufsa.com';

export const PHARMA_CHILD_TABLE_DELETES = [
  { tableName: 'refresh_tokens', parentTable: 'users', fkCol: 'userId' },
  { tableName: 'sale_items', parentTable: 'sales', fkCol: 'saleId' },
  { tableName: 'prescription_items', parentTable: 'prescriptions', fkCol: 'prescriptionId' },
  { tableName: 'po_items', parentTable: 'purchase_orders', fkCol: 'poId' },
  { tableName: 'grn_items', parentTable: 'grns', fkCol: 'grnId' },
  { tableName: 'journal_lines', parentTable: 'journal_entries', fkCol: 'journalEntryId' },
  { tableName: 'payroll_items', parentTable: 'payroll_runs', fkCol: 'payrollRunId' },
];

/**
 * Topologically orders tables so child (referencing) tables are deleted BEFORE parent (referenced) tables,
 * allowing transactional tenant deletion without disabling FOREIGN_KEY_CHECKS.
 */
export function orderTablesForFkSafeDelete(tableNames, fkEdges = []) {
  const uniqueTables = Array.from(new Set(tableNames)).filter((t) => /^[a-zA-Z0-9_]+$/.test(t));
  const tableSet = new Set(uniqueTables);
  // edge: child references parent => child must come BEFORE parent
  const dependents = new Map(uniqueTables.map((t) => [t, new Set()]));
  const inDegree = new Map(uniqueTables.map((t) => [t, 0]));

  for (const edge of fkEdges) {
    const child = edge.childTable;
    const parent = edge.parentTable;
    if (!child || !parent || child === parent) continue;
    if (!tableSet.has(child) || !tableSet.has(parent)) continue;
    if (!dependents.get(child).has(parent)) {
      dependents.get(child).add(parent);
      inDegree.set(parent, (inDegree.get(parent) || 0) + 1);
    }
  }

  const queue = [];
  for (const t of uniqueTables) {
    if ((inDegree.get(t) || 0) === 0) queue.push(t);
  }

  const ordered = [];
  while (queue.length > 0) {
    const current = queue.shift();
    ordered.push(current);
    for (const parent of dependents.get(current) || []) {
      const nextDeg = (inDegree.get(parent) || 0) - 1;
      inDegree.set(parent, nextDeg);
      if (nextDeg === 0) queue.push(parent);
    }
  }

  // Append any cyclic tables (if any exist) at the end
  for (const t of uniqueTables) {
    if (!ordered.includes(t)) ordered.push(t);
  }
  return ordered;
}

/**
 * Safely deletes ONLY a single tenant's rows inside a shared single-database tool
 * (`storedude`, `nextchef`, `pharma`, `weaving`). NEVER executes `DROP DATABASE`
 * and NEVER disables `FOREIGN_KEY_CHECKS`.
 */
export async function purgeTenantRowsFromSharedDb(dbName, userId, toolName) {
  const cleanDb = String(dbName || '').replace(/[^a-zA-Z0-9_]/g, '');
  const cleanTool = normalizeToolName(toolName);
  const expectedShared = SHARED_TOOL_DATABASES[cleanTool];
  if (!expectedShared || cleanDb !== expectedShared) {
    console.warn(`[PURGE SKIPPED] Refusing to purge unrecognized DB '${cleanDb}' for tool '${toolName}'.`);
    return;
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [fkRows] = await conn.query(
      `SELECT TABLE_NAME AS childTable, COLUMN_NAME AS fkCol, REFERENCED_TABLE_NAME AS parentTable
       FROM information_schema.KEY_COLUMN_USAGE
       WHERE TABLE_SCHEMA = ? AND REFERENCED_TABLE_NAME IS NOT NULL`,
      [cleanDb]
    );
    const fkEdges = fkRows.map((r) => ({
      childTable: r.childTable || r.TABLE_NAME,
      fkCol: r.fkCol || r.COLUMN_NAME,
      parentTable: r.parentTable || r.REFERENCED_TABLE_NAME,
    }));

    const selfRefColsByTable = new Map();
    for (const edge of fkEdges) {
      if (edge.childTable === edge.parentTable && /^[a-zA-Z0-9_]+$/.test(edge.fkCol)) {
        if (!selfRefColsByTable.has(edge.childTable)) selfRefColsByTable.set(edge.childTable, new Set());
        selfRefColsByTable.get(edge.childTable).add(edge.fkCol);
      }
    }

    if (cleanTool === 'pharma') {
      const subdomain = `pharma-user${userId}`;
      const [tenants] = await conn.query(
        `SELECT id FROM \`${cleanDb}\`.\`tenants\` WHERE subdomain = ? LIMIT 1`,
        [subdomain]
      );
      if (tenants && tenants.length > 0) {
        const pharmaTenantId = tenants[0].id;

        const [allTables] = await conn.query(
          `SELECT TABLE_NAME AS tbl FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_TYPE = 'BASE TABLE'`,
          [cleanDb]
        );
        const existingTables = new Set(allTables.map((r) => r.tbl || r.TABLE_NAME));

        // 1. Explicitly delete all 7 Pharma child tables via parent joins BEFORE parent tables
        for (const child of PHARMA_CHILD_TABLE_DELETES) {
          if (existingTables.has(child.tableName) && existingTables.has(child.parentTable)) {
            await conn.query(
              `DELETE c FROM \`${cleanDb}\`.\`${child.tableName}\` c
               INNER JOIN \`${cleanDb}\`.\`${child.parentTable}\` p ON c.\`${child.fkCol}\` = p.\`id\`
               WHERE p.\`tenantId\` = ?`,
              [pharmaTenantId]
            );
          }
        }

        // 2. Delete all tenantId-scoped tables in FK-safe child-before-parent order
        const [cols] = await conn.query(
          `SELECT TABLE_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND COLUMN_NAME = 'tenantId'`,
          [cleanDb]
        );
        const tenantTables = cols
          .map((r) => r.TABLE_NAME)
          .filter((t) => t !== 'tenants' && /^[a-zA-Z0-9_]+$/.test(t));
        const orderedTables = orderTablesForFkSafeDelete(tenantTables, fkEdges);

        for (const tbl of orderedTables) {
          const selfCols = selfRefColsByTable.get(tbl);
          if (selfCols) {
            for (const selfCol of selfCols) {
              await conn.query(
                `UPDATE \`${cleanDb}\`.\`${tbl}\` SET \`${selfCol}\` = NULL WHERE \`tenantId\` = ?`,
                [pharmaTenantId]
              );
            }
          }
          await conn.query(`DELETE FROM \`${cleanDb}\`.\`${tbl}\` WHERE \`tenantId\` = ?`, [pharmaTenantId]);
        }

        // 3. Finally delete the tenant record itself
        await conn.query(`DELETE FROM \`${cleanDb}\`.\`tenants\` WHERE id = ?`, [pharmaTenantId]);
      }
    } else {
      // storedude, nextchef, weaving: tables carry integer `tenant_id`
      const [cols] = await conn.query(
        `SELECT TABLE_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND COLUMN_NAME = 'tenant_id'`,
        [cleanDb]
      );
      const tenantTables = cols.map((r) => r.TABLE_NAME).filter((t) => /^[a-zA-Z0-9_]+$/.test(t));
      const orderedTables = orderTablesForFkSafeDelete(tenantTables, fkEdges);

      for (const tbl of orderedTables) {
        const selfCols = selfRefColsByTable.get(tbl);
        if (selfCols) {
          for (const selfCol of selfCols) {
            await conn.query(
              `UPDATE \`${cleanDb}\`.\`${tbl}\` SET \`${selfCol}\` = NULL WHERE \`tenant_id\` = ?`,
              [userId]
            );
          }
        }
        await conn.query(`DELETE FROM \`${cleanDb}\`.\`${tbl}\` WHERE \`tenant_id\` = ?`, [userId]);
      }
    }

    await conn.commit();
    console.log(`[GRACE PERIOD PURGE] Deleted tenant_id=${userId} rows from shared DB '${cleanDb}'.`);
  } catch (err) {
    try { await conn.rollback(); } catch {}
    throw err;
  } finally {
    conn.release();
  }
}

async function hasActiveToolEntitlement(userId, toolName) {
  const cleanTool = normalizeToolName(toolName);
  const entFeature = Object.hasOwn(TOOL_TO_ENTITLEMENT, cleanTool) ? TOOL_TO_ENTITLEMENT[cleanTool] : null;
  if (entFeature) {
    const allowed = await hasFeature(userId, entFeature).catch(() => false);
    if (allowed) return true;
  }

  const [activeSubs] = await pool.query(
    `SELECT tools_accessible FROM subscriptions WHERE user_id = ? AND status = 'active' AND (end_date IS NULL OR end_date > NOW())`,
    [userId]
  );
  for (const sub of activeSubs) {
    let toolsList = [];
    try {
      toolsList = typeof sub.tools_accessible === 'string'
        ? JSON.parse(sub.tools_accessible)
        : (sub.tools_accessible || []);
    } catch {
      toolsList = [];
    }
    if (Array.isArray(toolsList) && toolsList.some((t) => normalizeToolName(t) === cleanTool)) {
      return true;
    }
  }
  return false;
}

export async function checkSubscriptions() {
  try {
    console.log(`[SUBSCRIPTION CHECKER] Running audit at ${new Date().toISOString()}...`);

    const [expiredToolDbs] = await pool.query(`
      SELECT udb.id, udb.user_id, udb.tool_name, udb.database_name
      FROM \`user_databases&businesses\` udb
      WHERE udb.status = 'active'
        AND udb.end_date IS NOT NULL
        AND udb.end_date < NOW()
    `);

    for (const dbRow of expiredToolDbs) {
      try {
        await pool.query(
          `UPDATE \`user_databases&businesses\` SET status = 'suspended', updated_at = NOW() WHERE id = ?`,
          [dbRow.id]
        );
      } catch (err) {
        console.error(`[TOOL EXPIRE ERROR] #${dbRow.id}:`, err.message);
      }
    }

    const [expiredSubs] = await pool.query(`
      SELECT s.id, s.user_id, s.plan_name, s.billing_cycle, s.end_date, u.email, u.full_name
      FROM subscriptions s
      JOIN users u ON u.id = s.user_id
      WHERE s.status = 'active' AND s.end_date IS NOT NULL AND s.end_date < NOW()
    `);

    const processedUsers = new Set();
    for (const sub of expiredSubs) {
      try {
        await pool.query(`UPDATE subscriptions SET status = 'expired', updated_at = NOW() WHERE id = ?`, [sub.id]);
        if (!processedUsers.has(sub.user_id)) {
          processedUsers.add(sub.user_id);
          await sendSubscriptionExpiredEmail({ to: sub.email, fullName: sub.full_name, appUrl: FRONTEND_URL }).catch(() => null);
        }
      } catch (err) {
        console.error(`[SUBSCRIPTION EXPIRE ERROR] #${sub.id}:`, err.message);
      }
    }

    const [warningSubs] = await pool.query(`
      SELECT s.id, s.user_id, s.end_date, s.warning_email_sent_at, u.email, u.full_name,
             DATEDIFF(s.end_date, NOW()) as days_left
      FROM subscriptions s
      JOIN users u ON u.id = s.user_id
      WHERE s.status = 'active'
        AND s.end_date IS NOT NULL
        AND DATEDIFF(s.end_date, NOW()) BETWEEN 1 AND 3
        AND (s.warning_email_sent_at IS NULL OR s.warning_email_sent_at < DATE_SUB(NOW(), INTERVAL 20 HOUR))
    `);

    for (const sub of warningSubs) {
      try {
        const result = await sendSubscriptionWarningEmail({
          to: sub.email,
          fullName: sub.full_name,
          daysLeft: Math.max(1, sub.days_left),
          endDate: sub.end_date,
          appUrl: FRONTEND_URL,
        });
        if (result?.success) {
          await pool.query(`UPDATE subscriptions SET warning_email_sent_at = NOW() WHERE id = ?`, [sub.id]);
        }
      } catch {}
    }

    const [dbsToPurge] = await pool.query(`
      SELECT udb.id, udb.user_id, udb.tool_name, udb.database_name
      FROM \`user_databases&businesses\` udb
      WHERE udb.status = 'inactive' AND udb.scheduled_deletion_date IS NOT NULL AND udb.scheduled_deletion_date < NOW()
    `);

    for (const dbRec of dbsToPurge) {
      try {
        // Check per-tool entitlement (never user-wide subscriptions) before skipping purge/reactivating
        const entitled = await hasActiveToolEntitlement(dbRec.user_id, dbRec.tool_name);
        if (entitled) {
          await pool.query(
            `UPDATE \`user_databases&businesses\` SET status = 'active', scheduled_deletion_date = NULL WHERE id = ?`,
            [dbRec.id]
          );
          continue;
        }
        await purgeTenantRowsFromSharedDb(dbRec.database_name, dbRec.user_id, dbRec.tool_name);
        await pool.query(
          `UPDATE \`user_databases&businesses\` SET status = 'purged', scheduled_deletion_date = NULL WHERE id = ?`,
          [dbRec.id]
        );
      } catch (purgeErr) {
        console.error(`[GRACE PERIOD PURGE ERROR] '${dbRec.database_name}' (user #${dbRec.user_id}):`, purgeErr.message);
      }
    }
  } catch (err) {
    console.error('[SUBSCRIPTION CHECKER CRITICAL ERROR]', err);
  }
}

let checkerInterval = null;

export function startSubscriptionChecker() {
  setTimeout(() => { checkSubscriptions(); }, 5000);
  if (checkerInterval) clearInterval(checkerInterval);
  checkerInterval = setInterval(checkSubscriptions, 60 * 60 * 1000);
  return checkerInterval;
}
