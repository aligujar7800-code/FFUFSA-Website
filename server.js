import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import httpProxy from 'http-proxy';

import pool from './server/db/connection.js';
import { initDatabase } from './server/db/init.js';
import authRouter from './server/routes/auth.js';
import kelviqRouter, { kelviqWebhookHandler } from './server/routes/kelviq.js';
import workspacesRouter from './server/routes/workspaces.js';
import desktopCancelRouter from './server/routes/desktopCancel.js';
import demoRouter, { startDemoResetScheduler } from './server/routes/demo.js';
import { startSubscriptionChecker } from './server/services/subscriptionChecker.js';
import {
  escapeHtml,
  getTrustedRequestHost,
  isAllowedOrigin,
  requireTrustedOriginForCookies,
  resolveSafeFilePath,
  createRateLimiter,
} from './server/utils/security.js';

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  console.error('[FATAL] JWT_SECRET is required in production. Refusing to start.');
  process.exit(1);
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = parseInt(process.env.PORT || '3001', 10);
const STOREDUDE_URL = process.env.STOREDUDE_URL || 'http://127.0.0.1:3004';
const WEAVING_URL = process.env.WEAVING_URL || 'http://127.0.0.1:3008';
const NEXTCHEF_URL = process.env.NEXTCHEF_URL || 'http://127.0.0.1:3011';
const PHARMA_URL = process.env.PHARMA_URL || 'http://127.0.0.1:3012';
const portalDistPath = path.join(__dirname, 'portal-dist');
const mediaRoot = path.resolve(__dirname, 'media');
const cssRoot = path.resolve(__dirname, 'css');
const rscRoot = path.resolve(__dirname, 'rsc');

// -------------------------------------------------------------------
// 1. Reverse Proxy Gateway for *.ffufsa.com Business Systems
// Mounted at the very top BEFORE body parsers to stream raw HTTP bodies
// -------------------------------------------------------------------
const proxy = httpProxy.createProxyServer({ xfwd: true, ws: true });

proxy.on('error', (err, req, res) => {
  const safeLogPath = String(req?.url || '').split('?')[0];
  console.error(`[GATEWAY DISPATCHER ERROR] Failed proxying ${req?.headers?.host}${safeLogPath}:`, err.message);
  if (res && typeof res.writeHead === 'function' && !res.headersSent) {
    const safeHost = escapeHtml(req?.headers?.host || 'Unknown');
    res.writeHead(502, {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(`
      <!DOCTYPE html>
      <html>
        <head><title>Service Starting Up · FFUFSA</title></head>
        <body style="font-family: sans-serif; background: #040508; color: #fff; text-align: center; padding: 60px 20px;">
          <h2 style="color: #93c5fd;">502 - Application Gateway Notice</h2>
          <p style="color: #a1a1aa;">The requested FFUFSA business system is starting up or temporarily offline.</p>
          <p style="color: #71717a; font-size: 13px;">Host: ${safeHost}</p>
        </body>
      </html>
    `);
  }
});

function resolveProxyTarget(rawHost = '') {
  const host = String(rawHost).toLowerCase().split(':')[0];
  if (
    host.endsWith('-nextchef.ffufsa.com') ||
    host.endsWith('_nextchef.ffufsa.com') ||
    host === 'nextchef.ffufsa.com' ||
    host === 'nextchef.localhost' ||
    host.endsWith('-nextchef.localhost')
  ) {
    return NEXTCHEF_URL;
  }
  if (
    host.endsWith('-weaving.ffufsa.com') ||
    host.endsWith('_weaving.ffufsa.com') ||
    host === 'weaving.ffufsa.com' ||
    host === 'weaving.localhost' ||
    host.endsWith('-weaving.localhost')
  ) {
    return WEAVING_URL;
  }
  if (
    host.endsWith('-storedude.ffufsa.com') ||
    host.endsWith('_storedude.ffufsa.com') ||
    host === 'storedude.ffufsa.com' ||
    host === 'storedude.localhost' ||
    host.endsWith('-storedude.localhost')
  ) {
    return STOREDUDE_URL;
  }
  if (
    host.endsWith('-pharma.ffufsa.com') ||
    host.endsWith('_pharma.ffufsa.com') ||
    host === 'pharma.ffufsa.com' ||
    host === 'pharma.localhost' ||
    host.endsWith('-pharma.localhost')
  ) {
    return PHARMA_URL;
  }
  return null;
}

app.use((req, res, next) => {
  const target = resolveProxyTarget(getTrustedRequestHost(req));
  if (target) {
    return proxy.web(req, res, { target });
  }
  next();
});

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  next();
});

