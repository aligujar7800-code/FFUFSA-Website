import pool from '../db/connection.js';

export const SYSTEM_DATABASES = new Set([
  'ffufsa',
  'mysql',
  'information_schema',
  'performance_schema',
  'sys',
]);

export const PHARMA_EXPORT_CHILD_TABLES = [
  { tableName: 'sale_items', parentTable: 'sales', fkCol: 'saleId' },
  { tableName: 'prescription_items', parentTable: 'prescriptions', fkCol: 'prescriptionId' },
  { tableName: 'po_items', parentTable: 'purchase_orders', fkCol: 'poId' },
  { tableName: 'grn_items', parentTable: 'grns', fkCol: 'grnId' },
  { tableName: 'journal_lines', parentTable: 'journal_entries', fkCol: 'journalEntryId' },
  { tableName: 'payroll_items', parentTable: 'payroll_runs', fkCol: 'payrollRunId' },
];

export const REDACTED_KEY_RE = /password|token|secret|session_id|code_hash|verification_code|^code$|^otp$/i;

const SHARED_TOOL_DATABASES = new Set(['storedude', 'nextchef', 'pharma', 'weaving']);

export class WorkspaceUserError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = 'WorkspaceUserError';
    this.statusCode = statusCode;
  }
}

export function isSharedToolDatabase(databaseName = '') {
  return SHARED_TOOL_DATABASES.has(String(databaseName || '').trim().toLowerCase());
}

