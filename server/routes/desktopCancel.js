import express from 'express';
import bcrypt from 'bcryptjs';
import pool from '../db/connection.js';
import { optionalAuth } from '../middleware/auth.js';
import {
  sendSubscriptionCancellationCodeEmail,
  sendSubscriptionCancelledNoticeEmail,
} from '../services/resendService.js';

const router = express.Router();
const cancellationSessions = new Map();

router.post('/request-cancellation-otp', async (req, res) => {
  try {
    const isDesktopClient = req.headers['x-desktop-client'] === 'storedude-tauri-desktop' || Boolean(req.body.isDesktopApp);
    if (!isDesktopClient) {
      return res.status(403).json({
        success: false,
        error: 'Cancellation verification is only permitted from the StoreDude Desktop Application.',
      });
    }

    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required to request a cancellation code.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const [users] = await pool.query(
      'SELECT id, email, full_name, role, password_hash FROM users WHERE email = ? LIMIT 1',
      [cleanEmail]
    );
    if (users.length === 0) return res.status(401).json({ success: false, error: 'User account not found.' });

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) return res.status(401).json({ success: false, error: 'Invalid password. Verification failed.' });

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    cancellationSessions.set(cleanEmail, {
      code,
      expiresAt: Date.now() + 10 * 60 * 1000,
      userId: user.id,
      email: user.email,
      fullName: user.full_name,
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

router.post('/confirm-cancellation', async (req, res) => {
  try {
    const isDesktopClient = req.headers['x-desktop-client'] === 'storedude-tauri-desktop' || Boolean(req.body.isDesktopApp);
    if (!isDesktopClient) {
      return res.status(403).json({
        success: false,
        error: 'Cancellation verification is only permitted from the StoreDude Desktop Application.',
      });
    }

    const { email, code } = req.body;
    if (!email || !code) {
      return res.status(400).json({ success: false, error: 'Email and 6-digit verification code are required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const session = cancellationSessions.get(cleanEmail);
    if (!session) {
      return res.status(400).json({ success: false, error: 'No active cancellation request found. Please request a new verification code.' });
    }
    if (Date.now() > session.expiresAt) {
      cancellationSessions.delete(cleanEmail);
      return res.status(400).json({ success: false, error: 'Verification code has expired. Please request a new code.' });
    }
    if (session.code !== String(code).trim()) {
      return res.status(400).json({ success: false, error: 'Incorrect verification code. Please check your email and try again.' });
    }

    await pool.query(`UPDATE subscriptions SET status = 'canceled', canceled_at = NOW() WHERE user_id = ?`, [session.userId]);
    await pool.query(
      `UPDATE \`user_databases&businesses\`
       SET status = 'inactive', scheduled_deletion_date = DATE_ADD(NOW(), INTERVAL 30 DAY)
       WHERE user_id = ? AND tool_name = 'storedude' AND status != 'purged'`,
      [session.userId]
    );

    try {
      await sendSubscriptionCancelledNoticeEmail({ to: session.email, fullName: session.fullName });
    } catch {}

    cancellationSessions.delete(cleanEmail);
    return res.status(200).json({ success: true, message: 'StoreDude Cloud Subscription has been canceled successfully.' });
  } catch (err) {
    console.error('[CONFIRM CANCELLATION ERROR]', err);
    return res.status(500).json({ success: false, error: 'Failed to complete cancellation.' });
  }
});

router.post('/cancel-from-desktop', optionalAuth, async (req, res) => {
  try {
    const isDesktopClient = req.headers['x-desktop-client'] === 'storedude-tauri-desktop' || Boolean(req.body.isDesktopApp);
    if (!isDesktopClient) {
      return res.status(403).json({
        success: false,
        error: 'Subscription cancellation is only permitted from the StoreDude Desktop Application.',
      });
    }

    let targetUser = req.user;
    if (!targetUser) {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(401).json({ success: false, error: 'Email and password required for desktop cancellation verification.' });
      }
      const [users] = await pool.query('SELECT id, email, full_name, role, password_hash FROM users WHERE email = ? LIMIT 1', [email.trim().toLowerCase()]);
      if (users.length === 0) return res.status(401).json({ success: false, error: 'User not found.' });
      const isMatch = await bcrypt.compare(password, users[0].password_hash);
      if (!isMatch) return res.status(401).json({ success: false, error: 'Invalid password.' });
      targetUser = users[0];
    }

    await pool.query(`UPDATE subscriptions SET status = 'canceled', canceled_at = NOW() WHERE user_id = ?`, [targetUser.id]);
    await pool.query(
      `UPDATE \`user_databases&businesses\` SET status = 'inactive' WHERE user_id = ? AND tool_name = 'storedude'`,
      [targetUser.id]
    );

    return res.status(200).json({ success: true, message: 'StoreDude Cloud Subscription has been canceled successfully.' });
  } catch (err) {
    console.error('[DESKTOP CANCEL ERROR]', err);
    return res.status(500).json({ success: false, error: 'Failed to process desktop cancellation.' });
  }
});

export default router;
