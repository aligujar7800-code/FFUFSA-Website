import express from 'express';
import { getTrustedRequestHost } from '../utils/security.js';

const router = express.Router();

export const DEMO_PRODUCTS = {
  storedude: {
    tool: 'storedude',
    mode: 'browser-storage',
    businessName: 'Al-Madina Demo Superstore',
    subdomain: 'storedude',
    entryPath: '/',
  },
  nextchef: {
    tool: 'nextchef',
    mode: 'browser-storage',
    businessName: 'Spice Route Demo Kitchen',
    subdomain: 'nextchef',
    entryPath: '/',
  },
  pharma: {
    tool: 'pharma',
    mode: 'browser-storage',
    businessName: 'CarePlus Demo Pharmacy',
    subdomain: 'pharma',
    entryPath: '/dashboard',
  },
  weaving: {
    tool: 'weaving',
    mode: 'browser-storage',
    businessName: 'FFUFSA Demo Textile Mills',
    subdomain: 'weaving',
    entryPath: '/demo',
  },
};

export function getDemoProduct(productId) {
  const key = String(productId || '').toLowerCase().trim();
  return Object.hasOwn(DEMO_PRODUCTS, key) ? DEMO_PRODUCTS[key] : null;
}

export function buildEmbedBaseUrl(req, subdomain) {
  const rawHost = getTrustedRequestHost(req).toLowerCase();
  const [hostNoPort, rawPort] = rawHost.split(':');
  if (hostNoPort === 'localhost' || hostNoPort === '127.0.0.1') {
    const fallbackPort = /^\d{1,5}$/.test(String(process.env.PORT || '')) ? String(process.env.PORT) : '3001';
    const validPort =
      rawPort && /^\d{1,5}$/.test(rawPort) && Number(rawPort) >= 1 && Number(rawPort) <= 65535
        ? rawPort
        : fallbackPort;
    return `http://${subdomain}.localhost:${validPort}`;
  }
  return `https://${subdomain}.ffufsa.com`;
}

/**
 * POST /api/demo/session/:productId
 * Returns the live embedded app URL running entirely in browser Web Storage / IndexedDB (zero MySQL demo DBs).
 */
router.post('/session/:productId', (req, res) => {
  const cfg = getDemoProduct(req.params.productId);
  if (!cfg) {
    return res.status(404).json({ success: false, error: 'Unknown product for live demo.' });
  }

  const baseUrl = buildEmbedBaseUrl(req, cfg.subdomain);
  const resetFlag = req.body?.reset ? '&reset_demo=1' : '';
  const separator = cfg.entryPath.includes('?') ? '&' : '?';
  const embedUrl = `${baseUrl}${cfg.entryPath}${separator}demo=1${resetFlag}`;
  const displayUrl =
    cfg.entryPath === '/demo'
      ? `https://${cfg.subdomain}.ffufsa.com/demo`
      : `https://${cfg.subdomain}.ffufsa.com/?demo=1`;

  return res.json({
    success: true,
    tool: cfg.tool,
    mode: 'browser-storage',
    businessName: cfg.businessName,
    displayUrl,
    embedUrl,
  });
});

/**
 * POST /api/demo/reset/:productId
 * All 4 product demos run privately in browser Web Storage / IndexedDB and reset instantly on client reload.
 */
router.post('/reset/:productId', (req, res) => {
  if (!getDemoProduct(req.params.productId)) {
    return res.status(404).json({ success: false, error: 'Unknown product.' });
  }
  return res.json({ success: true, mode: 'browser-storage', resetOnClient: true });
});

export function startDemoResetScheduler() {
  // All 4 live demos run in browser Web Storage / IndexedDB; no MySQL demo DB cleanup required.
}

export default router;
