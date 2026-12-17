import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import httpProxy from 'http-proxy';

import pool from './server/db/connection.js';
import { initDatabase } from './server/db/init.js';
import authRouter from './server/routes/auth.js';
import kelviqRouter, { kelviqWebhookHandler } from './server/routes/kelviq.js';
import timeMachineRouter from './server/routes/timeMachine.js';
import upgradeRouter from './server/routes/upgrade.js';
import desktopCancelRouter from './server/routes/desktopCancel.js';
import demoRouter, { startDemoResetScheduler } from './server/routes/demo.js';
import { startSubscriptionChecker } from './server/services/subscriptionChecker.js';
import { startTimeMachineScheduler } from './server/services/timeMachineService.js';

dotenv.config({ override: true });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = parseInt(process.env.PORT || '3001', 10);
const STOREDUDE_URL = process.env.STOREDUDE_URL || 'http://127.0.0.1:3004';
const WEAVING_URL = process.env.WEAVING_URL || 'http://127.0.0.1:3008';
const NEXTCHEF_URL = process.env.NEXTCHEF_URL || 'http://127.0.0.1:3011';
const PHARMA_URL = process.env.PHARMA_URL || 'http://127.0.0.1:3012';
const portalDistPath = path.join(__dirname, 'portal-dist');

// -------------------------------------------------------------------
// 1. Reverse Proxy Gateway for *.ffufsa.com Business Systems
// Mounted at the very top BEFORE body parsers to stream raw HTTP bodies
// -------------------------------------------------------------------
const proxy = httpProxy.createProxyServer({ xfwd: true, ws: true });

