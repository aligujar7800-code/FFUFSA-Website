import express from 'express';
import bcrypt from 'bcryptjs';
import pool from '../db/connection.js';
import {
  sendSubscriptionCancellationCodeEmail,
  sendSubscriptionCancelledNoticeEmail,
} from '../services/resendService.js';
import {
  getKelviqClient,
  invalidateCustomerCache,
  toKelviqCustomerId,
  TOOL_TO_PLAN,
} from '../services/kelviqService.js';
import { normalizeToolName } from '../services/toolProvisioner.js';
import {
  generateSixDigitOtp,
  hashOtp,
  verifyOtpHash,
  createRateLimiter,
} from '../utils/security.js';

const router = express.Router();
const cancellationSessions = new Map();
const MAX_CANCEL_ATTEMPTS = 5;
const ALLOWED_TOOLS = new Set(['storedude', 'nextchef', 'pharma', 'weaving']);

const requestCancelLimiter = createRateLimiter({
  windowMs: 15 * 60_000,
  max: 8,
  keyFn: (req) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    return email ? `${ip}:${email}` : ip;
  },
});

const confirmCancelLimiter = createRateLimiter({
  windowMs: 15 * 60_000,
  max: 15,
});

function pruneExpiredSessions() {
  const now = Date.now();
  for (const [key, sess] of cancellationSessions) {
    if (sess.expiresAt <= now) cancellationSessions.delete(key);
  }
}

router.post('/request-cancellation-otp', requestCancelLimiter, async (req, res) => {
  try {
    const isDesktopClient = req.headers['x-desktop-client'] === 'storedude-tauri-desktop' || Boolean(req.body?.isDesktopApp);
    if (!isDesktopClient) {
      return res.status(403).json({
        success: false,
        error: 'Cancellation verification is only permitted from the StoreDude Desktop Application.',
      });
    }

    const { email, password, toolName = 'storedude' } = req.body || {};
    if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required to request a cancellation code.' });
    }

    const cleanTool = normalizeToolName(typeof toolName === 'string' ? toolName : 'storedude');
    if (!ALLOWED_TOOLS.has(cleanTool)) {
      return res.status(400).json({ success: false, error: 'Unsupported tool specified.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const [users] = await pool.query(
      'SELECT id, email, full_name, role, password_hash FROM users WHERE email = ? LIMIT 1',
      [cleanEmail]
    );
    if (users.length === 0) {
      return res.status(401).json({ success: false, error: 'Invalid credentials. Verification failed.' });
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, error: 'Invalid credentials. Verification failed.' });
    }

    pruneExpiredSessions();
    const code = generateSixDigitOtp();
    cancellationSessions.set(`${cleanEmail}:${cleanTool}`, {
      codeHash: hashOtp(code),
      attempts: 0,
      expiresAt: Date.now() + 10 * 60 * 1000,
      userId: user.id,
      email: user.email,
      fullName: user.full_name,
      toolName: cleanTool,
    });

    try {
      await sendSubscriptionCancellationCodeEmail({ to: user.email, fullName: user.full_name, code });
    } catch (mailErr) {
      console.error('[CANCELLATION OTP EMAIL NOTICE]', mailErr.message);
    }

    return res.status(200).json({
      success: true,
      message: `A 6-digit verification code has been sent to ${user.email}.`,
      expiresInSeconds: 600,
    });
  } catch (err) {
    console.error('[REQUEST CANCELLATION OTP ERROR]', err);
    return res.status(500).json({ success: false, error: 'Failed to process cancellation request.' });
  }
});

