import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { getTenantDatabaseName, SHARED_TOOL_DATABASES } from '../server/services/toolProvisioner.js';
import {
  isSharedToolDatabase,
  verifyUserDbOwnership,
  SYSTEM_DATABASES,
  PHARMA_EXPORT_CHILD_TABLES,
  REDACTED_KEY_RE,
} from '../server/services/workspaceService.js';
import {
  PHARMA_CHILD_TABLE_DELETES,
  orderTablesForFkSafeDelete,
} from '../server/services/subscriptionChecker.js';
import {
  escapeHtml,
  generateSixDigitOtp,
  hashOtp,
  verifyOtpHash,
  isAllowedOrigin,
  resolveSafeFilePath,
  getTrustedRequestHost,
} from '../server/utils/security.js';
import { getCatalogPlan, isWebhookTimestampFresh, isFfufsaWebhookPayload } from '../server/routes/kelviq.js';
import { toKelviqCustomerId, parseFfufsaUserIdFromCustomerId } from '../server/services/kelviqService.js';
import { getDemoProduct, buildEmbedBaseUrl } from '../server/routes/demo.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

test('FFUFSA resolves every tool to a single shared database name', () => {
  assert.equal(getTenantDatabaseName(1, 'storedude'), 'storedude');
  assert.equal(getTenantDatabaseName(99, 'storedude'), 'storedude');
  assert.equal(getTenantDatabaseName(4, 'nextchef'), 'nextchef');
  assert.equal(getTenantDatabaseName(7, 'pharma'), 'pharma');
  assert.equal(getTenantDatabaseName(12, 'weaving'), 'weaving');
  assert.equal(getTenantDatabaseName(12, 'weavemaster'), 'weaving');
  assert.deepEqual(SHARED_TOOL_DATABASES, {
    storedude: 'storedude',
    nextchef: 'nextchef',
    pharma: 'pharma',
    weaving: 'weaving',
  });
});

test('FFUFSA subscriptionChecker never drops databases and never disables FOREIGN_KEY_CHECKS', () => {
  const src = fs.readFileSync(path.join(rootDir, 'server/services/subscriptionChecker.js'), 'utf8');
  const codeOnly = src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(codeOnly, /DROP\s+DATABASE/i);
  assert.doesNotMatch(codeOnly, /FOREIGN_KEY_CHECKS\s*=\s*0/i);
});

test('FFUFSA Pharma child-table purge covers all 7 child tables and orders parent tables FK-safely', () => {
  const childNames = PHARMA_CHILD_TABLE_DELETES.map((c) => c.tableName);
  assert.deepEqual(childNames, [
    'refresh_tokens',
    'sale_items',
    'prescription_items',
    'po_items',
    'grn_items',
    'journal_lines',
    'payroll_items',
  ]);

  const ordered = orderTablesForFkSafeDelete(
    ['branches', 'users', 'sales', 'delivery_orders', 'customers'],
    [
      { childTable: 'users', parentTable: 'branches' },
      { childTable: 'sales', parentTable: 'branches' },
      { childTable: 'sales', parentTable: 'users' },
      { childTable: 'sales', parentTable: 'customers' },
      { childTable: 'delivery_orders', parentTable: 'sales' },
      { childTable: 'delivery_orders', parentTable: 'customers' },
    ]
  );
  assert.ok(ordered.indexOf('delivery_orders') < ordered.indexOf('sales'));
  assert.ok(ordered.indexOf('sales') < ordered.indexOf('users'));
  assert.ok(ordered.indexOf('users') < ordered.indexOf('branches'));
  assert.ok(ordered.indexOf('sales') < ordered.indexOf('customers'));
});

test('FFUFSA workspaceService blocks system databases, detects shared DBs, and redacts sensitive fields', async () => {
  for (const dbName of ['storedude', 'nextchef', 'pharma', 'weaving']) {
    assert.equal(isSharedToolDatabase(dbName), true);
  }
  assert.equal(isSharedToolDatabase('storedude_user1'), false);

  for (const sysDb of ['ffufsa', 'mysql', 'information_schema', 'performance_schema', 'sys']) {
    assert.equal(SYSTEM_DATABASES.has(sysDb), true);
    const res = await verifyUserDbOwnership(1, sysDb, 'admin');
    assert.equal(res.ok, false);
    assert.equal(res.statusCode, 403);
  }

  assert.deepEqual(
    PHARMA_EXPORT_CHILD_TABLES.map((c) => c.tableName),
    ['sale_items', 'prescription_items', 'po_items', 'grn_items', 'journal_lines', 'payroll_items']
  );

  for (const key of ['password', 'password_hash', 'reset_token', 'jwt_secret', 'session_id', 'code', 'code_hash', 'otp']) {
    assert.equal(REDACTED_KEY_RE.test(key), true, `Expected ${key} to be redacted`);
  }
  assert.equal(REDACTED_KEY_RE.test('product_name'), false);

  const serverSrc = fs.readFileSync(path.join(rootDir, 'server.js'), 'utf8');
  assert.doesNotMatch(serverSrc, /\/api\/time-machine/i);
  assert.doesNotMatch(serverSrc, /\/api\/upgrade/i);
  assert.match(serverSrc, /\/api\/workspaces/);
});