proxy.on('error', (err, req, res) => {
  console.error(`[GATEWAY DISPATCHER ERROR] Failed proxying ${req?.headers?.host}${req?.url}:`, err.message);
  if (res && typeof res.writeHead === 'function' && !res.headersSent) {
    res.writeHead(502, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`
      <!DOCTYPE html>
      <html>
        <head><title>Service Starting Up · FFUFSA</title></head>
        <body style="font-family: sans-serif; background: #040508; color: #fff; text-align: center; padding: 60px 20px;">
          <h2 style="color: #93c5fd;">502 - Application Gateway Notice</h2>
          <p style="color: #a1a1aa;">The requested FFUFSA business system is starting up or temporarily offline.</p>
          <p style="color: #71717a; font-size: 13px;">Host: ${req?.headers?.host || 'Unknown'}</p>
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
  const target = resolveProxyTarget(req.headers['x-forwarded-host'] || req.headers.host || '');
  if (target) {
    return proxy.web(req, res, { target });
  }
  next();
});

// Middleware
app.use(cors({ origin: true, credentials: true }));
app.use(cookieParser(process.env.COOKIE_SECRET));

// Kelviq Webhook MUST receive the raw unparsed request body before express.json()
app.post('/api/kelviq/webhooks', express.raw({ type: 'application/json' }), kelviqWebhookHandler);

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Request logger
app.use((req, _res, next) => {
  if (req.url !== '/debug-log-error') {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  }
  next();
});

app.post('/debug-log-error', (req, res) => {
  console.error(`\n!!! BROWSER ERROR RECEIVED !!!\nMessage: ${req.body?.message}\nFile: ${req.body?.filename}:${req.body?.lineno}`);
  res.status(200).send('Logged');
});

// Health endpoint
app.get('/api/health', async (_req, res) => {
  try {
    const [result] = await pool.query('SELECT 1 as is_alive, NOW() as server_time');
    res.json({
      status: 'ok',
      service: 'ffufsa',
      database: process.env.DB_NAME || 'ffufsa',
      connected: true,
      mysqlTime: result[0].server_time,
      port: PORT,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({
      status: 'error',
      service: 'ffufsa',
      database: process.env.DB_NAME || 'ffufsa',
      connected: false,
      error: err.message,
      port: PORT,
    });
  }
});

// API Routes
app.use('/api/auth', authRouter);
app.use('/api/kelviq', kelviqRouter);
app.use('/api/time-machine', timeMachineRouter);
app.use('/api/upgrade', upgradeRouter);
app.use('/api/subscriptions', desktopCancelRouter);
app.use('/api/demo', demoRouter);

app.post('/api/tenant/export-sqlite', async (req, res) => {
  try {
    const backendRes = await fetch(`${STOREDUDE_URL}/api/tenant/export-sqlite`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-desktop-client': req.headers['x-desktop-client'] || 'storedude-tauri-desktop',
      },
      body: JSON.stringify(req.body),
    });
    const data = await backendRes.json().catch(() => null);
    return res.status(backendRes.status).json(data || { success: false, error: 'Empty response from StoreDude server' });
  } catch (err) {
    return res.status(502).json({ success: false, error: `StoreDude backend unavailable: ${err.message}` });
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
    const target = LEGACY_WORK_REDIRECTS[cleanPath];
    if (target) return res.redirect(302, target);
    res.setHeader('Cache-Control', 'no-store, must-revalidate');
    return res.sendFile(path.join(__dirname, 'index.html'));
  }
  next();
});

app.use((req, res, next) => {
  if (req.query && req.query._rsc) {
    const rscParam = req.query._rsc;
    const cleanPath = req.path.replace(/\/$/, '');

    res.setHeader('Content-Type', 'text/x-component');
    res.setHeader('Cache-Control', 'no-store, must-revalidate');

    const legacy = LEGACY_RSC_MAP[cleanPath];
    if (legacy) {
      const legacyPath = path.join(__dirname, 'rsc', legacy.file);
      return fs.readFile(legacyPath, 'utf8', (readErr, data) => {
        if (readErr) return res.status(404).send('RSC Not Found');
        const patched = data.replace(`["slug","${legacy.from}","d",null]`, `["slug","${legacy.to}","d",null]`);
        return res.send(patched);
      });
    }

    let rscFile = '';
    if (cleanPath === '' || cleanPath === '/') {
      if (rscParam === '1pn8p') rscFile = 'home_1pn8p.rsc';
      else if (rscParam === 'nn07o') rscFile = 'home_nn07o.rsc';
      else if (rscParam === 'ivliq') rscFile = 'home_ivliq.rsc';
      else rscFile = 'home_1pn8p.rsc';
    } else {
      rscFile = `${cleanPath.substring(1)}.rsc`;
    }

    const rscPath = path.join(__dirname, 'rsc', rscFile);
    res.sendFile(rscPath, (err) => {
      if (err) {
        const fallbackPath = path.join(__dirname, 'rsc', 'home_1pn8p.rsc');
        res.sendFile(fallbackPath, (fallbackErr) => {
          if (fallbackErr) res.status(404).send('RSC Not Found');
        });
      }
    });
    return;
  }
  next();
});

app.use('/css', express.static(path.join(__dirname, 'css'), noStoreStaticOpts));
app.use('/fonts', express.static(path.join(__dirname, 'fonts')));
app.use('/images', express.static(path.join(__dirname, 'images'), noStoreStaticOpts));
app.use('/js', express.static(path.join(__dirname, 'js'), noStoreStaticOpts));
app.use('/media', express.static(path.join(__dirname, 'media')));
app.use('/audio', express.static(path.join(__dirname, 'audio')));
app.use('/assets', express.static(path.join(__dirname, 'assets')));

app.get('/_next/static/chunks/:name.css', (req, res) => {
  const cssName = decodeURIComponent(req.params.name);
  res.setHeader('Cache-Control', 'no-store, must-revalidate');
  res.sendFile(path.join(__dirname, 'css', `${cssName}.css`), (err) => {
    if (err) res.status(404).send('Not Found');
  });
});
app.use('/_next/static/chunks', express.static(path.join(__dirname, 'js'), noStoreStaticOpts));
app.use('/_next/static/media', express.static(path.join(__dirname, 'fonts')));
app.use('/_next/static/fonts', express.static(path.join(__dirname, 'fonts')));

app.get('/video/team/:name', (req, res) => {
  res.sendFile(path.join(__dirname, 'media', req.params.name));
});
app.get('/video/:name', (req, res) => {
  res.sendFile(path.join(__dirname, 'media', req.params.name));
});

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
  startTimeMachineScheduler();
  startDemoResetScheduler();
});

server.keepAliveTimeout = 65000;
server.headersTimeout = 66000;

server.on('upgrade', (req, socket, head) => {
  const target = resolveProxyTarget(req.headers['x-forwarded-host'] || req.headers.host || '');
  if (target) {
    proxy.ws(req, socket, head, { target });
  }
});
