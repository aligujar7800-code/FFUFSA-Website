import pool from '../db/connection.js';
import dotenv from 'dotenv';
import { sendSubscriptionWarningEmail, sendSubscriptionExpiredEmail } from './resendService.js';

dotenv.config();

const FRONTEND_URL = process.env.APP_URL || process.env.FRONTEND_URL || 'https://ffufsa.com';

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
      SELECT udb.id, udb.user_id, udb.database_name
      FROM \`user_databases&businesses\` udb
      WHERE udb.status = 'inactive' AND udb.scheduled_deletion_date IS NOT NULL AND udb.scheduled_deletion_date < NOW()
    `);

    for (const dbRec of dbsToPurge) {
      try {
        const [activeSub] = await pool.query(
          `SELECT id FROM subscriptions WHERE user_id = ? AND status = 'active' AND (end_date IS NULL OR end_date > NOW())`,
          [dbRec.user_id]
        );
        if (activeSub.length > 0) {
          await pool.query(`UPDATE \`user_databases&businesses\` SET status = 'active', scheduled_deletion_date = NULL WHERE id = ?`, [dbRec.id]);
          continue;
        }
        const cleanDbName = dbRec.database_name.replace(/[^a-zA-Z0-9_]/g, '');
        if (!cleanDbName.startsWith('storedude_') && !cleanDbName.startsWith('nextchef_') && !cleanDbName.startsWith('weavemaster_') && !cleanDbName.startsWith('pharma_')) {
          continue;
        }
        await pool.query(`DROP DATABASE IF EXISTS \`${cleanDbName}\``);
        await pool.query(`UPDATE \`user_databases&businesses\` SET status = 'purged', scheduled_deletion_date = NULL WHERE id = ?`, [dbRec.id]);
      } catch (purgeErr) {
        console.error(`[GRACE PERIOD PURGE ERROR] '${dbRec.database_name}':`, purgeErr.message);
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