// CORS with explicit allowlist
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || isAllowedOrigin(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(cookieParser(process.env.COOKIE_SECRET));

// Request logger (logs req.path only — never query strings containing tokens)
app.use((req, _res, next) => {
  if (req.path !== '/debug-log-error') {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  }
  next();
});

// Kelviq Webhook MUST receive the raw unparsed request body before express.json()
app.post('/api/kelviq/webhooks', express.raw({ type: 'application/json', limit: '1mb' }), kelviqWebhookHandler);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Origin CSRF enforcement for cookie-authenticated state-changing API requests
app.use('/api', requireTrustedOriginForCookies);

// Development-only, rate-limited browser error logging
const debugLogLimiter = createRateLimiter({ windowMs: 60_000, max: 20 });
app.post('/debug-log-error', debugLogLimiter, (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).send('Not Found');
  }
  const msg = String(req.body?.message || '').slice(0, 500);
  const file = String(req.body?.filename || '').slice(0, 200);
  const lineno = Number.isFinite(Number(req.body?.lineno)) ? Number(req.body.lineno) : 0;
  console.error(`\n!!! BROWSER ERROR RECEIVED !!!\nMessage: ${msg}\nFile: ${file}:${lineno}`);
  return res.status(200).send('Logged');
});

// Health endpoint (sanitized error output)
app.get('/api/health', async (_req, res) => {
  try {
    const [result] = await pool.query('SELECT 1 as is_alive, NOW() as server_time');
    res.json({
      status: 'ok',
      service: 'ffufsa',
      connected: true,
      mysqlTime: result[0].server_time,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[HEALTH CHECK ERROR]', err.message);
    res.status(500).json({
      status: 'error',
      service: 'ffufsa',
      connected: false,
      error: 'Service health check failed',
    });
  }
});

// API Routes
app.use('/api/auth', authRouter);
app.use('/api/kelviq', kelviqRouter);
app.use('/api/workspaces', workspacesRouter);
app.use('/api/subscriptions', desktopCancelRouter);
app.use('/api/demo', demoRouter);

const exportSqliteLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 10,
  message: 'Too many SQLite export requests. Please wait a minute.',
});

app.post('/api/tenant/export-sqlite', exportSqliteLimiter, async (req, res) => {
  try {
    const forwardHeaders = { 'Content-Type': 'application/json' };
    if (req.headers.authorization) {
      forwardHeaders.Authorization = req.headers.authorization;
    }
    if (req.headers['x-desktop-client']) {
      forwardHeaders['x-desktop-client'] = String(req.headers['x-desktop-client']);
    }

    const backendRes = await fetch(`${STOREDUDE_URL}/api/tenant/export-sqlite`, {
      method: 'POST',
      headers: forwardHeaders,
      body: JSON.stringify(req.body),
      signal: AbortSignal.timeout(30_000),
    });
    const data = await backendRes.json().catch(() => null);
    return res.status(backendRes.status).json(data || { success: false, error: 'Empty response from StoreDude server' });
  } catch (err) {
    console.error('[EXPORT SQLITE PROXY ERROR]', err.message);
    return res.status(502).json({ success: false, error: 'StoreDude backend temporarily unavailable.' });
  }
});

// Serve Portal React SPA (Products catalog, Dashboard, Checkout, Auth)
app.use('/portal-assets', express.static(path.join(portalDistPath, 'portal-assets'), { maxAge: '7d' }));

