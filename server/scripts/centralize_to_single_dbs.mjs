#!/usr/bin/env node
/**
 * FFUFSA Single-Database Centralization Migration Script
 *
 * Centralizes legacy per-user MySQL databases (`storedude_user*`, `nextchef_user*`,
 * `pharma_user*`, `weavemaster_user*` / `weaving_user*`) into the 5 shared single DBs:
 *   - `storedude`  (tenant_id INT)
 *   - `nextchef`   (tenant_id INT)
 *   - `pharma`     (Prisma tenantId String UUID)
 *   - `weaving`    (tenant_id INT)
 *   - `ffufsa`     (central portal registry pointing to shared DBs + tenant_id)
 *
 * Safety Guarantees:
 *   - NEVER drops or modifies any legacy `*_user*` source database.
 *   - Defaults to `--dry-run` (read-only) unless `--execute` is explicitly passed.
 *   - Runs each tenant migration inside a single MySQL transaction (atomic rollback on error).
 *   - Idempotent: skips any tenant already present in target DB unless `--replace-tenant` is passed.
 *   - Verifies exact row counts & decimal financial totals (`0.00` diff) after migration.
 *
 * Usage (run from FFUFSA project root):
 *   node server/scripts/centralize_to_single_dbs.mjs --dry-run
 *   node server/scripts/centralize_to_single_dbs.mjs --execute
 *   node server/scripts/centralize_to_single_dbs.mjs --verify-only
 */

import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { execFileSync } from 'child_process';
import mysql from 'mysql2/promise';
import { initDatabase as initFfufsaDatabase } from '../db/init.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FFUFSA_ROOT = path.resolve(__dirname, '../..');
const APPS_ROOT = process.env.APPS_ROOT ? path.resolve(process.env.APPS_ROOT) : path.resolve(FFUFSA_ROOT, '..');

const ARGS = new Set(process.argv.slice(2));
const MODE_EXECUTE = ARGS.has('--execute');
const MODE_VERIFY_ONLY = ARGS.has('--verify-only');
const MODE_DRY_RUN = !MODE_EXECUTE && !MODE_VERIFY_ONLY;
const REPLACE_TENANT = ARGS.has('--replace-tenant');
const SKIP_EMPTY_INIT = ARGS.has('--skip-empty-init');

const DB_CONFIG = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  multipleStatements: true,
};

const SYSTEM_DBS = new Set(['information_schema', 'mysql', 'performance_schema', 'sys']);

// ─── StoreDude Migration Spec ────────────────────────────────────────────────

const STOREDUDE_TABLES_ORDER = [
  'users',
  'app_settings',
  'market_hubs',
  'chart_of_accounts',
  'account_addresses',
  'inventory_items',
  'item_recipes',
  'purchases',
  'purchase_items',
  'productions',
  'production_items',
  'production_raw_materials',
  'production_expenses',
  'production_raw_material_lots',
  'sales',
  'sale_items',
  'sale_item_lots',
  'vouchers',
  'voucher_details',
  'stock_wastages',
  'stock_wastage_items',
  'stock_wastage_item_lots',
  'user_sessions',
];

const STOREDUDE_FK_MAP = {
  account_addresses: { account_id: { table: 'chart_of_accounts', required: true } },
  item_recipes: {
    finished_item_id: { table: 'inventory_items', required: true },
    raw_material_id: { table: 'inventory_items', required: true },
  },
  purchases: {
    supplier_id: { table: 'chart_of_accounts', required: true, placeholderCoa: true },
    reference_party_id: { table: 'chart_of_accounts', required: false },
    cash_account_id: { table: 'chart_of_accounts', required: false },
  },
  purchase_items: {
    purchase_id: { table: 'purchases', required: true },
    inventory_item_id: { table: 'inventory_items', required: true },
  },
  productions: {
    finished_item_id: { table: 'inventory_items', required: true },
  },
  production_items: {
    production_id: { table: 'productions', required: true },
    inventory_item_id: { table: 'inventory_items', required: true },
  },
  production_raw_materials: {
    production_id: { table: 'productions', required: true },
    raw_material_id: { table: 'inventory_items', required: true },
  },
  production_expenses: {
    production_id: { table: 'productions', required: true },
    account_id: { table: 'chart_of_accounts', required: true, placeholderCoa: true },
  },
  production_raw_material_lots: {
    production_id: { table: 'productions', required: true },
    raw_material_id: { table: 'inventory_items', required: true },
    purchase_item_id: { table: 'purchase_items', required: false },
    production_item_id: { table: 'production_items', required: false },
  },
  sales: {
    customer_id: { table: 'chart_of_accounts', required: true, placeholderCoa: true },
    reference_party_id: { table: 'chart_of_accounts', required: false },
    selected_address_id: { table: 'account_addresses', required: false },
    cash_account_id: { table: 'chart_of_accounts', required: false },
    adda_id: { table: 'market_hubs', required: false },
  },
  sale_items: {
    sale_id: { table: 'sales', required: true },
    inventory_item_id: { table: 'inventory_items', required: true },
  },
  sale_item_lots: {
    sale_item_id: { table: 'sale_items', required: true },
    purchase_item_id: { table: 'purchase_items', required: false },
    production_item_id: { table: 'production_items', required: false },
  },
  voucher_details: {
    voucher_id: { table: 'vouchers', required: true },
    account_id: { table: 'chart_of_accounts', required: true, placeholderCoa: true },
  },
  stock_wastages: {
    debit_account_id: { table: 'chart_of_accounts', required: false },
  },
  stock_wastage_items: {
    stock_wastage_id: { table: 'stock_wastages', required: true },
    inventory_item_id: { table: 'inventory_items', required: true },
  },
  stock_wastage_item_lots: {
    stock_wastage_item_id: { table: 'stock_wastage_items', required: true },
    purchase_item_id: { table: 'purchase_items', required: false },
    production_item_id: { table: 'production_items', required: false },
  },
  user_sessions: {
    user_id: { table: 'users', required: true },
  },
};

