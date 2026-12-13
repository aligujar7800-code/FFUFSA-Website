import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import crypto from 'crypto';
import { exec, spawn } from 'child_process';
import { fileURLToPath } from 'url';
import util from 'util';
import dotenv from 'dotenv';
import pool from '../db/connection.js';
import { sendTimeMachineOtpEmail } from './resendService.js';

dotenv.config();

const execAsync = util.promisify(exec);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKUPS_DIR = path.resolve(__dirname, '../backups');

const DB_HOST = process.env.DB_HOST || '127.0.0.1';
const DB_PORT = process.env.DB_PORT || '3306';
const DB_USER = process.env.DB_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD || '';

const BASELINES_DIR = path.join(BACKUPS_DIR, 'baselines');
const SAFETY_DIR = path.join(BACKUPS_DIR, 'safety');
[BACKUPS_DIR, BASELINES_DIR, SAFETY_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

let cachedMysqlBinDir = null;

async function getMysqlBinDir() {
  if (cachedMysqlBinDir) return cachedMysqlBinDir;

  const defaultStandardPath = 'C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin';
  if (fs.existsSync(path.join(defaultStandardPath, 'mysqlbinlog.exe'))) {
    cachedMysqlBinDir = defaultStandardPath;
    return cachedMysqlBinDir;
  }

  try {
    const { stdout } = await execAsync('where mysqlbinlog');
    const firstMatch = stdout.split('\r\n')[0].trim();
    if (firstMatch && fs.existsSync(firstMatch)) {
      cachedMysqlBinDir = path.dirname(firstMatch);
      return cachedMysqlBinDir;
    }
  } catch {}

  cachedMysqlBinDir = defaultStandardPath;
  return cachedMysqlBinDir;
}

let cachedBinlogPattern = null;

async function getBinlogPattern() {
  if (cachedBinlogPattern) return cachedBinlogPattern;
  try {
    const [rows] = await pool.query("SHOW VARIABLES LIKE 'log_bin_basename'");
    if (rows && rows.length > 0 && rows[0].Value) {
      cachedBinlogPattern = `${rows[0].Value}.*`;
      return cachedBinlogPattern;
    }
  } catch (e) {
    console.warn('[TIME MACHINE] Notice reading log_bin_basename:', e.message);
  }
  cachedBinlogPattern = 'C:\\ProgramData\\MySQL\\MySQL Server 8.0\\Data\\*-bin.*';
  return cachedBinlogPattern;
}

async function getTmSessionColumns() {
  try {
    const [cols] = await pool.query('SHOW COLUMNS FROM time_machine_otp_sessions');
    return cols.map((c) => c.Field);
  } catch {
    return [];
  }
}

function resolveToolMeta(databaseName = '', fallbackTool = 'storedude') {
  const dbLower = String(databaseName || '').toLowerCase();
  let resolvedTool = String(fallbackTool || 'storedude').toLowerCase();
  if (dbLower.startsWith('pharma_')) resolvedTool = 'pharma';
  else if (dbLower.startsWith('nextchef_')) resolvedTool = 'nextchef';
  else if (dbLower.startsWith('weavemaster_') || dbLower.startsWith('weaving_')) resolvedTool = 'weaving';
  else if (dbLower.startsWith('storedude_')) resolvedTool = 'storedude';

  const friendlyMap = {
    storedude: 'StoreDude POS',
    nextchef: 'NextChef Cloud',
    pharma: 'SmartBiz Pharma',
    weaving: 'WeaveMaster ERP',
    weavemaster: 'WeaveMaster ERP',
  };
  return {
    toolName: resolvedTool === 'weavemaster' ? 'weaving' : resolvedTool,
    friendlyToolName: friendlyMap[resolvedTool] || 'StoreDude POS',
  };
}

export async function verifyUserDbOwnership(userId, databaseName, userRole = 'user') {
  if (!databaseName || !/^[a-zA-Z0-9_]+$/.test(databaseName)) {
    return { ok: false, error: 'Invalid database name format.' };
  }
  if (userRole === 'admin') {
    return { ok: true, isOwner: true, isAdmin: true };
  }
  const [rows] = await pool.query(
    `SELECT udb.id, udb.user_id, udb.database_name, udb.business_name, udb.status, udb.tool_name
     FROM \`user_databases&businesses\` udb
     WHERE udb.user_id = ? AND udb.database_name = ?
     LIMIT 1`,
    [userId, databaseName]
  );
  if (rows.length === 0) {
    return { ok: false, error: 'You do not have administrative ownership of database' };
  }
  return { ok: true, isOwner: true, dbInfo: rows[0] };
}

export async function getUserDatabases(userId, userRole = 'user') {
  let query = `SELECT udb.* FROM \`user_databases&businesses\` udb`;
  const params = [];
  if (userRole !== 'admin') {
    query += ` WHERE udb.user_id = ? AND udb.status != 'purged'`;
    params.push(userId);
  } else {
    query += ` WHERE udb.status != 'purged'`;
  }
  query += ` ORDER BY udb.created_at DESC`;
  const [rows] = await pool.query(query, params);

  let subQuery = `SELECT * FROM subscriptions WHERE status != 'canceled'`;
  const subParams = [];
  if (userRole !== 'admin') {
    subQuery += ` AND user_id = ?`;
    subParams.push(userId);
  }
  subQuery += ` ORDER BY created_at DESC`;
  const [subs] = await pool.query(subQuery, subParams);

  return rows.map((r) => {
    const { toolName, friendlyToolName } = resolveToolMeta(r.database_name, r.tool_name);
    const userSubs = subs.filter((s) => s.user_id === r.user_id);
    const matchedSub = userSubs.find((s) => {
      let list = [];
      try {
        list = typeof s.tools_accessible === 'string' ? JSON.parse(s.tools_accessible) : (s.tools_accessible || []);
      } catch {
        list = [];
      }
      if (toolName === 'weaving') {
        return list.some((i) => String(i).toLowerCase().includes('weaving') || String(i).toLowerCase().includes('weavemaster'));
      }
      return list.some((i) => String(i).toLowerCase().includes(toolName));
    }) || userSubs[0] || null;

    let daysRemaining = null;
    let isExpiringSoon = false;
    let isExpired = false;
    const planName = r.plan_name || matchedSub?.plan_name || 'Pro';
    const billingCycle = r.billing_cycle || matchedSub?.billing_cycle || 'monthly';
    const endDate = r.end_date || matchedSub?.end_date || null;
    const startDate = r.start_date || matchedSub?.start_date || null;
    let toolStatus = r.status || 'active';

    if (endDate) {
      const diffTime = new Date(endDate).getTime() - Date.now();
      daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (daysRemaining <= 3 && daysRemaining >= 0 && toolStatus === 'active') isExpiringSoon = true;
      if (daysRemaining < 0 || toolStatus === 'suspended' || toolStatus === 'inactive') {
        isExpired = true;
        toolStatus = 'expired';
      }
    } else if (toolStatus === 'inactive' || toolStatus === 'suspended') {
      isExpired = true;
    }

    return {
      id: r.id,
      databaseName: r.database_name,
      businessName: r.business_name || `${friendlyToolName} Workspace`,
      toolName,
      friendlyToolName,
      status: isExpired ? 'expired' : toolStatus,
      planName,
      billingCycle,
      startDate,
      endDate,
      daysRemaining,
      isExpiringSoon,
      isExpired,
      createdAt: r.created_at,
    };
  });
}

export async function getDatabaseTimeline(userId, databaseName, userRole = 'user') {
  const check = await verifyUserDbOwnership(userId, databaseName, userRole);
  if (!check.ok) throw new Error(check.error);

  const [timeRes] = await pool.query('SELECT NOW() as server_time');
  const serverTime = timeRes[0]?.server_time || new Date();
  const [binlogCheck] = await pool.query("SHOW VARIABLES LIKE 'log_bin'");
  const isBinlogActive = binlogCheck[0]?.Value === 'ON';

  const tenantBaseDir = path.join(BASELINES_DIR, databaseName);
  let availableBaselines = [];
  if (fs.existsSync(tenantBaseDir)) {
    availableBaselines = fs.readdirSync(tenantBaseDir)
      .filter((f) => f.startsWith('base_') && f.endsWith('.sql.gz'))
      .map((f) => {
        const stats = fs.statSync(path.join(tenantBaseDir, f));
        return {
          filename: f,
          date: f.replace('base_', '').replace('.sql.gz', ''),
          sizeBytes: stats.size,
          createdAt: stats.mtime,
        };
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  if (availableBaselines.length === 0) {
    captureBaselineForDatabase(databaseName).catch((e) =>
      console.warn(`[TIME MACHINE] Auto-baseline notice for '${databaseName}':`, e.message)
    );
  }

  let recentSafetyCheckpoint = null;
  try {
    const tmCols = await getTmSessionColumns();
    const safetyCol = tmCols.includes('safety_file') ? 'safety_file' : tmCols.includes('safety_file_path') ? 'safety_file_path' : null;
    if (safetyCol) {
      const [safetyRows] = await pool.query(
        `SELECT id, target_timestamp, created_at, \`${safetyCol}\` AS safety_file
         FROM time_machine_otp_sessions
         WHERE user_id = ? AND database_name = ? AND status = 'verified' AND \`${safetyCol}\` IS NOT NULL
         ORDER BY created_at DESC LIMIT 1`,
        [userId, databaseName]
      );
      if (safetyRows.length > 0 && safetyRows[0].safety_file && fs.existsSync(safetyRows[0].safety_file)) {
        recentSafetyCheckpoint = {
          sessionId: safetyRows[0].id,
          restoredTo: safetyRows[0].target_timestamp,
          executedAt: safetyRows[0].created_at,
          safetyFileExists: true,
        };
      }
    }
  } catch (safetyErr) {
    console.warn(`[TIME MACHINE] Safety checkpoint query notice:`, safetyErr.message);
  }

  let earliestRecoverable = serverTime.toISOString();
  if (availableBaselines.length > 0) {
    const oldest = availableBaselines[availableBaselines.length - 1].date;
    earliestRecoverable = new Date(`${oldest}T00:00:00Z`).toISOString();
  }

  return {
    success: true,
    databaseName,
    serverTime,
    isBinlogActive,
    earliestRecoverable,
    latestRecoverable: serverTime.toISOString(),
    baselinesCount: availableBaselines.length,
    recentBaselines: availableBaselines.slice(0, 7),
    canUndo: Boolean(recentSafetyCheckpoint),
    recentSafetyCheckpoint,
  };
}

export async function requestRollbackOtp({
  userId,
  databaseName,
  targetTimestamp,
  localFormatted,
  clientTimezoneOffset,
  userRole = 'user',
}) {
  const check = await verifyUserDbOwnership(userId, databaseName, userRole);
  if (!check.ok) throw new Error(check.error);

  let targetDate = new Date(targetTimestamp);
  if (isNaN(targetDate.getTime())) throw new Error('Invalid target timestamp format.');

  const now = new Date();
  const CLOCK_SKEW_TOLERANCE_MS = 10 * 60 * 1000;
  const dateStr = String(targetTimestamp).trim();
  const hasTimezone = dateStr.endsWith('Z') || /[+-]\d{2}(:?\d{2})?$/.test(dateStr);

  if (!hasTimezone && targetDate.getTime() > now.getTime() + CLOCK_SKEW_TOLERANCE_MS) {
    if (clientTimezoneOffset !== undefined && !isNaN(Number(clientTimezoneOffset))) {
      const adjustedDate = new Date(targetDate.getTime() + Number(clientTimezoneOffset) * 60 * 1000);
      if (adjustedDate.getTime() <= now.getTime() + CLOCK_SKEW_TOLERANCE_MS) {
        targetDate = adjustedDate;
      }
    }
  }

  if (targetDate.getTime() > now.getTime() + CLOCK_SKEW_TOLERANCE_MS) {
    throw new Error('Target timestamp cannot be in the future.');
  }

  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  if (targetDate.getTime() < thirtyDaysAgo.getTime()) {
    throw new Error('Target timestamp cannot exceed the 30-day binary log retention window.');
  }

  let formattedTarget = localFormatted;
  if (!formattedTarget) {
    try {
      formattedTarget = targetDate.toLocaleString('sv-SE').replace('T', ' ');
    } catch {
      formattedTarget = targetDate.toISOString().replace('T', ' ').slice(0, 19);
    }
  }

  const baseDateStr = formattedTarget.split(' ')[0];
  const tenantBaseDir = path.join(BASELINES_DIR, databaseName);
  let hasEligibleBaseline = false;
  let oldestBaselineDate = null;

  if (fs.existsSync(tenantBaseDir)) {
    const files = fs.readdirSync(tenantBaseDir).filter((f) => f.startsWith('base_') && f.endsWith('.sql.gz')).sort();
    if (files.length > 0) {
      oldestBaselineDate = files[0].replace('base_', '').replace('.sql.gz', '');
      hasEligibleBaseline = files.some((f) => f.replace('base_', '').replace('.sql.gz', '') <= baseDateStr);
    }
  }

  if (!hasEligibleBaseline) {
    const todayStr = new Date().toISOString().split('T')[0];
    if (baseDateStr === todayStr) {
      await captureBaselineForDatabase(databaseName);
    } else {
      const hint = oldestBaselineDate
        ? `Your earliest available baseline backup is from ${oldestBaselineDate}.`
        : `No baseline snapshot has been captured for this database yet.`;
      throw new Error(`Cannot rollback to ${baseDateStr}: Point-in-time recovery requires a baseline snapshot taken on or before that date. ${hint}`);
    }
  }

  const [userRows] = await pool.query('SELECT id, email, full_name FROM users WHERE id = ? LIMIT 1', [userId]);
  if (userRows.length === 0) throw new Error('User not found.');
  const user = userRows[0];

  await pool.query(
    `UPDATE time_machine_otp_sessions SET status = 'expired' WHERE user_id = ? AND database_name = ? AND status = 'pending'`,
    [userId, databaseName]
  );

  const code = crypto.randomInt(100000, 999999).toString();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  const { toolName: resolvedToolName, friendlyToolName } = resolveToolMeta(databaseName);

  const tmCols = await getTmSessionColumns();
  const insertFields = ['user_id'];
  const insertPlaceholders = ['?'];
  const insertValues = [userId];
  if (tmCols.includes('tool_name')) {
    insertFields.push('tool_name');
    insertPlaceholders.push('?');
    insertValues.push(resolvedToolName);
  }
  insertFields.push('database_name', 'target_timestamp');
  insertPlaceholders.push('?', '?');
  insertValues.push(databaseName, formattedTarget);

  const codeCol = tmCols.includes('code_hash') ? 'code_hash' : 'code';
  insertFields.push(codeCol, 'expires_at', 'status');
  insertPlaceholders.push('?', '?', "'pending'");
  insertValues.push(code, expiresAt);

  await pool.query(
    `INSERT INTO time_machine_otp_sessions (${insertFields.join(', ')}) VALUES (${insertPlaceholders.join(', ')})`,
    insertValues
  );

  await sendTimeMachineOtpEmail({
    to: user.email,
    fullName: user.full_name,
    code,
    toolName: friendlyToolName,
    databaseName,
    targetTimestamp: formattedTarget,
  });

  const [namePart, domainPart] = user.email.split('@');
  const maskedEmail = `${namePart.slice(0, Math.min(2, namePart.length))}***@${domainPart}`;

  return {
    success: true,
    message: `Verification code sent to ${maskedEmail}`,
    maskedEmail,
    targetTimestamp: formattedTarget,
    expiresAt,
  };
}

export async function verifyAndExecuteRollback({
  userId,
  databaseName,
  code,
  targetTimestamp,
  localFormatted,
  userRole = 'user',
}) {
  const check = await verifyUserDbOwnership(userId, databaseName, userRole);
  if (!check.ok) throw new Error(check.error);

  const cleanCode = (code || '').trim();
  if (!cleanCode || cleanCode.length !== 6) {
    throw new Error('Please provide the valid 6-digit verification code.');
  }

  const tmCols = await getTmSessionColumns();
  const codeCol = tmCols.includes('code_hash') ? 'code_hash' : 'code';

  const [sessions] = await pool.query(
    `SELECT id, user_id, database_name, target_timestamp, \`${codeCol}\` AS code, expires_at, status
     FROM time_machine_otp_sessions
     WHERE user_id = ? AND database_name = ? AND status = 'pending'
     ORDER BY created_at DESC LIMIT 1`,
    [userId, databaseName]
  );
  if (sessions.length === 0) throw new Error('No pending verification session found. Please request a new code.');

  const session = sessions[0];
  if (new Date() > new Date(session.expires_at)) {
    await pool.query("UPDATE time_machine_otp_sessions SET status = 'expired' WHERE id = ?", [session.id]);
    throw new Error('Verification code has expired. Please request a new code.');
  }
  if (cleanCode !== session.code) {
    throw new Error('Invalid verification code. Please check your email and try again.');
  }

  const binDir = await getMysqlBinDir();
  const mysqldumpExe = path.join(binDir, 'mysqldump.exe');
  const mysqlExe = path.join(binDir, 'mysql.exe');
  const mysqlbinlogExe = path.join(binDir, 'mysqlbinlog.exe');

  let targetDateStr;
  if (localFormatted && typeof localFormatted === 'string') {
    targetDateStr = localFormatted.trim();
  } else if (session.target_timestamp) {
    targetDateStr = typeof session.target_timestamp === 'string'
      ? session.target_timestamp.replace('T', ' ').slice(0, 19)
      : new Date(session.target_timestamp).toLocaleString('sv-SE').replace('T', ' ');
  } else if (targetTimestamp) {
    targetDateStr = new Date(targetTimestamp).toLocaleString('sv-SE').replace('T', ' ');
  } else {
    throw new Error('No target timestamp specified for rollback.');
  }

  const baseDateStr = targetDateStr.split(' ')[0];
  const tenantSafetyDir = path.join(SAFETY_DIR, databaseName);
  if (!fs.existsSync(tenantSafetyDir)) fs.mkdirSync(tenantSafetyDir, { recursive: true });
  const safetyFilePath = path.join(tenantSafetyDir, `${databaseName}_safety_${Date.now()}.sql`);

  await execAsync(
    `"${mysqldumpExe}" -h ${DB_HOST} -P ${DB_PORT} -u ${DB_USER} -p${DB_PASSWORD} --single-transaction --no-tablespaces --skip-lock-tables ${databaseName} > "${safetyFilePath}"`
  );

  const targetSafetyCol = tmCols.includes('safety_file_path') ? 'safety_file_path' : 'safety_file';
  await pool.query(`UPDATE time_machine_otp_sessions SET \`${targetSafetyCol}\` = ? WHERE id = ?`, [safetyFilePath, session.id]);

  const tenantBaseDir = path.join(BASELINES_DIR, databaseName);
  if (!fs.existsSync(tenantBaseDir)) fs.mkdirSync(tenantBaseDir, { recursive: true });

  const baseGzFile = path.join(tenantBaseDir, `base_${baseDateStr}.sql.gz`);
  let baseRestored = false;
  let restoredBaseDate = baseDateStr;

  const restoreGzFile = async (gzFile) => {
    const sqlContent = zlib.gunzipSync(fs.readFileSync(gzFile)).toString('utf8');
    const tempRestoreSql = path.join(tenantBaseDir, `temp_restore_${Date.now()}.sql`);
    fs.writeFileSync(tempRestoreSql, sqlContent, 'utf8');
    try {
      await execAsync(`"${mysqlExe}" -h ${DB_HOST} -P ${DB_PORT} -u ${DB_USER} -p${DB_PASSWORD} ${databaseName} < "${tempRestoreSql}"`);
    } finally {
      if (fs.existsSync(tempRestoreSql)) fs.unlinkSync(tempRestoreSql);
    }
  };

  if (fs.existsSync(baseGzFile)) {
    await restoreGzFile(baseGzFile);
    baseRestored = true;
  } else {
    const files = fs.readdirSync(tenantBaseDir).filter((f) => f.startsWith('base_') && f.endsWith('.sql.gz')).sort();
    const prev = files.filter((f) => f.replace('base_', '').replace('.sql.gz', '') <= baseDateStr);
    if (prev.length > 0) {
      const bestBase = prev[prev.length - 1];
      await restoreGzFile(path.join(tenantBaseDir, bestBase));
      baseRestored = true;
      restoredBaseDate = bestBase.replace('base_', '').replace('.sql.gz', '');
    }
  }

  if (!baseRestored) {
    throw new Error(`Rollback aborted: No baseline snapshot found on or before ${baseDateStr}.`);
  }

  const binlogPattern = await getBinlogPattern();
  const startTimeArg = `${restoredBaseDate} 00:00:00`;
  const replayCmd = `"${mysqlbinlogExe}" --database=${databaseName} --start-datetime="${startTimeArg}" --stop-datetime="${targetDateStr}" "${binlogPattern}" | "${mysqlExe}" -h ${DB_HOST} -P ${DB_PORT} -u ${DB_USER} -p${DB_PASSWORD} ${databaseName}`;

  try {
    await execAsync(replayCmd, { shell: 'cmd.exe', maxBuffer: 1024 * 1024 * 50 });
  } catch (replayErr) {
    console.warn('[TIME MACHINE] Binlog execution message:', replayErr.message);
  }

  await pool.query("UPDATE time_machine_otp_sessions SET status = 'verified' WHERE id = ?", [session.id]);
  notifyToolPoolRefresh(databaseName).catch(() => {});

  return {
    success: true,
    message: `Database successfully restored to ${targetDateStr}`,
    restoredTo: targetDateStr,
    safetySessionId: session.id,
    canUndo: true,
  };
}

export async function undoRollback({ userId, databaseName, safetySessionId, userRole = 'user' }) {
  const check = await verifyUserDbOwnership(userId, databaseName, userRole);
  if (!check.ok) throw new Error(check.error);

  const tmCols = await getTmSessionColumns();
  const safetyCol = tmCols.includes('safety_file_path') ? 'safety_file_path' : 'safety_file';
  let sessionQuery = `
    SELECT id, database_name, target_timestamp, \`${safetyCol}\` AS safety_file, status
    FROM time_machine_otp_sessions
    WHERE user_id = ? AND database_name = ? AND \`${safetyCol}\` IS NOT NULL AND status = 'verified'
  `;
  const params = [userId, databaseName];
  if (safetySessionId) {
    sessionQuery += ' AND id = ?';
    params.push(safetySessionId);
  }
  sessionQuery += ' ORDER BY created_at DESC LIMIT 1';

  const [sessions] = await pool.query(sessionQuery, params);
  if (sessions.length === 0) throw new Error('No safety checkpoint found to undo.');
  const session = sessions[0];
  if (!fs.existsSync(session.safety_file)) throw new Error('Safety checkpoint backup file is no longer available on disk.');

  const binDir = await getMysqlBinDir();
  const mysqlExe = path.join(binDir, 'mysql.exe');
  await execAsync(`"${mysqlExe}" -h ${DB_HOST} -P ${DB_PORT} -u ${DB_USER} -p${DB_PASSWORD} ${databaseName} < "${session.safety_file}"`);
  await pool.query("UPDATE time_machine_otp_sessions SET status = 'undone' WHERE id = ?", [session.id]);
  notifyToolPoolRefresh(databaseName).catch(() => {});

  return { success: true, message: 'Rollback undone! Your database has been returned to its pre-restore state.' };
}

export async function generateDatabaseDumpStream(userId, databaseName, userRole = 'user') {
  const check = await verifyUserDbOwnership(userId, databaseName, userRole);
  if (!check.ok) throw new Error(check.error);
  const binDir = await getMysqlBinDir();
  const mysqldumpExe = path.join(binDir, 'mysqldump.exe');
  return spawn(mysqldumpExe, [
    '-h', DB_HOST, '-P', DB_PORT, '-u', DB_USER, `-p${DB_PASSWORD}`,
    '--single-transaction', '--no-tablespaces', '--skip-lock-tables', databaseName,
  ]);
}

export async function streamDatabaseJson(userId, databaseName, res, userRole = 'user') {
  const check = await verifyUserDbOwnership(userId, databaseName, userRole);
  if (!check.ok) throw new Error(check.error);

  const [tables] = await pool.query(
    `SELECT table_name FROM information_schema.tables WHERE table_schema = ? AND table_type = 'BASE TABLE' ORDER BY table_name ASC`,
    [databaseName]
  );
  const { toolName } = resolveToolMeta(databaseName, 'backup');
  const todayStr = new Date().toISOString().split('T')[0];
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${toolName}_data_${todayStr}.json"`);

  const jsonReplacer = (_key, value) => {
    if (typeof value === 'bigint') return value.toString();
    if (_key && /password|token|secret/i.test(_key) && typeof value === 'string') return '[PROTECTED]';
    return value;
  };

  res.write('{\n');
  res.write(`  "tool": ${JSON.stringify(toolName)},\n`);
  res.write(`  "exportedAt": ${JSON.stringify(new Date().toISOString())},\n`);
  res.write(`  "totalTables": ${tables.length},\n`);
  res.write('  "tables": {\n');

  for (let i = 0; i < tables.length; i++) {
    const tableName = tables[i].table_name || tables[i].TABLE_NAME;
    if (!/^[a-zA-Z0-9_]+$/.test(tableName)) continue;
    const isLast = i === tables.length - 1;
    try {
      const [rows] = await pool.query(`SELECT * FROM \`${databaseName}\`.\`${tableName}\``);
      const formattedRows = JSON.stringify(rows, jsonReplacer, 2).replace(/\n/g, '\n    ');
      res.write(`    ${JSON.stringify(tableName)}: ${formattedRows}${isLast ? '' : ','}\n`);
    } catch {
      res.write(`    ${JSON.stringify(tableName)}: []${isLast ? '' : ','}\n`);
    }
  }
  res.write('  }\n}\n');
  res.end();
}

export async function captureBaselineForDatabase(databaseName) {
  try {
    const tenantDir = path.join(BASELINES_DIR, databaseName);
    if (!fs.existsSync(tenantDir)) fs.mkdirSync(tenantDir, { recursive: true });
    const todayStr = new Date().toISOString().split('T')[0];
    const targetGz = path.join(tenantDir, `base_${todayStr}.sql.gz`);
    if (fs.existsSync(targetGz)) return targetGz;

    const binDir = await getMysqlBinDir();
    const mysqldumpExe = path.join(binDir, 'mysqldump.exe');
    const { stdout } = await execAsync(
      `"${mysqldumpExe}" -h ${DB_HOST} -P ${DB_PORT} -u ${DB_USER} -p${DB_PASSWORD} --single-transaction --no-tablespaces --skip-lock-tables ${databaseName}`,
      { maxBuffer: 1024 * 1024 * 100 }
    );
    const compressed = zlib.gzipSync(Buffer.from(stdout, 'utf8'));
    fs.writeFileSync(targetGz, compressed);

    const thirtyDaysAgoStr = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    for (const file of fs.readdirSync(tenantDir)) {
      if (file.startsWith('base_') && file.endsWith('.sql.gz')) {
        const fileDate = file.replace('base_', '').replace('.sql.gz', '');
        if (fileDate < thirtyDaysAgoStr) {
          try { fs.unlinkSync(path.join(tenantDir, file)); } catch {}
        }
      }
    }
    return targetGz;
  } catch (dbErr) {
    console.error(`[TIME MACHINE ERROR] Failed baseline capture for '${databaseName}':`, dbErr.message);
    return null;
  }
}

export async function captureNightlyBaselines() {
  try {
    const [dbs] = await pool.query(`SELECT DISTINCT database_name FROM \`user_databases&businesses\` WHERE status = 'active'`);
    for (const row of dbs) {
      await captureBaselineForDatabase(row.database_name);
    }
  } catch (err) {
    console.error('[TIME MACHINE CRON ERROR]', err.message);
  }
}

async function notifyToolPoolRefresh(databaseName) {
  const ports = [3004, 3008, 3011, 3012];
  for (const port of ports) {
    try {
      fetch(`http://127.0.0.1:${port}/api/internal/refresh-pool`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ databaseName }),
        signal: AbortSignal.timeout(1500),
      }).catch(() => {});
    } catch {}
  }
}

export function startTimeMachineScheduler() {
  setTimeout(() => {
    captureNightlyBaselines().catch((e) => console.warn('[TIME MACHINE] Initial baseline notice:', e.message));
  }, 10000);
  setInterval(() => {
    captureNightlyBaselines().catch((e) => console.error('[TIME MACHINE SCHEDULER ERROR]:', e.message));
  }, 24 * 60 * 60 * 1000);
}