test('FFUFSA static/media/css/rsc path traversal guards reject traversal and dotfiles', () => {
  const mediaRoot = path.join(rootDir, 'media');
  const cssRoot = path.join(rootDir, 'css');
  const rscRoot = path.join(rootDir, 'rsc');

  assert.ok(resolveSafeFilePath(mediaRoot, 'rushi.mp4'));
  assert.equal(resolveSafeFilePath(mediaRoot, '../.env'), null);
  assert.equal(resolveSafeFilePath(mediaRoot, '..\\package.json'), null);
  assert.equal(resolveSafeFilePath(mediaRoot, '.env'), null);
  assert.equal(resolveSafeFilePath(mediaRoot, 'sub/file.mp4'), null);
  assert.equal(resolveSafeFilePath(mediaRoot, 'a..b.mp4'), null);

  assert.ok(resolveSafeFilePath(cssRoot, '0xt8hh0aijjr~.css', { allowTilde: true }));
  assert.equal(resolveSafeFilePath(cssRoot, '../server.js.css', { allowTilde: true }), null);

  assert.ok(resolveSafeFilePath(rscRoot, ['work', 'ffufsa-ai.rsc']));
  assert.equal(resolveSafeFilePath(rscRoot, ['..', 'package.json.rsc']), null);

  const serverSrc = fs.readFileSync(path.join(rootDir, 'server.js'), 'utf8');
  assert.match(serverSrc, /^import 'dotenv\/config';/);
  assert.doesNotMatch(serverSrc, /decodeURIComponent\(req\.params\.name\)/);
  assert.doesNotMatch(serverSrc, /cors\(\{\s*origin:\s*true/);
  assert.match(serverSrc, /dotfiles:\s*'deny'/);
  assert.match(serverSrc, /socket\.destroy\(\)/);
});

test('FFUFSA OTP hashing, timingSafeEqual, CORS allowlist, proxy host trust, and prototype guards work', () => {
  const otp = generateSixDigitOtp();
  assert.match(otp, /^\d{6}$/);
  const hashed = hashOtp(otp);
  assert.match(hashed, /^[0-9a-f]{64}$/);
  assert.equal(verifyOtpHash(otp, hashed), true);
  assert.equal(verifyOtpHash('000000', hashed), otp === '000000');
  assert.equal(verifyOtpHash(otp, otp), false); // Rejects unhashed plaintext

  // CORS allowlist
  const prevEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  assert.equal(isAllowedOrigin('https://ffufsa.com'), true);
  assert.equal(isAllowedOrigin('https://www.ffufsa.com'), true);
  assert.equal(isAllowedOrigin('https://evil.example.com'), false);
  assert.equal(isAllowedOrigin('http://localhost:3001'), false);
  process.env.NODE_ENV = 'development';
  assert.equal(isAllowedOrigin('http://localhost:3001'), true);
  process.env.NODE_ENV = prevEnv;

  // Proxy host trust
  const untrustedReq = {
    socket: { remoteAddress: '203.0.113.10' },
    headers: { host: 'ffufsa.com', 'x-forwarded-host': 'storedude.ffufsa.com' },
  };
  assert.equal(getTrustedRequestHost(untrustedReq), 'ffufsa.com');

  const trustedReq = {
    socket: { remoteAddress: '127.0.0.1' },
    headers: { host: '127.0.0.1:3001', 'x-forwarded-host': 'storedude.ffufsa.com' },
  };
  assert.equal(getTrustedRequestHost(trustedReq), 'storedude.ffufsa.com');

  // HTML escaping
  assert.equal(escapeHtml('<script>"alert"</script>'), '&lt;script&gt;&quot;alert&quot;&lt;/script&gt;');

  // Prototype-pollution guards
  assert.equal(getCatalogPlan('__proto__'), null);
  assert.equal(getCatalogPlan('constructor'), null);
  assert.equal(getCatalogPlan('toString'), null);
  assert.ok(getCatalogPlan('storedude-pro'));

  assert.equal(getDemoProduct('__proto__'), null);
  assert.equal(getDemoProduct('constructor'), null);
  assert.equal(getDemoProduct('toString'), null);
  assert.ok(getDemoProduct('storedude'));

  // Demo embed port validation
  const badPortReq = {
    socket: { remoteAddress: '127.0.0.1' },
    headers: { host: 'localhost:3001@evil.com' },
  };
  assert.equal(buildEmbedBaseUrl(badPortReq, 'storedude'), 'http://storedude.localhost:3001');

  // Kelviq webhook timestamp freshness
  const nowSec = Math.floor(Date.now() / 1000);
  assert.equal(isWebhookTimestampFresh(String(nowSec)), true);
  assert.equal(isWebhookTimestampFresh(String(nowSec - 600)), false);
  assert.equal(isWebhookTimestampFresh('not-a-timestamp'), false);

  // Shared Kelviq org customer-ID isolation (`ffufsa_<userId>` vs raw numeric aitoolssystem IDs)
  assert.equal(toKelviqCustomerId(42), 'ffufsa_42');
  assert.equal(toKelviqCustomerId('42'), 'ffufsa_42');
  assert.equal(toKelviqCustomerId('ffufsa_42'), 'ffufsa_42');
  assert.equal(parseFfufsaUserIdFromCustomerId('ffufsa_42'), 42);
  assert.equal(parseFfufsaUserIdFromCustomerId('42'), null);
  assert.equal(parseFfufsaUserIdFromCustomerId('ffufsa_abc'), null);
  assert.equal(isFfufsaWebhookPayload('ffufsa_42', {}), true);
  assert.equal(isFfufsaWebhookPayload('42', {}), false);
  assert.equal(isFfufsaWebhookPayload('42', { app: 'ffufsa' }), true);
});