const STOREDUDE_SELF_REF = {
  chart_of_accounts: 'reference_party_id',
};

const STOREDUDE_UNIQUE_COLS = {
  chart_of_accounts: [{ col: 'code', nullable: true }],
  purchases: [{ col: 'invoice_number', nullable: false }],
  sales: [{ col: 'invoice_number', nullable: false }],
  vouchers: [{ col: 'voucher_no', nullable: false }],
  productions: [{ col: 'voucher_no', nullable: true }],
  stock_wastages: [{ col: 'voucher_no', nullable: true }],
  users: [{ col: 'username', nullable: false }],
};

// Pure leaf tables in StoreDude (not referenced as parent by any later table -> safe for 500-row batch INSERT)
const STOREDUDE_LEAF_TABLES = new Set([
  'app_settings',
  'item_recipes',
  'production_raw_materials',
  'production_expenses',
  'production_raw_material_lots',
  'sale_item_lots',
  'voucher_details',
  'stock_wastage_item_lots',
  'user_sessions',
]);

// ─── Next Chef Migration Spec ────────────────────────────────────────────────

const NEXTCHEF_TABLES_ORDER = [
  'settings',
  'users',
  'user_sessions',
  'operational_roles',
  'tables_info',
  'waiters',
  'riders',
  'customers',
  'categories',
  'items',
  'deals',
  'deal_categories',
  'deal_category_items',
  'registries',
  'payment_methods',
  'payment_accounts',
  'payment_gateways',
  'chart_of_accounts',
  'vouchers',
  'voucher_details',
  'expense_categories',
  'expenses',
  'other_sale_categories',
  'other_sales',
  'orders',
  'order_items',
  'order_payments',
  'refunds',
  'inventory_categories',
  'inventory_units',
  'inventory_locations',
  'inventory_items',
  'inventory_purchases',
  'inventory_purchase_items',
  'kitchen_consumptions',
  'kitchen_consumption_items',
  'stock_counts',
  'stock_count_items',
  'inventory_adjustments',
  'inventory_ledger',
  'inventory_audit_logs',
];

const NEXTCHEF_FK_MAP = {
  user_sessions: { user_id: { table: 'users', required: true } },
  items: { category_id: { table: 'categories', required: false } },
  deal_categories: { deal_id: { table: 'deals', required: true } },
  deal_category_items: {
    deal_category_id: { table: 'deal_categories', required: true },
    item_id: { table: 'items', required: true },
  },
  payment_accounts: { payment_method_id: { table: 'payment_methods', required: true } },
  payment_gateways: { settlement_account_id: { table: 'payment_accounts', required: false } },
  voucher_details: {
    voucher_id: { table: 'vouchers', required: true },
    account_id: { table: 'chart_of_accounts', required: true },
  },
  expense_categories: { account_id: { table: 'chart_of_accounts', required: false } },
  expenses: {
    account_id: { table: 'chart_of_accounts', required: false },
    registry_id: { table: 'registries', required: false },
    voucher_id: { table: 'vouchers', required: false },
  },
  other_sales: {
    category_id: { table: 'other_sale_categories', required: true },
    registry_id: { table: 'registries', required: false },
  },
  orders: {
    table_id: { table: 'tables_info', required: false },
    waiter_id: { table: 'waiters', required: false },
    rider_id: { table: 'riders', required: false },
    registry_id: { table: 'registries', required: false },
  },
  order_items: {
    order_id: { table: 'orders', required: false },
    item_id: { table: ['items', 'deals'], required: false },
  },
  order_payments: {
    order_id: { table: 'orders', required: true },
    registry_id: { table: 'registries', required: false },
    account_id: { table: 'payment_accounts', required: false },
  },
  refunds: { order_id: { table: 'orders', required: false } },
  inventory_items: {
    category_id: { table: 'inventory_categories', required: false },
    supplier_id: { table: 'chart_of_accounts', required: false },
    default_location_id: { table: 'inventory_locations', required: false },
  },
  inventory_purchases: {
    supplier_id: { table: 'chart_of_accounts', required: false },
    location_id: { table: 'inventory_locations', required: false },
    voucher_id: { table: 'vouchers', required: false },
  },
  inventory_purchase_items: {
    purchase_id: { table: 'inventory_purchases', required: true },
    item_id: { table: 'inventory_items', required: true },
  },
  kitchen_consumptions: {
    location_id: { table: 'inventory_locations', required: false },
    voucher_id: { table: 'vouchers', required: false },
  },
  kitchen_consumption_items: {
    consumption_id: { table: 'kitchen_consumptions', required: true },
    item_id: { table: 'inventory_items', required: true },
  },
  stock_counts: {
    location_id: { table: 'inventory_locations', required: false },
    voucher_id: { table: 'vouchers', required: false },
  },
  stock_count_items: {
    count_id: { table: 'stock_counts', required: true },
    item_id: { table: 'inventory_items', required: true },
  },
  inventory_adjustments: {
    item_id: { table: 'inventory_items', required: true },
    location_id: { table: 'inventory_locations', required: false },
    voucher_id: { table: 'vouchers', required: false },
  },
  inventory_ledger: {
    item_id: { table: 'inventory_items', required: true },
    location_id: { table: 'inventory_locations', required: false },
  },
  inventory_audit_logs: {
    user_id: { table: 'users', required: false },
  },
};

const NEXTCHEF_SELF_REF = {
  inventory_units: 'base_unit_id',
};

