import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { initDatabase } from '../db/init.js';

dotenv.config();

const dbHost = process.env.DB_HOST || '127.0.0.1';
const dbPort = parseInt(process.env.DB_PORT || '3306', 10);
const dbUser = process.env.DB_USER || 'root';
const dbPassword = process.env.DB_PASSWORD;
const sourceDb = process.env.SOURCE_DB_NAME || 'ai_market_place';
const targetDb = process.env.DB_NAME || 'ffufsa';

function resolveToolFromDbName(dbName, fallbackTool) {
  const lower = String(dbName || '').toLowerCase();
  if (lower.startsWith('nextchef_')) return 'nextchef';
  if (lower.startsWith('pharma_')) return 'pharma';
  if (lower.startsWith('weavemaster_') || lower.startsWith('weaving_')) return 'weaving';
  if (lower.startsWith('storedude_')) return 'storedude';
  const cleanFallback = String(fallbackTool || 'storedude').trim().toLowerCase();
  return cleanFallback === 'weavemaster' ? 'weaving' : cleanFallback;
}

function inferOrderToolName(itemTitle = '', itemId = '') {
  const text = `${itemTitle} ${itemId}`.toLowerCase();
  if (text.includes('nextchef') || text.includes('next chef')) return 'nextchef';
  if (text.includes('pharma')) return 'pharma';
  if (text.includes('weavemaster') || text.includes('weaving')) return 'weaving';
  if (text.includes('storedude') || text.includes('store dude')) return 'storedude';
  return null;
}

async function tableExists(conn, schemaName, tableName) {
  const [rows] = await conn.query(
    `SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? LIMIT 1`,
    [schemaName, tableName]
  );
  return rows.length > 0;
}

async function getColumns(conn, schemaName, tableName) {
  const [rows] = await conn.query(`SHOW COLUMNS FROM \`${schemaName}\`.\`${tableName}\``);
  return new Set(rows.map((r) => r.Field));
}

