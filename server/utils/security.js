import crypto from 'crypto';
import path from 'path';

const PRODUCTION_ORIGINS = new Set([
  'https://ffufsa.com',
  'https://www.ffufsa.com',
]);

const LOCALHOST_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/i;

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured.');
  }
  return secret;
}

export function getWeeklyChallengeSecret() {
  return `${getJwtSecret()}:weekly_challenge`;
}

export function generateSixDigitOtp() {
  return crypto.randomInt(100000, 1000000).toString();
}

export function hashOtp(code) {
  return crypto.createHash('sha256').update(String(code ?? '').trim(), 'utf8').digest('hex');
}

export function verifyOtpHash(plainCode, storedHash) {
  if (typeof plainCode !== 'string' || typeof storedHash !== 'string') return false;
  const trimmedStored = storedHash.trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(trimmedStored)) return false;
  const computed = hashOtp(plainCode);
  const a = Buffer.from(computed, 'hex');
  const b = Buffer.from(trimmedStored, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function isTrustedProxyAddress(remoteAddress = '') {
  const addr = String(remoteAddress || '').trim();
  if (!addr) return false;
  if (addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1') {
    return true;
  }
  const extra = (process.env.TRUSTED_PROXY_IPS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return extra.includes(addr);
}

export function getTrustedRequestHost(req) {
  const remote = req?.socket?.remoteAddress || '';
  if (isTrustedProxyAddress(remote) && req?.headers?.['x-forwarded-host']) {
    return String(req.headers['x-forwarded-host']).split(',')[0].trim();
  }
  return String(req?.headers?.host || '').trim();
}

export function isAllowedOrigin(origin) {
  if (!origin || typeof origin !== 'string') return false;
  const clean = origin.trim().replace(/\/+$/, '');
  if (PRODUCTION_ORIGINS.has(clean)) return true;

  for (const envUrl of [process.env.APP_URL, process.env.FRONTEND_URL]) {
    if (!envUrl) continue;
    try {
      const parsed = new URL(envUrl);
      if (clean === parsed.origin) return true;
    } catch {}
  }

  if (process.env.NODE_ENV !== 'production' && LOCALHOST_ORIGIN_RE.test(clean)) {
    return true;
  }
  return false;
}

export function resolveBaseAppUrl(req) {
  const configured = (process.env.APP_URL || process.env.FRONTEND_URL || 'https://ffufsa.com').replace(/\/+$/, '');
  if (process.env.NODE_ENV !== 'production') {
    const origin = String(req?.headers?.origin || '').trim().replace(/\/+$/, '');
    if (origin && LOCALHOST_ORIGIN_RE.test(origin)) {
      return origin;
    }
  }
  return configured;
}

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function requireTrustedOriginForCookies(req, res, next) {
  if (!STATE_CHANGING_METHODS.has(req.method)) return next();
  // Only enforce CSRF origin check when request relies on cookie auth (not Bearer token or anonymous/webhook)
  const hasSessionCookie = Boolean(req.cookies?.session_token);
  const hasBearer = Boolean(req.headers.authorization && req.headers.authorization.startsWith('Bearer '));
  if (!hasSessionCookie || hasBearer) return next();

  const originHeader = req.headers.origin;
  if (originHeader) {
    if (isAllowedOrigin(originHeader)) return next();
    return res.status(403).json({ success: false, error: 'Cross-origin request rejected.' });
  }

  const refererHeader = req.headers.referer;
  if (refererHeader) {
    try {
      const refOrigin = new URL(refererHeader).origin;
      if (isAllowedOrigin(refOrigin)) return next();
    } catch {}
  }

  return res.status(403).json({ success: false, error: 'Missing or untrusted request origin.' });
}

export function isSafeFilenameSegment(name, { allowTilde = false } = {}) {
  if (typeof name !== 'string' || !name || name.length > 200) return false;
  if (name.startsWith('.') || name.includes('..') || name.includes('/') || name.includes('\\') || name.includes('\0')) {
    return false;
  }
  const pattern = allowTilde ? /^[a-zA-Z0-9._~-]+$/ : /^[a-zA-Z0-9._-]+$/;
  return pattern.test(name);
}

export function resolveSafeFilePath(rootDir, relativeSegments, opts = {}) {
  const resolvedRoot = path.resolve(rootDir);
  const segments = Array.isArray(relativeSegments) ? relativeSegments : [relativeSegments];
  if (segments.length === 0) return null;
  for (const seg of segments) {
    if (!isSafeFilenameSegment(seg, opts)) return null;
  }
  const relPath = path.join(...segments);
  const fullPath = path.resolve(resolvedRoot, relPath);
  if (!fullPath.startsWith(resolvedRoot + path.sep)) return null;
  return { relPath, fullPath, rootDir: resolvedRoot };
}

export function createRateLimiter({ windowMs = 60_000, max = 30, keyFn, message = 'Too many requests. Please try again later.' } = {}) {
  const hits = new Map();
  const MAX_ENTRIES = 10_000;

  const prune = (now) => {
    for (const [k, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(k);
    }
  };

  return (req, res, next) => {
    const now = Date.now();
    if (hits.size > MAX_ENTRIES) prune(now);

    const key = keyFn ? keyFn(req) : (req.ip || req.socket?.remoteAddress || 'unknown');
    const existing = hits.get(key);
    if (!existing || existing.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    existing.count += 1;
    if (existing.count > max) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({ success: false, error: message });
    }
    return next();
  };
}