const PORTAL_ROUTES = [
  '/products',
  '/products/:productId',
  '/dashboard',
  '/checkout',
  '/login',
  '/log-in',
  '/signup',
  '/sign-up',
  '/verify-email',
  '/forgot-password',
  '/reset-password',
];

app.get(PORTAL_ROUTES, (req, res) => {
  const portalIndex = path.join(portalDistPath, 'index.html');
  if (!fs.existsSync(portalIndex)) {
    return res.status(503).send('Portal bundle is building or missing. Run `npm run build:portal` in F:\\Apps\\FFUFSA.');
  }
  res.setHeader('Cache-Control', 'no-store, must-revalidate');
  return res.sendFile(portalIndex);
});

// Existing FFUFSA Static Portfolio & Next.js RSC Routes
const noStoreStaticOpts = {
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'no-store, must-revalidate');
  },
};

const LEGACY_WORK_REDIRECTS = {
  '/work/myworker-ai': '/work/ffufsa-ai',
  '/work/pulse-studio': '/work/storemind-ai',
  '/work/loftloom': '/work/3danimix',
};

const LEGACY_RSC_MAP = {
  '/work/myworker-ai': { file: path.join('work', 'ffufsa-ai.rsc'), from: 'ffufsa-ai', to: 'myworker-ai' },
  '/work/pulse-studio': { file: path.join('work', 'storemind-ai.rsc'), from: 'storemind-ai', to: 'pulse-studio' },
  '/work/loftloom': { file: path.join('work', '3danimix.rsc'), from: '3danimix', to: 'loftloom' },
};

app.get('/work/:slug', (req, res, next) => {
  if (!(req.query && req.query._rsc)) {
    const cleanPath = req.path.replace(/\/+$/, '');
    const target = Object.hasOwn(LEGACY_WORK_REDIRECTS, cleanPath) ? LEGACY_WORK_REDIRECTS[cleanPath] : null;
    if (target) return res.redirect(302, target);
    res.setHeader('Cache-Control', 'no-store, must-revalidate');
    return res.sendFile(path.join(__dirname, 'index.html'));
  }
  next();
});

app.use((req, res, next) => {
  if (req.query && req.query._rsc) {
    const rscParam = String(req.query._rsc || '');
    const cleanPath = req.path.replace(/\/+$/, '');

    res.setHeader('Content-Type', 'text/x-component');
    res.setHeader('Cache-Control', 'no-store, must-revalidate');

    const legacy = Object.hasOwn(LEGACY_RSC_MAP, cleanPath) ? LEGACY_RSC_MAP[cleanPath] : null;
    if (legacy) {
      const legacyPath = path.resolve(rscRoot, legacy.file);
      if (!legacyPath.startsWith(rscRoot + path.sep)) {
        return res.status(400).send('Invalid RSC path');
      }
      return fs.readFile(legacyPath, 'utf8', (readErr, data) => {
        if (readErr) return res.status(404).send('RSC Not Found');
        const patched = data.replace(`["slug","${legacy.from}","d",null]`, `["slug","${legacy.to}","d",null]`);
        return res.send(patched);
      });
    }

    let safeRsc = null;
    if (cleanPath === '' || cleanPath === '/') {
      let homeFile = 'home_1pn8p.rsc';
      if (rscParam === 'nn07o') homeFile = 'home_nn07o.rsc';
      else if (rscParam === 'ivliq') homeFile = 'home_ivliq.rsc';
      safeRsc = resolveSafeFilePath(rscRoot, [homeFile]);
    } else {
      const rawSegments = cleanPath.replace(/^\/+/, '').split('/');
      if (rawSegments.length <= 2) {
        const fileSegments = [...rawSegments];
        fileSegments[fileSegments.length - 1] = `${fileSegments[fileSegments.length - 1]}.rsc`;
        safeRsc = resolveSafeFilePath(rscRoot, fileSegments);
      }
    }

    if (!safeRsc) {
      return res.status(400).send('Invalid RSC path');
    }

    res.sendFile(safeRsc.relPath, { root: rscRoot, dotfiles: 'deny' }, (err) => {
      if (err && !res.headersSent) {
        res.sendFile('home_1pn8p.rsc', { root: rscRoot, dotfiles: 'deny' }, (fallbackErr) => {
          if (fallbackErr && !res.headersSent) res.status(404).send('RSC Not Found');
        });
      }
    });
    return;
  }
  next();
});