export async function migrateFromAiMarketPlace() {
  await initDatabase();

  const conn = await mysql.createConnection({
    host: dbHost,
    port: dbPort,
    user: dbUser,
    password: dbPassword,
  });

  try {
    const [schemas] = await conn.query(`SHOW DATABASES LIKE ?`, [sourceDb]);
    if (schemas.length === 0) {
      console.log(`[MIGRATE] Source database '${sourceDb}' not found. Skipping data copy.`);
      return;
    }

    // 1. Users (preserving exact IDs so tenant DBs like storedude_user1, nextchef_user17, pharma_user21 remain matched)
    if (await tableExists(conn, sourceDb, 'users')) {
      const userCols = await getColumns(conn, sourceDb, 'users');
      const hasKelviqCust = userCols.has('kelviq_customer_id');
      const [users] = await conn.query(`SELECT * FROM \`${sourceDb}\`.users ORDER BY id ASC`);
      for (const u of users) {
        await conn.query(
          `INSERT IGNORE INTO \`${targetDb}\`.users
             (id, email, password_hash, full_name, role, avatar_url, is_verified, verification_token, verification_token_expires_at,
              last_verified_at, weekly_verification_code, weekly_code_expires_at, reset_password_token, reset_password_expires_at,
              kelviq_customer_id, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            u.id,
            u.email,
            u.password_hash,
            u.full_name,
            u.role || 'user',
            u.avatar_url || null,
            u.is_verified ?? 0,
            u.verification_token || null,
            u.verification_token_expires_at || null,
            u.last_verified_at || null,
            u.weekly_verification_code || null,
            u.weekly_code_expires_at || null,
            u.reset_password_token || null,
            u.reset_password_expires_at || null,
            hasKelviqCust ? (u.kelviq_customer_id || String(u.id)) : String(u.id),
            u.created_at || new Date(),
            u.updated_at || new Date(),
          ]
        );
      }

      const [maxRows] = await conn.query(`SELECT COALESCE(MAX(id), 0) AS maxId FROM \`${targetDb}\`.users`);
      const nextAi = Math.max(Number(maxRows[0]?.maxId || 0) + 1, 22);
      await conn.query(`ALTER TABLE \`${targetDb}\`.users AUTO_INCREMENT = ${nextAi}`);
      console.log(`[MIGRATE] Users migrated: ${users.length} (AUTO_INCREMENT set to ${nextAi}).`);
    }

    // 2. user_databases&businesses (fixing tool_name by database_name prefix)
    if (await tableExists(conn, sourceDb, 'user_databases&businesses')) {
      const udbCols = await getColumns(conn, sourceDb, 'user_databases&businesses');
      const hasKelviqSub = udbCols.has('kelviq_subscription_id');
      const [udbRows] = await conn.query(`SELECT * FROM \`${sourceDb}\`.\`user_databases&businesses\` ORDER BY id ASC`);
      for (const r of udbRows) {
        const fixedToolName = resolveToolFromDbName(r.database_name, r.tool_name);
        await conn.query(
          `INSERT IGNORE INTO \`${targetDb}\`.\`user_databases&businesses\`
             (id, user_id, tool_name, plan_name, billing_cycle, start_date, end_date, business_name, database_name,
              status, scheduled_deletion_date, kelviq_subscription_id, config, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            r.id,
            r.user_id,
            fixedToolName,
            r.plan_name || 'Pro',
            r.billing_cycle || 'monthly',
            r.start_date || null,
            r.end_date || null,
            r.business_name,
            r.database_name,
            r.status || 'active',
            r.scheduled_deletion_date || null,
            hasKelviqSub ? (r.kelviq_subscription_id || null) : null,
            r.config ? (typeof r.config === 'string' ? r.config : JSON.stringify(r.config)) : null,
            r.created_at || new Date(),
            r.updated_at || new Date(),
          ]
        );
      }
      console.log(`[MIGRATE] Tenant workspaces migrated: ${udbRows.length}`);
    }

    // 3. Subscriptions
    if (await tableExists(conn, sourceDb, 'subscriptions')) {
      const subCols = await getColumns(conn, sourceDb, 'subscriptions');
      const hasKelviqSub = subCols.has('kelviq_subscription_id');
      const [subs] = await conn.query(`SELECT * FROM \`${sourceDb}\`.subscriptions ORDER BY id ASC`);
      for (const s of subs) {
        await conn.query(
          `INSERT IGNORE INTO \`${targetDb}\`.subscriptions
             (id, user_id, plan_name, billing_cycle, status, price, tools_accessible, start_date, end_date,
              warning_email_sent_at, canceled_at, kelviq_subscription_id, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            s.id,
            s.user_id,
            s.plan_name || 'Pro',
            s.billing_cycle || 'monthly',
            s.status || 'active',
            s.price ?? 0,
            s.tools_accessible ? (typeof s.tools_accessible === 'string' ? s.tools_accessible : JSON.stringify(s.tools_accessible)) : null,
            s.start_date || new Date(),
            s.end_date || null,
            s.warning_email_sent_at || null,
            s.canceled_at || null,
            hasKelviqSub ? (s.kelviq_subscription_id || null) : null,
            s.created_at || new Date(),
            s.updated_at || new Date(),
          ]
        );
      }
      console.log(`[MIGRATE] Subscriptions migrated: ${subs.length}`);
    }

    // 4. Orders (business tool / tool-subscription orders)
    if (await tableExists(conn, sourceDb, 'orders')) {
      const ordCols = await getColumns(conn, sourceDb, 'orders');
      const hasKlvSess = ordCols.has('kelviq_checkout_session_id');
      const hasKlvSub = ordCols.has('kelviq_subscription_id');
      const hasToolCol = ordCols.has('tool_name');

      const [orders] = await conn.query(`SELECT * FROM \`${sourceDb}\`.orders ORDER BY id ASC`);
      let copiedOrders = 0;
      for (const o of orders) {
        const inferredTool = (hasToolCol && o.tool_name) || inferOrderToolName(o.item_title, o.item_id);
        const isBusinessOrder =
          o.item_type === 'business_tool' ||
          Boolean(inferredTool && inferredTool !== 'studio') ||
          ['growth', 'enterprise'].includes(String(o.item_id || '').toLowerCase());
        if (!isBusinessOrder) continue;

        await conn.query(
          `INSERT IGNORE INTO \`${targetDb}\`.orders
             (id, order_number, user_id, item_type, item_id, item_title, amount, currency, payment_method, payment_status,
              transaction_id, sender_name, sender_account, proof_image, admin_notes, verified_at, verified_by,
              transaction_date, transaction_time, kelviq_checkout_session_id, kelviq_subscription_id, tool_name, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            o.id,
            o.order_number,
            o.user_id,
            o.item_type,
            o.item_id,
            o.item_title,
            o.amount,
            o.currency || 'USD',
            o.payment_method || 'kelviq',
            o.payment_status || 'completed',
            o.transaction_id || null,
            o.sender_name || null,
            o.sender_account || null,
            o.proof_image || null,
            o.admin_notes || null,
            o.verified_at || null,
            o.verified_by || null,
            o.transaction_date || null,
            o.transaction_time || null,
            hasKlvSess ? (o.kelviq_checkout_session_id || null) : null,
            hasKlvSub ? (o.kelviq_subscription_id || null) : null,
            inferredTool,
            o.created_at || new Date(),
          ]
        );
        copiedOrders += 1;
      }
      console.log(`[MIGRATE] Business orders migrated: ${copiedOrders}`);
    }

    // 5. Time Machine OTP Sessions
    if (await tableExists(conn, sourceDb, 'time_machine_otp_sessions')) {
      const [tmRows] = await conn.query(`SELECT * FROM \`${sourceDb}\`.time_machine_otp_sessions ORDER BY id ASC`);
      for (const tm of tmRows) {
        await conn.query(
          `INSERT IGNORE INTO \`${targetDb}\`.time_machine_otp_sessions
             (id, user_id, tool_name, database_name, target_timestamp, code, expires_at, status, safety_file, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            tm.id,
            tm.user_id,
            tm.tool_name || resolveToolFromDbName(tm.database_name, 'storedude'),
            tm.database_name,
            tm.target_timestamp,
            tm.code || tm.code_hash || '000000',
            tm.expires_at,
            tm.status || 'expired',
            tm.safety_file || tm.safety_file_path || null,
            tm.created_at || new Date(),
          ]
        );
      }
      console.log(`[MIGRATE] Time Machine sessions migrated: ${tmRows.length}`);
    }

    // Summary verification counts in targetDb
    console.log(`\n[MIGRATE SUMMARY] Target database '${targetDb}' row counts:`);
    for (const tbl of ['users', 'user_databases&businesses', 'subscriptions', 'orders', 'time_machine_otp_sessions']) {
      const [cnt] = await conn.query(`SELECT COUNT(*) AS count FROM \`${targetDb}\`.\`${tbl}\``);
      console.log(`  - ${tbl}: ${cnt[0].count}`);
    }
  } finally {
    await conn.end();
  }
}

if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('migrate_from_ai_market_place.js')) {
  migrateFromAiMarketPlace()
    .then(() => {
      console.log('[MIGRATE] Completed cleanly.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[MIGRATE ERROR]', err);
      process.exit(1);
    });
}
