import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import pool from '../db/connection.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_CONFIG = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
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

export function getTenantDatabaseName(userId, toolName) {
  const cleanTool = normalizeToolName(toolName);
  if (cleanTool === 'weaving') return `weavemaster_user${userId}`;
  return `${cleanTool}_user${userId}`;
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

export async function provisionWeavingDatabase({ userId, businessName }) {
  const dbName = `weavemaster_user${userId}`;
  console.log(`[PROVISIONER] Initializing WeaveMaster database '${dbName}' for user #${userId}...`);

  const rootConn = await getRootConnection();
  try {
    await rootConn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    const [tables] = await rootConn.query(`SHOW TABLES FROM \`${dbName}\`;`);
    if (tables.length > 0) {
      return { success: true, databaseName: dbName, alreadyExists: true };
    }

    const templatePath = path.resolve(__dirname, '../db/templates/weavemaster_template.sql');
    if (!fs.existsSync(templatePath)) {
      throw new Error(`WeaveMaster SQL template not found at: ${templatePath}`);
    }

    let processedSql = fs.readFileSync(templatePath, 'utf8');
    if (businessName) {
      const escapedName = businessName.replace(/'/g, "''");
      processedSql = processedSql.replace("'Weaving Mills'", `'${escapedName}'`);
    }

    const tenantConn = await mysql.createConnection({
      ...DB_CONFIG,
      database: dbName,
      multipleStatements: true,
    });

    try {
      const cleanSql = processedSql
        .split('\n')
        .filter((line) => !line.trim().startsWith('--'))
        .join('\n');
      const statements = cleanSql.split(';').map((s) => s.trim()).filter(Boolean);

      await tenantConn.query('SET FOREIGN_KEY_CHECKS = 0;');
      for (const stmt of statements) {
        try {
          await tenantConn.query(stmt);
        } catch {
          // Ignore minor duplicate/warning statements from template dump
        }
      }

      const adminHash = '$2b$10$wuGkXfjM2SKxtdF6.KVAOeAqX5YL9TXNJr/SNuVzidxCLh4d.YM7m';
      try {
        await tenantConn.query(
          "INSERT INTO `users` (`id`, `login`, `password`, `full_name`, `role_name`, `status`) VALUES (1, 'admin', ?, 'System Administrator', 'ADMIN', 'A') ON DUPLICATE KEY UPDATE `password` = VALUES(`password`), `status` = 'A'",
          [adminHash]
        );
      } catch (adminErr) {
        console.warn(`[PROVISIONER] WeaveMaster admin seed notice: ${adminErr.message}`);
      }

      await tenantConn.query('SET FOREIGN_KEY_CHECKS = 1;');
      return { success: true, databaseName: dbName, alreadyExists: false };
    } finally {
      await tenantConn.end();
    }
  } finally {
    await rootConn.end();
  }
}

export async function provisionStoreDudeDatabase({ userId }) {
  const dbName = `storedude_user${userId}`;
  const rootConn = await getRootConnection();
  try {
    await rootConn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    return { success: true, databaseName: dbName, alreadyExists: false };
  } finally {
    await rootConn.end();
  }
}

export async function provisionNextChefDatabase({ userId, businessName }) {
  const dbName = `nextchef_user${userId}`;
  const nextChefUser = process.env.NEXTCHEF_DB_USER || process.env.DB_USER || 'root';
  const nextChefPassword = process.env.NEXTCHEF_DB_PASSWORD || process.env.DB_PASSWORD || '';

  let rootConn;
  try {
    rootConn = await mysql.createConnection({
      host: DB_CONFIG.host,
      port: DB_CONFIG.port,
      user: nextChefUser,
      password: nextChefPassword,
    });
  } catch {
    rootConn = await getRootConnection();
  }

  try {
    await rootConn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    const [tables] = await rootConn.query(`SHOW TABLES FROM \`${dbName}\`;`);
    if (tables.length > 0) {
      return { success: true, databaseName: dbName, alreadyExists: true };
    }

    const templatePath = path.resolve(__dirname, '../db/templates/nextchef_template.sql');
    if (!fs.existsSync(templatePath)) {
      throw new Error(`Next Chef SQL template not found at: ${templatePath}`);
    }

    let processedSql = fs.readFileSync(templatePath, 'utf8');
    if (businessName) {
      const escapedName = businessName.replace(/'/g, "''");
      processedSql = processedSql.replace("('shop_name', 'Next Chef')", `('shop_name', '${escapedName}')`);
    }

    let tenantConn;
    try {
      tenantConn = await mysql.createConnection({
        host: DB_CONFIG.host,
        port: DB_CONFIG.port,
        user: nextChefUser,
        password: nextChefPassword,
        database: dbName,
        multipleStatements: true,
      });
    } catch {
      tenantConn = await mysql.createConnection({ ...DB_CONFIG, database: dbName, multipleStatements: true });
    }

    try {
      const cleanSql = processedSql.split('\n').filter((l) => !l.trim().startsWith('--')).join('\n');
      const statements = cleanSql.split(';').map((s) => s.trim()).filter(Boolean);
      await tenantConn.query('SET FOREIGN_KEY_CHECKS = 0;');
      for (const stmt of statements) {
        try { await tenantConn.query(stmt); } catch {}
      }
      await tenantConn.query('SET FOREIGN_KEY_CHECKS = 1;');
      return { success: true, databaseName: dbName, alreadyExists: false };
    } finally {
      await tenantConn.end();
    }
  } finally {
    await rootConn.end();
  }
}

export async function provisionPharmaDatabase({ userId, businessName }) {
  const dbName = `pharma_user${userId}`;
  const pharmaUser = process.env.PHARMA_DB_USER || 'AzanPharma';
  const pharmaPassword = process.env.PHARMA_DB_PASSWORD || 'AzanPharma';

  let rootConn;
  try {
    rootConn = await mysql.createConnection({
      host: DB_CONFIG.host,
      port: DB_CONFIG.port,
      user: pharmaUser,
      password: pharmaPassword,
    });
  } catch {
    rootConn = await getRootConnection();
  }

  try {
    await rootConn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    const [tables] = await rootConn.query(`SHOW TABLES FROM \`${dbName}\`;`);
    if (tables.length > 0) {
      return { success: true, databaseName: dbName, alreadyExists: true };
    }

    const templatePath = path.resolve(__dirname, '../db/templates/pharma_template.sql');
    if (!fs.existsSync(templatePath)) {
      throw new Error(`Pharma SQL template not found at: ${templatePath}`);
    }

    const templateSql = fs.readFileSync(templatePath, 'utf8');
    let tenantConn;
    try {
      tenantConn = await mysql.createConnection({
        host: DB_CONFIG.host,
        port: DB_CONFIG.port,
        user: pharmaUser,
        password: pharmaPassword,
        database: dbName,
        multipleStatements: true,
      });
    } catch {
      tenantConn = await mysql.createConnection({ ...DB_CONFIG, database: dbName, multipleStatements: true });
    }

    try {
      const cleanSql = templateSql.split('\n').filter((l) => !l.trim().startsWith('--')).join('\n');
      const statements = cleanSql.split(';').map((s) => s.trim()).filter(Boolean);
      await tenantConn.query('SET FOREIGN_KEY_CHECKS = 0;');
      for (const stmt of statements) {
        try { await tenantConn.query(stmt); } catch {}
      }

      const tenantId = `tenant_u${userId}`;
      const branchId = `branch_main_u${userId}`;
      const roleId = `role_admin_u${userId}`;
      const adminUserId = `user_admin_u${userId}`;
      const bizTitle = businessName || `Pharma User #${userId}`;
      const adminHash = '$2a$12$NqL7C7wJ0B9V8vQhUjV4re3xI8Zk7.Vj6i8yO8V4qR7K0yX5v6o2.';

      await tenantConn.query(
        `INSERT INTO tenants (id, name, subdomain, planId, status, settings, enabledModules, createdAt, updatedAt)
         VALUES (?, ?, ?, 'starter', 'active', '{}', '["inventory","pos","fbr","purchasing","prescriptions","drug-interactions","accounts","payroll","notifications","reports","loyalty","delivery"]', NOW(), NOW())
         ON DUPLICATE KEY UPDATE name = VALUES(name)`,
        [tenantId, bizTitle, `pharma-user${userId}`]
      );
      await tenantConn.query(
        `INSERT INTO branches (id, tenantId, name, isActive, createdAt)
         VALUES (?, ?, 'Main Branch', 1, NOW())
         ON DUPLICATE KEY UPDATE name = VALUES(name)`,
        [branchId, tenantId]
      );
      await tenantConn.query(
        `INSERT INTO roles (id, tenantId, name, permissions, isSystem, createdAt)
         VALUES (?, ?, 'Admin', '[{"action":"manage","resource":"*"}]', 1, NOW())
         ON DUPLICATE KEY UPDATE name = VALUES(name)`,
        [roleId, tenantId]
      );
      await tenantConn.query(
        `INSERT INTO users (id, tenantId, branchId, email, passwordHash, name, roleId, branchAccess, isActive, createdAt, updatedAt)
         VALUES (?, ?, ?, 'admin@demo.com', ?, 'System Administrator', ?, '["*"]', 1, NOW(), NOW())
         ON DUPLICATE KEY UPDATE name = VALUES(name)`,
        [adminUserId, tenantId, branchId, adminHash, roleId]
      );

      await tenantConn.query('SET FOREIGN_KEY_CHECKS = 1;');
      return { success: true, databaseName: dbName, alreadyExists: false };
    } finally {
      await tenantConn.end();
    }
  } finally {
    await rootConn.end();
  }
}

export async function provisionToolDatabase({ userId, toolName, businessName }) {
  const cleanTool = normalizeToolName(toolName);
  if (cleanTool === 'weaving') return provisionWeavingDatabase({ userId, businessName });
  if (cleanTool === 'storedude') return provisionStoreDudeDatabase({ userId, businessName });
  if (cleanTool === 'nextchef') return provisionNextChefDatabase({ userId, businessName });
  if (cleanTool === 'pharma') return provisionPharmaDatabase({ userId, businessName });
  return { success: true, skipped: true, toolName: cleanTool };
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
    defaultBiz,
    dbName,
    planName,
    validCycle,
    ...(hasValidEnd ? [endDateVal] : []),
    kelviqSubscriptionId || null,
  ];

  await pool.query(
    `INSERT INTO \`user_databases&businesses\`
       (user_id, tool_name, business_name, database_name, plan_name, billing_cycle, start_date, end_date, status, scheduled_deletion_date, kelviq_subscription_id)
     VALUES
       (?, ?, ?, ?, ?, ?, NOW(), ${endDateExpr}, 'active', NULL, ?)
     ON DUPLICATE KEY UPDATE
       tool_name = VALUES(tool_name),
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
    whereSql += ' AND (tool_name = ? OR database_name LIKE ?)';
    params.push(cleanTool, `%${cleanTool}%`);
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