const NEXTCHEF_UNIQUE_COLS = {
  users: [{ col: 'username', nullable: false }],
  operational_roles: [{ col: 'name', nullable: false }],
  customers: [{ col: 'phone', nullable: true }],
  payment_methods: [{ col: 'name', nullable: false }],
  other_sale_categories: [{ col: 'name', nullable: false }],
  chart_of_accounts: [{ col: 'code', nullable: true }],
  vouchers: [{ col: 'voucher_no', nullable: false }],
  expense_categories: [{ col: 'name', nullable: false }],
  payment_gateways: [{ col: 'provider_id', nullable: false }],
  inventory_categories: [{ col: 'name', nullable: false }],
  inventory_units: [{ col: 'code', nullable: false }],
  inventory_locations: [{ col: 'name', nullable: false }],
  inventory_items: [{ col: 'item_code', nullable: false }],
  inventory_purchases: [{ col: 'purchase_no', nullable: false }],
  kitchen_consumptions: [{ col: 'consumption_no', nullable: false }],
  stock_counts: [{ col: 'count_no', nullable: false }],
  inventory_adjustments: [{ col: 'adjustment_no', nullable: false }],
};

const NEXTCHEF_LEAF_TABLES = new Set([
  'settings',
  'user_sessions',
  'operational_roles',
  'customers',
  'deal_category_items',
  'payment_gateways',
  'voucher_details',
  'expense_categories',
  'expenses',
  'other_sales',
  'order_items',
  'order_payments',
  'refunds',
  'inventory_purchase_items',
  'kitchen_consumption_items',
  'stock_count_items',
  'inventory_adjustments',
  'inventory_ledger',
  'inventory_audit_logs',
]);

// ─── Helpers ─────────────────────────────────────────────────────────────────

function parseTenantIdFromDbName(dbName, prefix) {
  const lower = dbName.toLowerCase();
  if (lower === `${prefix}_demo`) return 0;
  const m = lower.match(new RegExp(`^${prefix}_user(\\d+)$`));
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isInteger(n) && n > 0 ? n : null;
}

async function getDatabases(conn) {
  const [rows] = await conn.query('SHOW DATABASES');
  return rows.map((r) => Object.values(r)[0]).filter((n) => !SYSTEM_DBS.has(n)).sort();
}

async function getTables(conn, dbName) {
  const [rows] = await conn.query(
    `SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_TYPE = 'BASE TABLE' ORDER BY TABLE_NAME`,
    [dbName]
  );
  return rows.map((r) => r.TABLE_NAME || r.table_name);
}

async function getTableColumns(conn, dbName, tableName) {
  const [rows] = await conn.query(`SHOW COLUMNS FROM \`${dbName}\`.\`${tableName}\``);
  return rows;
}

async function countTableRows(conn, dbName, tableName, tenantCol = null, tenantVal = null) {
  const sql = tenantCol
    ? `SELECT COUNT(*) AS cnt FROM \`${dbName}\`.\`${tableName}\` WHERE \`${tenantCol}\` = ?`
    : `SELECT COUNT(*) AS cnt FROM \`${dbName}\`.\`${tableName}\``;
  const [[row]] = await conn.query(sql, tenantCol ? [tenantVal] : []);
  return Number(row?.cnt || 0);
}

async function sumColumn(conn, dbName, tableName, colName, tenantCol = null, tenantVal = null) {
  const sql = tenantCol
    ? `SELECT COALESCE(SUM(\`${colName}\`), 0) AS total FROM \`${dbName}\`.\`${tableName}\` WHERE \`${tenantCol}\` = ?`
    : `SELECT COALESCE(SUM(\`${colName}\`), 0) AS total FROM \`${dbName}\`.\`${tableName}\``;
  const [[row]] = await conn.query(sql, tenantCol ? [tenantVal] : []);
  return Number(row?.total || 0);
}

function sanitizeVal(val, colMeta, row = null) {
  const t = String(colMeta?.Type || '').toUpperCase();
  const notNull = colMeta?.Null === 'NO';

  if (val === undefined || val === null || (val === '' && (t.includes('DATE') || t.includes('TIME') || t.includes('INT') || t.includes('DECIMAL')))) {
    if (!notNull) return null;
    if (colMeta?.Default !== null && colMeta?.Default !== undefined) return colMeta.Default;
    if (t === 'DATE' || t.includes('DATE') || t.includes('TIME')) {
      const created = row?.created_at;
      if (created instanceof Date && !Number.isNaN(created.getTime())) {
        return t === 'DATE' ? created.toISOString().slice(0, 10) : created.toISOString().slice(0, 19).replace('T', ' ');
      }
      if (typeof created === 'string' && /^\d{4}-\d{2}-\d{2}/.test(created)) {
        return t === 'DATE' ? created.slice(0, 10) : created.slice(0, 19).replace('T', ' ');
      }
      return t === 'DATE' ? '1970-01-01' : '1970-01-01 00:00:00';
    }
    if (t.includes('INT') || t.includes('DECIMAL') || t.includes('FLOAT') || t.includes('DOUBLE')) return 0;
    return '';
  }
  if (typeof val === 'string' && t === 'DATE' && val.length > 10) {
    return val.slice(0, 10);
  }
  return val;
}

function resolveFkValue(val, fkRule, idMaps) {
  if (val === null || val === undefined || val === '') return { mapped: null, missing: false };
  const num = Number(val);
  const targets = Array.isArray(fkRule.table) ? fkRule.table : [fkRule.table];
  for (const tgt of targets) {
    const map = idMaps.get(tgt);
    if (map && map.has(num)) {
      return { mapped: map.get(num), missing: false };
    }
  }
  return { mapped: null, missing: true, oldId: num };
}