function resolveToolMeta(databaseName = '', fallbackTool = 'storedude') {
  const dbLower = String(databaseName || '').toLowerCase();
  let resolvedTool = String(fallbackTool || 'storedude').toLowerCase();
  if (dbLower === 'pharma' || dbLower.startsWith('pharma_')) resolvedTool = 'pharma';
  else if (dbLower === 'nextchef' || dbLower.startsWith('nextchef_')) resolvedTool = 'nextchef';
  else if (dbLower === 'weaving' || dbLower.startsWith('weavemaster_') || dbLower.startsWith('weaving_')) resolvedTool = 'weaving';
  else if (dbLower === 'storedude' || dbLower.startsWith('storedude_')) resolvedTool = 'storedude';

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

export async function verifyUserDbOwnership(userId, databaseName, userRole = 'user', requestedTenantId = null) {
  if (!databaseName || typeof databaseName !== 'string' || !/^[a-zA-Z0-9_]+$/.test(databaseName)) {
    return { ok: false, error: 'Invalid database name format.', statusCode: 400 };
  }
  if (SYSTEM_DATABASES.has(databaseName.toLowerCase())) {
    return { ok: false, error: 'Access to system databases is prohibited.', statusCode: 403 };
  }

  if (userRole === 'admin') {
    let query = `
      SELECT udb.id, udb.user_id, udb.tenant_id, udb.database_name, udb.business_name, udb.status, udb.tool_name
      FROM \`user_databases&businesses\` udb
      WHERE udb.database_name = ? AND udb.status != 'purged'
    `;
    const params = [databaseName];
    if (requestedTenantId !== null && requestedTenantId !== undefined && requestedTenantId !== '') {
      const numericTenant = Number(requestedTenantId);
      if (!Number.isInteger(numericTenant) || numericTenant <= 0) {
        return { ok: false, error: 'Invalid tenantId parameter.', statusCode: 400 };
      }
      query += ' AND (udb.tenant_id = ? OR udb.user_id = ?)';
      params.push(numericTenant, numericTenant);
    }
    query += ' LIMIT 1';
    const [rows] = await pool.query(query, params);
    if (rows.length === 0) {
      return { ok: false, error: 'Database is not registered as a managed workspace.', statusCode: 403 };
    }
    return { ok: true, isOwner: true, isAdmin: true, dbInfo: rows[0] };
  }

  const [rows] = await pool.query(
    `SELECT udb.id, udb.user_id, udb.tenant_id, udb.database_name, udb.business_name, udb.status, udb.tool_name
     FROM \`user_databases&businesses\` udb
     WHERE udb.user_id = ? AND udb.database_name = ? AND udb.status != 'purged'
     LIMIT 1`,
    [userId, databaseName]
  );
  if (rows.length === 0) {
    return { ok: false, error: 'You do not have administrative ownership of this database.', statusCode: 403 };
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
      tenantId: r.tenant_id || r.user_id,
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

export async function streamDatabaseJson(userId, databaseName, res, userRole = 'user', requestedTenantId = null) {
  const check = await verifyUserDbOwnership(
    userId,
    databaseName,
    userRole,
    userRole === 'admin' ? requestedTenantId : null
  );
  if (!check.ok) throw new WorkspaceUserError(check.error, check.statusCode || 403);

  const [tables] = await pool.query(
    `SELECT table_name FROM information_schema.tables WHERE table_schema = ? AND table_type = 'BASE TABLE' ORDER BY table_name ASC`,
    [databaseName]
  );
  const { toolName } = resolveToolMeta(databaseName, 'backup');
  const sharedMode = isSharedToolDatabase(databaseName);
  const tenantId = Number(check.dbInfo?.tenant_id || check.dbInfo?.user_id || userId);

  const existingTableSet = new Set();
  const tableColumnsMap = new Map();
  let pharmaTenantId = null;
  if (sharedMode) {
    const [colRows] = await pool.query(
      `SELECT TABLE_NAME AS table_name, COLUMN_NAME AS column_name
       FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = ?`,
      [databaseName]
    );
    for (const row of colRows) {
      const tbl = row.table_name || row.TABLE_NAME;
      const col = row.column_name || row.COLUMN_NAME;
      if (!tableColumnsMap.has(tbl)) tableColumnsMap.set(tbl, new Set());
      tableColumnsMap.get(tbl).add(col);
    }
    if (String(databaseName).toLowerCase() === 'pharma') {
      const [tRows] = await pool.query(
        `SELECT id FROM \`pharma\`.\`tenants\` WHERE subdomain = ? LIMIT 1`,
        [`pharma-user${tenantId}`]
      );
      pharmaTenantId = tRows[0]?.id || null;
    }
  }

  for (const t of tables) {
    const tn = t.table_name || t.TABLE_NAME;
    if (/^[a-zA-Z0-9_]+$/.test(tn)) existingTableSet.add(tn);
  }

  const exportTables = [];
  const pharmaChildMap = new Map(PHARMA_EXPORT_CHILD_TABLES.map((c) => [c.tableName, c]));

  for (const tableName of existingTableSet) {
    if (!sharedMode) {
      exportTables.push({
        tableName,
        sql: `SELECT * FROM \`${databaseName}\`.\`${tableName}\``,
        params: [],
      });
      continue;
    }

    const cols = tableColumnsMap.get(tableName) || new Set();
    if (String(databaseName).toLowerCase() === 'pharma') {
      if (tableName === 'tenants') {
        exportTables.push({
          tableName,
          sql: `SELECT * FROM \`pharma\`.\`tenants\` WHERE \`id\` = ?`,
          params: [pharmaTenantId || '__none__'],
        });
      } else if (cols.has('tenantId')) {
        exportTables.push({
          tableName,
          sql: `SELECT * FROM \`pharma\`.\`${tableName}\` WHERE \`tenantId\` = ?`,
          params: [pharmaTenantId || '__none__'],
        });
      } else if (pharmaChildMap.has(tableName)) {
        const childMeta = pharmaChildMap.get(tableName);
        if (existingTableSet.has(childMeta.parentTable)) {
          exportTables.push({
            tableName,
            sql: `SELECT c.* FROM \`pharma\`.\`${childMeta.tableName}\` c INNER JOIN \`pharma\`.\`${childMeta.parentTable}\` p ON c.\`${childMeta.fkCol}\` = p.\`id\` WHERE p.\`tenantId\` = ?`,
            params: [pharmaTenantId || '__none__'],
          });
        }
      }
    } else if (cols.has('tenant_id')) {
      exportTables.push({
        tableName,
        sql: `SELECT * FROM \`${databaseName}\`.\`${tableName}\` WHERE \`tenant_id\` = ?`,
        params: [tenantId],
      });
    }
  }

  const todayStr = new Date().toISOString().split('T')[0];
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${toolName}_data_${todayStr}.json"`);

  const jsonReplacer = (key, value) => {
    if (typeof value === 'bigint') return value.toString();
    if (key && REDACTED_KEY_RE.test(key) && value !== null && value !== undefined) return '[PROTECTED]';
    return value;
  };

  res.write('{');
  res.write(`"tool":${JSON.stringify(toolName)},`);
  if (sharedMode) {
    res.write(`"tenantId":${JSON.stringify(tenantId)},`);
  }
  res.write(`"exportedAt":${JSON.stringify(new Date().toISOString())},`);
  res.write(`"totalTables":${exportTables.length},`);
  res.write('"tables":{');

  for (let i = 0; i < exportTables.length; i++) {
    const { tableName, sql, params } = exportTables[i];
    const tablePrefix = i === 0 ? '' : ',';
    res.write(`${tablePrefix}${JSON.stringify(tableName)}:[`);
    try {
      const [rows] = await pool.query(sql, params);
      for (let r = 0; r < rows.length; r++) {
        if (r > 0) res.write(',');
        res.write(JSON.stringify(rows[r], jsonReplacer));
      }
    } catch (readErr) {
      console.warn(`[WORKSPACES EXPORT] Skipping unreadable table ${tableName}:`, readErr?.message || readErr);
    }
    res.write(']');
  }
  res.write('}}');
  res.end();
}