router.post('/confirm-cancellation', confirmCancelLimiter, async (req, res) => {
  try {
    const isDesktopClient = req.headers['x-desktop-client'] === 'storedude-tauri-desktop' || Boolean(req.body?.isDesktopApp);
    if (!isDesktopClient) {
      return res.status(403).json({
        success: false,
        error: 'Cancellation verification is only permitted from the StoreDude Desktop Application.',
      });
    }

    const { email, code, toolName = 'storedude' } = req.body || {};
    if (typeof email !== 'string' || !email.trim() || typeof code !== 'string' || !code.trim()) {
      return res.status(400).json({ success: false, error: 'Email and 6-digit verification code are required.' });
    }

    const cleanTool = normalizeToolName(typeof toolName === 'string' ? toolName : 'storedude');
    if (!ALLOWED_TOOLS.has(cleanTool)) {
      return res.status(400).json({ success: false, error: 'Unsupported tool specified.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const sessionKey = `${cleanEmail}:${cleanTool}`;
    const session = cancellationSessions.get(sessionKey);
    if (!session) {
      return res.status(400).json({ success: false, error: 'No active cancellation request found. Please request a new verification code.' });
    }
    if (Date.now() > session.expiresAt) {
      cancellationSessions.delete(sessionKey);
      return res.status(400).json({ success: false, error: 'Verification code has expired. Please request a new code.' });
    }

    if (session.attempts >= MAX_CANCEL_ATTEMPTS) {
      cancellationSessions.delete(sessionKey);
      return res.status(429).json({ success: false, error: 'Too many failed verification attempts. Please request a new code.' });
    }

    if (!verifyOtpHash(code.trim(), session.codeHash)) {
      session.attempts += 1;
      if (session.attempts >= MAX_CANCEL_ATTEMPTS) {
        cancellationSessions.delete(sessionKey);
        return res.status(429).json({ success: false, error: 'Too many failed verification attempts. Please request a new code.' });
      }
      return res.status(400).json({ success: false, error: 'Incorrect verification code. Please check your email and try again.' });
    }

    // Cancel on Kelviq for this specific tool's subscription so recurring billing actually stops
    const [udbRows] = await pool.query(
      `SELECT id, kelviq_subscription_id FROM \`user_databases&businesses\` WHERE user_id = ? AND tool_name = ? LIMIT 1`,
      [session.userId, cleanTool]
    );

    const client = getKelviqClient();
    let kelviqSubId = udbRows[0]?.kelviq_subscription_id || null;
    if (client) {
      try {
        if (!kelviqSubId) {
          const expectedPlan = Object.hasOwn(TOOL_TO_PLAN, cleanTool) ? TOOL_TO_PLAN[cleanTool] : null;
          const listRes = await client.subscriptions.list({
            customerId: toKelviqCustomerId(session.userId),
            status: ['active', 'trialing'],
          });
          const matched = (listRes?.results || []).find((s) => expectedPlan && s?.plan?.identifier === expectedPlan);
          kelviqSubId = matched?.id || null;
        }
        if (kelviqSubId) {
          await client.subscriptions.cancel({
            subscriptionId: kelviqSubId,
            cancellationType: 'IMMEDIATE',
            cancellationFeedback: 'OTHER',
            cancellationComment: `Canceled from desktop app (${cleanTool})`,
          });
          await invalidateCustomerCache(session.userId);
        }
      } catch (kelviqErr) {
        console.error(`[DESKTOP CANCEL KELVIQ ERROR] user=${session.userId}, tool=${cleanTool}:`, kelviqErr.message);
      }
    }

    // Scope cancellation strictly to this specific tool
    await pool.query(
      `UPDATE \`user_databases&businesses\`
       SET status = 'inactive', scheduled_deletion_date = DATE_ADD(NOW(), INTERVAL 30 DAY), updated_at = NOW()
       WHERE user_id = ? AND tool_name = ? AND status != 'purged'`,
      [session.userId, cleanTool]
    );

    const [remainingActive] = await pool.query(
      `SELECT tool_name FROM \`user_databases&businesses\` WHERE user_id = ? AND status = 'active'`,
      [session.userId]
    );
    const remainingTools = remainingActive.map((r) => normalizeToolName(r.tool_name));

    if (remainingTools.length === 0) {
      await pool.query(
        `UPDATE subscriptions SET status = 'canceled', tools_accessible = '[]', canceled_at = NOW(), updated_at = NOW() WHERE user_id = ?`,
        [session.userId]
      );
    } else {
      await pool.query(
        `UPDATE subscriptions SET tools_accessible = ?, updated_at = NOW() WHERE user_id = ?`,
        [JSON.stringify(remainingTools), session.userId]
      );
    }

    try {
      await sendSubscriptionCancelledNoticeEmail({ to: session.email, fullName: session.fullName });
    } catch {}

    cancellationSessions.delete(sessionKey);
    return res.status(200).json({ success: true, message: `${cleanTool} cloud subscription has been canceled successfully.` });
  } catch (err) {
    console.error('[CONFIRM CANCELLATION ERROR]', err);
    return res.status(500).json({ success: false, error: 'Failed to complete cancellation.' });
  }
});

// Disabled: unauthenticated / cookie-CSRF direct cancellation endpoint replaced by OTP flow
router.post('/cancel-from-desktop', (_req, res) => {
  return res.status(410).json({
    success: false,
    error: 'Direct desktop cancellation has been retired. Use the email OTP cancellation flow instead.',
  });
});

export default router;