app.use('/css', express.static(cssRoot, noStoreStaticOpts));
app.use('/fonts', express.static(path.join(__dirname, 'fonts')));
app.use('/images', express.static(path.join(__dirname, 'images'), noStoreStaticOpts));
app.use('/js', express.static(path.join(__dirname, 'js'), noStoreStaticOpts));
app.use('/media', express.static(mediaRoot));
app.use('/audio', express.static(path.join(__dirname, 'audio')));
app.use('/assets', express.static(path.join(__dirname, 'assets')));

app.get('/_next/static/chunks/:name.css', (req, res) => {
  const safeCss = resolveSafeFilePath(cssRoot, `${req.params.name}.css`, { allowTilde: true });
  if (!safeCss) {
    return res.status(400).send('Invalid asset path');
  }
  res.setHeader('Cache-Control', 'no-store, must-revalidate');
  return res.sendFile(safeCss.relPath, { root: cssRoot, dotfiles: 'deny' }, (err) => {
    if (err && !res.headersSent) res.status(404).send('Not Found');
  });
});
app.use('/_next/static/chunks', express.static(path.join(__dirname, 'js'), noStoreStaticOpts));
app.use('/_next/static/media', express.static(path.join(__dirname, 'fonts')));
app.use('/_next/static/fonts', express.static(path.join(__dirname, 'fonts')));

function sendSafeMediaFile(req, res) {
  const safeMedia = resolveSafeFilePath(mediaRoot, req.params.name);
  if (!safeMedia) {
    return res.status(400).send('Invalid media path');
  }
  return res.sendFile(safeMedia.relPath, { root: mediaRoot, dotfiles: 'deny' }, (err) => {
    if (err && !res.headersSent) res.status(404).send('Not Found');
  });
}

app.get('/video/team/:name', sendSafeMediaFile);
app.get('/video/:name', sendSafeMediaFile);

app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ success: false, error: 'Endpoint not found' });
  }
  const ext = path.extname(req.path);
  if (ext) {
    return res.status(404).send('Not Found');
  }
  res.setHeader('Cache-Control', 'no-store, must-revalidate');
  return res.sendFile(path.join(__dirname, 'index.html'));
});

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`========================================================`);
  console.log(`FFUFSA Unified Server running on http://localhost:${PORT}`);
  console.log(`Database: MySQL (${process.env.DB_NAME || 'ffufsa'}) on port ${process.env.DB_PORT || 3306}`);
  console.log(`Gateway Targets:`);
  console.log(`  - StoreDude:   *.storedude.ffufsa.com -> ${STOREDUDE_URL}`);
  console.log(`  - WeaveMaster: *.weaving.ffufsa.com   -> ${WEAVING_URL}`);
  console.log(`  - NextChef:    *.nextchef.ffufsa.com  -> ${NEXTCHEF_URL}`);
  console.log(`  - Pharma:      *.pharma.ffufsa.com    -> ${PHARMA_URL}`);
  console.log(`========================================================`);

  initDatabase().catch((err) => {
    console.error('[DB BOOT INIT ERROR]', err.message);
  });
  startSubscriptionChecker();
  startDemoResetScheduler();
});

server.keepAliveTimeout = 65000;
server.headersTimeout = 66000;

server.on('upgrade', (req, socket, head) => {
  const target = resolveProxyTarget(getTrustedRequestHost(req));
  if (target) {
    proxy.ws(req, socket, head, { target });
  } else {
    socket.destroy();
  }
});