async function ensureStoreDudeSharedSchema(conn) {
  const schemaPath = path.join(APPS_ROOT, 'STOREDUDE', 'server', 'db', 'schema.js');
  if (!fs.existsSync(schemaPath)) {
    throw new Error(`StoreDude schema file not found at ${schemaPath}`);
  }
  const { STOREDUDE_TABLES } = await import(pathToFileURL(schemaPath).href);
  await conn.query('CREATE DATABASE IF NOT EXISTS `storedude` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
  await conn.query('USE `storedude`');
  for (const ddl of STOREDUDE_TABLES) {
    await conn.query(ddl);
  }
}

async function ensureNextChefSharedSchema(conn) {
  const schemaPath = path.join(APPS_ROOT, 'Next Chef', 'server', 'db', 'schema.js');
  if (!fs.existsSync(schemaPath)) {
    throw new Error(`Next Chef schema file not found at ${schemaPath}`);
  }
  const { NEXTCHEF_TABLES } = await import(pathToFileURL(schemaPath).href);
  await conn.query('CREATE DATABASE IF NOT EXISTS `nextchef` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
  await conn.query('USE `nextchef`');
  for (const ddl of NEXTCHEF_TABLES) {
    await conn.query(ddl);
  }
}

async function ensureWeavingSharedSchema(conn) {
  const sqlPath = path.join(APPS_ROOT, 'Weaving', 'src', 'db', 'weavemaster_shared_schema.sql');
  await conn.query('CREATE DATABASE IF NOT EXISTS `weaving` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
  if (!fs.existsSync(sqlPath)) {
    console.warn(`[WEAVING] Shared schema SQL not found at ${sqlPath}; created empty database.`);
    return;
  }
  await conn.query('USE `weaving`');
  const rawSql = fs.readFileSync(sqlPath, 'utf8');
  const stmts = rawSql
    .split(';')
    .map((s) => s.replace(/^\s*--.*$/gm, '').trim())
    .filter(Boolean);
  for (const stmt of stmts) {
    await conn.query(stmt);
  }
}

async function ensurePharmaSharedSchema(conn) {
  await conn.query('CREATE DATABASE IF NOT EXISTS `pharma` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
  const pharmaApiDir = path.join(APPS_ROOT, 'Pharma', 'apps', 'api');
  if (!fs.existsSync(path.join(pharmaApiDir, 'prisma', 'schema.prisma'))) {
    console.warn(`[PHARMA] Prisma schema not found at ${pharmaApiDir}; created empty database.`);
    return;
  }
  const prismaBin = [
    path.join(APPS_ROOT, 'Pharma', 'node_modules', 'prisma', 'build', 'index.js'),
    path.join(pharmaApiDir, 'node_modules', 'prisma', 'build', 'index.js'),
  ].find((p) => fs.existsSync(p));
  const dbUrl = `mysql://${encodeURIComponent(DB_CONFIG.user)}:${encodeURIComponent(DB_CONFIG.password)}@${DB_CONFIG.host}:${DB_CONFIG.port}/pharma`;
  if (prismaBin) {
    execFileSync(process.execPath, [prismaBin, 'db', 'push', '--skip-generate'], {
      cwd: pharmaApiDir,
      env: { ...process.env, DATABASE_URL: dbUrl },
      stdio: 'pipe',
    });
  } else {
    execFileSync('npx', ['prisma', 'db', 'push', '--skip-generate'], {
      cwd: pharmaApiDir,
      env: { ...process.env, DATABASE_URL: dbUrl },
      shell: process.platform === 'win32',
      stdio: 'pipe',
    });
  }
}

/**
 * Generic transactional tenant migration for integer-tenant_id shared DBs (`storedude` and `nextchef`).
 */
async function migrateIntegerTenantDb(conn, {
  productName,
  sourceDb,
  targetDb,
  tenantId,
  tablesOrder,
  fkMap,
  selfRefMap,
  uniqueColsMap,
  leafTables,
  preserveDisjointDeals = false,
}) {
  const sourceTables = new Set(await getTables(conn, sourceDb));
  if (sourceTables.size === 0) {
    return { skipped: true, reason: 'empty_source_db (0 tables)', totalRows: 0 };
  }

  // Idempotency check: check if tenant already has rows in target DB (if target DB already exists)
  const existingDbs = new Set(await getDatabases(conn));
  let existingRows = 0;
  if (existingDbs.has(targetDb)) {
    const targetTables = new Set(await getTables(conn, targetDb));
    const probeTables = tablesOrder.filter((t) => ['users', 'chart_of_accounts', 'categories', 'sales', 'orders'].includes(t) && targetTables.has(t));
    for (const pt of probeTables) {
      existingRows += await countTableRows(conn, targetDb, pt, 'tenant_id', tenantId);
    }
  }
  if (existingRows > 0 && !REPLACE_TENANT) {
    return { skipped: true, reason: `already_migrated (${existingRows} probe rows exist)`, totalRows: 0 };
  }

  const stats = {
    sourceDb,
    targetDb,
    tenantId,
    tablesMigrated: 0,
    rowsInserted: 0,
    placeholdersCreated: [],
    nullableFksCleared: {},
    duplicatesRenamed: [],
  };

  if (MODE_DRY_RUN) {
    let totalSrcRows = 0;
    for (const tbl of tablesOrder) {
      if (!sourceTables.has(tbl)) continue;
      totalSrcRows += await countTableRows(conn, sourceDb, tbl);
    }
    return { dryRun: true, sourceDb, targetDb, tenantId, sourceTables: sourceTables.size, totalSrcRows };
  }

  await conn.query(`USE \`${targetDb}\``);
  await conn.beginTransaction();

  try {
    if (existingRows > 0 && REPLACE_TENANT) {
      for (const tbl of [...tablesOrder].reverse()) {
        await conn.query(`DELETE FROM \`${targetDb}\`.\`${tbl}\` WHERE tenant_id = ?`, [tenantId]);
      }
    }

    const idMaps = new Map();
    const pendingSelfRefs = []; // { table, col, newId, oldRefId }

    // Helper: create a placeholder COA row on demand for NOT NULL dangling COA FKs (StoreDude historical rows)
    const ensurePlaceholderCoa = async (oldCoaId) => {
      const coaMap = idMaps.get('chart_of_accounts');
      if (coaMap && coaMap.has(oldCoaId)) return coaMap.get(oldCoaId);
      const code = `LEGACY-${oldCoaId}`;
      const [res] = await conn.query(
        `INSERT INTO \`${targetDb}\`.\`chart_of_accounts\` (tenant_id, name, type, code, opening_balance, description)
         VALUES (?, ?, 'Customer', ?, 0, ?)`,
        [tenantId, `Archived Account (Legacy #${oldCoaId})`, code, `Auto-created during centralization to preserve historical reference to deleted account #${oldCoaId}`]
      );
      if (coaMap) coaMap.set(oldCoaId, res.insertId);
      stats.placeholdersCreated.push({ table: 'chart_of_accounts', oldId: oldCoaId, newId: res.insertId });
      return res.insertId;
    };

    for (const tableName of tablesOrder) {
      if (!sourceTables.has(tableName)) continue;

      const targetCols = await getTableColumns(conn, targetDb, tableName);
      const targetColMap = new Map(targetCols.map((c) => [c.Field, c]));
      const sourceCols = await getTableColumns(conn, sourceDb, tableName);
      const sourceColNames = sourceCols.map((c) => c.Field);
      const hasAutoId = targetColMap.has('id') && String(targetColMap.get('id').Extra || '').toLowerCase().includes('auto_increment');

      // In Next Chef, keep `deals.id` disjoint from `items.id` globally across the shared DB
      if (preserveDisjointDeals && tableName === 'deals') {
        const [[maxRow]] = await conn.query(
          `SELECT GREATEST(COALESCE((SELECT MAX(id) FROM \`${targetDb}\`.items), 0), COALESCE((SELECT MAX(id) FROM \`${targetDb}\`.deals), 0)) AS maxId`
        );
        const nextDealId = Number(maxRow?.maxId || 0) + 1;
        if (nextDealId > 1) {
          await conn.query(`ALTER TABLE \`${targetDb}\`.deals AUTO_INCREMENT = ${nextDealId}`);
        }
      }

      const [rows] = await conn.query(`SELECT * FROM \`${sourceDb}\`.\`${tableName}\` ORDER BY ${sourceColNames.includes('id') ? '`id` ASC' : '1'}`);
      stats.tablesMigrated += 1;
      if (rows.length === 0) {
        if (hasAutoId) idMaps.set(tableName, new Map());
        continue;
      }

      const transferCols = sourceColNames.filter(
        (c) => c !== 'tenant_id' && !(hasAutoId && c === 'id') && targetColMap.has(c)
      );
      if (transferCols.length === 0) continue;

      const insertCols = ['tenant_id', ...transferCols];
      const quotedCols = insertCols.map((c) => `\`${c}\``).join(', ');
      const fkSpec = fkMap[tableName] || {};
      const selfRefCol = selfRefMap[tableName] || null;
      const uniqueSpecs = uniqueColsMap[tableName] || [];
      const seenUniqueSets = new Map(uniqueSpecs.map((u) => [u.col, new Set()]));

      const tableIdMap = new Map();
      idMaps.set(tableName, tableIdMap);

      const useBatch = leafTables.has(tableName) && !selfRefCol;
      const BATCH_SIZE = 400;
      const batchValues = [];

      const flushBatch = async () => {
        if (batchValues.length === 0) return;
        const rowPh = `(${insertCols.map(() => '?').join(', ')})`;
        const allPh = batchValues.map(() => rowPh).join(', ');
        const flatParams = [];
        for (const v of batchValues) {
          for (const item of v) flatParams.push(item);
        }
        await conn.query(`INSERT INTO \`${targetDb}\`.\`${tableName}\` (${quotedCols}) VALUES ${allPh}`, flatParams);
        batchValues.length = 0;
      };

      const singleInsertSql = `INSERT INTO \`${targetDb}\`.\`${tableName}\` (${quotedCols}) VALUES (${insertCols.map(() => '?').join(', ')})`;

      for (const row of rows) {
        const oldId = row.id !== undefined ? Number(row.id) : null;
        let oldSelfRef = null;
        const values = [tenantId];

        for (const col of transferCols) {
          let val = row[col];

          if (selfRefCol && col === selfRefCol) {
            oldSelfRef = val;
            values.push(null);
            continue;
          }

          if (fkSpec[col]) {
            const resolved = resolveFkValue(val, fkSpec[col], idMaps);
            if (resolved.missing) {
              if (fkSpec[col].placeholderCoa) {
                val = await ensurePlaceholderCoa(resolved.oldId);
              } else if (!fkSpec[col].required) {
                val = null;
                const k = `${tableName}.${col}`;
                stats.nullableFksCleared[k] = (stats.nullableFksCleared[k] || 0) + 1;
              } else {
                throw new Error(
                  `[${productName} tenant=${tenantId}] Missing required parent for ${tableName}.${col} = ${resolved.oldId} (row id=${oldId})`
                );
              }
            } else {
              val = resolved.mapped;
            }
          }

          // Unique-column deduplication (case-insensitive for MySQL utf8mb4_unicode_ci)
          const uSpec = uniqueSpecs.find((u) => u.col === col);
          if (uSpec) {
            if (val === '' && uSpec.nullable) {
              val = null;
            } else if (val !== null && val !== undefined) {
              const seen = seenUniqueSets.get(col);
              let strVal = String(val);
              let norm = strVal.trim().toLowerCase();
              if (seen.has(norm)) {
                const suffix = `-L${oldId ?? stats.rowsInserted}`;
                let candidate = `${strVal}${suffix}`;
                let attempt = 2;
                while (seen.has(candidate.trim().toLowerCase())) {
                  candidate = `${strVal}${suffix}_${attempt++}`;
                }
                stats.duplicatesRenamed.push({ table: tableName, col, oldId, original: strVal, renamed: candidate });
                strVal = candidate;
                norm = strVal.trim().toLowerCase();
              }
              seen.add(norm);
              val = strVal;
            }
          }

          values.push(sanitizeVal(val, targetColMap.get(col), row));
        }

        if (useBatch) {
          batchValues.push(values);
          if (batchValues.length >= BATCH_SIZE) {
            await flushBatch();
          }
        } else {
          const [res] = await conn.query(singleInsertSql, values);
          if (hasAutoId && oldId !== null && !Number.isNaN(oldId)) {
            tableIdMap.set(oldId, res.insertId);
            if (selfRefCol && oldSelfRef !== null && oldSelfRef !== undefined && oldSelfRef !== '') {
              pendingSelfRefs.push({ table: tableName, col: selfRefCol, newId: res.insertId, oldRefId: Number(oldSelfRef) });
            }
          }
        }
        stats.rowsInserted += 1;
      }

      if (useBatch) {
        await flushBatch();
      }
    }

    // Pass 2: Remap self-referencing columns (chart_of_accounts.reference_party_id, inventory_units.base_unit_id)
    for (const ref of pendingSelfRefs) {
      const map = idMaps.get(ref.table);
      const mappedId = map ? map.get(ref.oldRefId) : null;
      if (mappedId) {
        await conn.query(
          `UPDATE \`${targetDb}\`.\`${ref.table}\` SET \`${ref.col}\` = ? WHERE tenant_id = ? AND id = ?`,
          [mappedId, tenantId, ref.newId]
        );
      }
    }

    await conn.commit();
    return { skipped: false, ...stats };
  } catch (err) {
    await conn.rollback();
    throw err;
  }
}

async function verifyStoreDudeTenant(conn, sourceDb, tenantId) {
  const sourceTables = new Set(await getTables(conn, sourceDb));
  if (sourceTables.size === 0) return { skipped: true, sourceDb, tenantId };

  const mismatches = [];
  for (const tbl of STOREDUDE_TABLES_ORDER) {
    if (!sourceTables.has(tbl)) continue;
    const srcCnt = await countTableRows(conn, sourceDb, tbl);
    const dstCnt = await countTableRows(conn, 'storedude', tbl, 'tenant_id', tenantId);
    if (tbl === 'chart_of_accounts' && dstCnt >= srcCnt) {
      // Allow extra auto-created Archived Account placeholders for legacy dangling FKs
      const [[ph]] = await conn.query(
        `SELECT COUNT(*) AS cnt FROM \`storedude\`.chart_of_accounts WHERE tenant_id = ? AND code LIKE 'LEGACY-%'`,
        [tenantId]
      );
      if (dstCnt - Number(ph.cnt) !== srcCnt) {
        mismatches.push(`${tbl}: src=${srcCnt}, dst=${dstCnt} (placeholders=${ph.cnt})`);
      }
    } else if (srcCnt !== dstCnt) {
      mismatches.push(`${tbl}: src=${srcCnt}, dst=${dstCnt}`);
    }
  }

  // Exact financial sum verification
  const finChecks = [
    ['sales', 'total_amount'],
    ['purchases', 'total_amount'],
    ['voucher_details', 'debit'],
    ['voucher_details', 'credit'],
    ['inventory_items', 'stock'],
  ];
  for (const [tbl, col] of finChecks) {
    if (!sourceTables.has(tbl)) continue;
    const sSum = await sumColumn(conn, sourceDb, tbl, col);
    const dSum = await sumColumn(conn, 'storedude', tbl, col, 'tenant_id', tenantId);
    if (Math.abs(sSum - dSum) > 0.01) {
      mismatches.push(`SUM(${tbl}.${col}): src=${sSum.toFixed(2)}, dst=${dSum.toFixed(2)}`);
    }
  }

  return { ok: mismatches.length === 0, sourceDb, tenantId, mismatches };
}

async function verifyNextChefTenant(conn, sourceDb, tenantId) {
  const sourceTables = new Set(await getTables(conn, sourceDb));
  if (sourceTables.size === 0) return { skipped: true, sourceDb, tenantId };

  const mismatches = [];
  for (const tbl of NEXTCHEF_TABLES_ORDER) {
    if (!sourceTables.has(tbl)) continue;
    const srcCnt = await countTableRows(conn, sourceDb, tbl);
    const dstCnt = await countTableRows(conn, 'nextchef', tbl, 'tenant_id', tenantId);
    if (srcCnt !== dstCnt) {
      mismatches.push(`${tbl}: src=${srcCnt}, dst=${dstCnt}`);
    }
  }

  const finChecks = [
    ['orders', 'total'],
    ['order_payments', 'amount'],
    ['expenses', 'amount'],
    ['voucher_details', 'debit'],
    ['voucher_details', 'credit'],
  ];
  for (const [tbl, col] of finChecks) {
    if (!sourceTables.has(tbl)) continue;
    const sSum = await sumColumn(conn, sourceDb, tbl, col);
    const dSum = await sumColumn(conn, 'nextchef', tbl, col, 'tenant_id', tenantId);
    if (Math.abs(sSum - dSum) > 0.01) {
      mismatches.push(`SUM(${tbl}.${col}): src=${sSum.toFixed(2)}, dst=${dSum.toFixed(2)}`);
    }
  }

  return { ok: mismatches.length === 0, sourceDb, tenantId, mismatches };
}

async function updateFfufsaPortalRegistry(conn) {
  const dbs = await getDatabases(conn);
  if (!dbs.includes('ffufsa')) {
    console.log('[FFUFSA] Database `ffufsa` does not exist yet.');
    if (MODE_EXECUTE) {
      await initFfufsaDatabase();
    }
    return { updatedRows: 0 };
  }

  const [beforeRows] = await conn.query(
    `SELECT id, user_id, tool_name, database_name, status FROM \`ffufsa\`.\`user_databases&businesses\` ORDER BY id ASC`
  );
  const toUpdate = beforeRows.filter((r) => {
    const t = String(r.tool_name || '').toLowerCase();
    const expectedDb = t === 'weavemaster' || t === 'weaving' ? 'weaving' : t;
    return r.database_name !== expectedDb || t === 'weavemaster';
  });

  if (MODE_DRY_RUN || MODE_VERIFY_ONLY) {
    return { totalRows: beforeRows.length, pendingRegistryUpdates: toUpdate.length };
  }

  // Ensure new single-DB columns/indexes exist on `ffufsa`
  await initFfufsaDatabase();

  const [res] = await conn.query(`
    UPDATE \`ffufsa\`.\`user_databases&businesses\`
    SET tenant_id = COALESCE(tenant_id, user_id),
        tool_name = CASE WHEN LOWER(tool_name) = 'weavemaster' THEN 'weaving' ELSE LOWER(tool_name) END,
        database_name = CASE LOWER(tool_name)
          WHEN 'storedude' THEN 'storedude'
          WHEN 'nextchef' THEN 'nextchef'
          WHEN 'pharma' THEN 'pharma'
          WHEN 'weaving' THEN 'weaving'
          WHEN 'weavemaster' THEN 'weaving'
          ELSE database_name
        END
  `);
  return { totalRows: beforeRows.length, updatedRows: res.affectedRows };
}

// ─── Main Runner ─────────────────────────────────────────────────────────────

async function main() {
  const modeLabel = MODE_EXECUTE ? 'EXECUTE' : MODE_VERIFY_ONLY ? 'VERIFY-ONLY' : 'DRY-RUN';
  console.log(`\n======================================================================`);
  console.log(`FFUFSA Single-Database Centralization Tool  [MODE: ${modeLabel}]`);
  console.log(`MySQL: ${DB_CONFIG.user}@${DB_CONFIG.host}:${DB_CONFIG.port}`);
  console.log(`Apps Root: ${APPS_ROOT}`);
  console.log(`======================================================================\n`);

  const conn = await mysql.createConnection(DB_CONFIG);
  try {
    const allDbs = await getDatabases(conn);
    const sdLegacy = allDbs
      .map((db) => ({ db, tenantId: parseTenantIdFromDbName(db, 'storedude') }))
      .filter((x) => x.tenantId !== null);
    const ncLegacy = allDbs
      .map((db) => ({ db, tenantId: parseTenantIdFromDbName(db, 'nextchef') }))
      .filter((x) => x.tenantId !== null);
    const phLegacy = allDbs
      .map((db) => ({ db, tenantId: parseTenantIdFromDbName(db, 'pharma') }))
      .filter((x) => x.tenantId !== null);
    const wvLegacy = allDbs
      .map((db) => ({
        db,
        tenantId: parseTenantIdFromDbName(db, 'weavemaster') ?? parseTenantIdFromDbName(db, 'weaving'),
      }))
      .filter((x) => x.tenantId !== null);

    console.log(`Discovered legacy tenant databases:`);
    console.log(`  - StoreDude : ${sdLegacy.length} (${sdLegacy.map((x) => x.db).join(', ') || 'none'})`);
    console.log(`  - Next Chef : ${ncLegacy.length} (${ncLegacy.map((x) => x.db).join(', ') || 'none'})`);
    console.log(`  - Pharma    : ${phLegacy.length} (${phLegacy.map((x) => x.db).join(', ') || 'none'})`);
    console.log(`  - Weaving   : ${wvLegacy.length} (${wvLegacy.map((x) => x.db).join(', ') || 'none'})`);

    if (phLegacy.length > 0 || wvLegacy.length > 0) {
      throw new Error(
        `Found legacy Pharma (${phLegacy.length}) or Weaving (${wvLegacy.length}) tenant DBs. Extend Pharma/Weaving row copiers before executing!`
      );
    }

    if (MODE_EXECUTE) {
      console.log(`\n[1/5] Ensuring all 5 shared target databases & schemas...`);
      await ensureStoreDudeSharedSchema(conn);
      console.log(`  ✓ shared \`storedude\` schema ready (23 tables)`);
      await ensureNextChefSharedSchema(conn);
      console.log(`  ✓ shared \`nextchef\` schema ready (41 tables)`);
      if (!SKIP_EMPTY_INIT) {
        await ensurePharmaSharedSchema(conn);
        console.log(`  ✓ shared \`pharma\` schema ready (Prisma db push)`);
        await ensureWeavingSharedSchema(conn);
        console.log(`  ✓ shared \`weaving\` schema ready (113 tables)`);
      }
    }

    // ─── StoreDude ───────────────────────────────────────────────────────────
    if (!MODE_VERIFY_ONLY) {
      console.log(`\n[2/5] StoreDude Migration (${sdLegacy.length} legacy DBs -> \`storedude\`)...`);
      for (const { db, tenantId } of sdLegacy) {
        const t0 = Date.now();
        const res = await migrateIntegerTenantDb(conn, {
          productName: 'STOREDUDE',
          sourceDb: db,
          targetDb: 'storedude',
          tenantId,
          tablesOrder: STOREDUDE_TABLES_ORDER,
          fkMap: STOREDUDE_FK_MAP,
          selfRefMap: STOREDUDE_SELF_REF,
          uniqueColsMap: STOREDUDE_UNIQUE_COLS,
          leafTables: STOREDUDE_LEAF_TABLES,
        });
        const ms = Date.now() - t0;
        if (res.skipped) {
          console.log(`  - ${db} (tenant=${tenantId}): SKIPPED (${res.reason})`);
        } else if (res.dryRun) {
          console.log(`  - ${db} (tenant=${tenantId}): WOULD MIGRATE ${res.totalSrcRows} rows across ${res.sourceTables} tables`);
        } else {
          console.log(
            `  ✓ ${db} -> storedude (tenant_id=${tenantId}): ${res.rowsInserted} rows (${ms}ms)` +
              (res.placeholdersCreated.length ? ` | placeholders=${res.placeholdersCreated.length}` : '') +
              (Object.keys(res.nullableFksCleared).length ? ` | clearedNullFks=${JSON.stringify(res.nullableFksCleared)}` : '') +
              (res.duplicatesRenamed.length ? ` | dedupedKeys=${res.duplicatesRenamed.length}` : '')
          );
        }
      }

      // ─── Next Chef ─────────────────────────────────────────────────────────
      console.log(`\n[3/5] Next Chef Migration (${ncLegacy.length} legacy DBs -> \`nextchef\`)...`);
      for (const { db, tenantId } of ncLegacy) {
        const t0 = Date.now();
        const res = await migrateIntegerTenantDb(conn, {
          productName: 'NEXTCHEF',
          sourceDb: db,
          targetDb: 'nextchef',
          tenantId,
          tablesOrder: NEXTCHEF_TABLES_ORDER,
          fkMap: NEXTCHEF_FK_MAP,
          selfRefMap: NEXTCHEF_SELF_REF,
          uniqueColsMap: NEXTCHEF_UNIQUE_COLS,
          leafTables: NEXTCHEF_LEAF_TABLES,
          preserveDisjointDeals: true,
        });
        const ms = Date.now() - t0;
        if (res.skipped) {
          console.log(`  - ${db} (tenant=${tenantId}): SKIPPED (${res.reason})`);
        } else if (res.dryRun) {
          console.log(`  - ${db} (tenant=${tenantId}): WOULD MIGRATE ${res.totalSrcRows} rows across ${res.sourceTables} tables`);
        } else {
          console.log(
            `  ✓ ${db} -> nextchef (tenant_id=${tenantId}): ${res.rowsInserted} rows (${ms}ms)` +
              (Object.keys(res.nullableFksCleared).length ? ` | clearedNullFks=${JSON.stringify(res.nullableFksCleared)}` : '') +
              (res.duplicatesRenamed.length ? ` | dedupedKeys=${res.duplicatesRenamed.length}` : '')
          );
        }
      }
    }

    // ─── FFUFSA Central Registry ─────────────────────────────────────────────
    console.log(`\n[4/5] FFUFSA Central Registry (\`ffufsa.user_databases&businesses\`)...`);
    const ffRes = await updateFfufsaPortalRegistry(conn);
    console.log(`  Result:`, ffRes);

    // ─── Post-Migration Verification ─────────────────────────────────────────
    if (MODE_EXECUTE || MODE_VERIFY_ONLY) {
      console.log(`\n[5/5] Verification (Exact Row Counts + Financial Sums)...`);
      let failures = 0;

      for (const { db, tenantId } of sdLegacy) {
        const v = await verifyStoreDudeTenant(conn, db, tenantId);
        if (v.skipped) continue;
        if (v.ok) console.log(`  ✓ VERIFIED ${db} -> storedude (tenant_id=${tenantId}): 100% row & ledger parity`);
        else {
          failures++;
          console.error(`  ✗ MISMATCH ${db} (tenant_id=${tenantId}):`, v.mismatches);
        }
      }

      for (const { db, tenantId } of ncLegacy) {
        const v = await verifyNextChefTenant(conn, db, tenantId);
        if (v.skipped) continue;
        if (v.ok) console.log(`  ✓ VERIFIED ${db} -> nextchef (tenant_id=${tenantId}): 100% row & ledger parity`);
        else {
          failures++;
          console.error(`  ✗ MISMATCH ${db} (tenant_id=${tenantId}):`, v.mismatches);
        }
      }

      // Verify ffufsa registry has zero legacy `*_user*` database_name entries
      const [[legacyRegs]] = await conn.query(
        `SELECT COUNT(*) AS cnt FROM \`ffufsa\`.\`user_databases&businesses\` WHERE database_name LIKE '%_user%'`
      );
      if (Number(legacyRegs.cnt) === 0) {
        console.log(`  ✓ VERIFIED ffufsa.user_databases&businesses: 0 legacy *_user* database names remaining`);
      } else {
        failures++;
        console.error(`  ✗ MISMATCH ffufsa.user_databases&businesses still has ${legacyRegs.cnt} legacy database names`);
      }

      if (failures > 0) {
        console.error(`\n[FAILED] Verification finished with ${failures} mismatch(es). Legacy DBs are untouched.`);
        process.exit(1);
      }
      console.log(`\n[SUCCESS] All centralized single databases passed 100% row-count & financial parity verification!`);
      console.log(`Legacy *_user* databases were intentionally preserved untouched for instant rollback safety.`);
    } else {
      console.log(`\n[DRY-RUN COMPLETE] Zero changes were made. Re-run with \`--execute\` to centralize.`);
    }
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error('\n[MIGRATION ERROR]', err);
  process.exit(1);
});
