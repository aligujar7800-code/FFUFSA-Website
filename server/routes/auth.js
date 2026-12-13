import express from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import pool from '../db/connection.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import {
  sendVerificationEmail,
  sendWeeklyVerificationCodeEmail,
  sendPasswordResetEmail,
} from '../services/resendService.js';
import {
  hasFeature,
  syncCustomerSubscriptionsFromKelviq,
  TOOL_TO_ENTITLEMENT,
} from '../services/kelviqService.js';
import {
  normalizeToolName,
  getTenantDatabaseName,
  provisionToolDatabase,
} from '../services/toolProvisioner.js';

const router = express.Router();
const SESSION_EXPIRY_DAYS = 30;
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error('[SECURITY WARNING] JWT_SECRET is not configured in .env');
}

function setSessionCookie(res, sessionId) {
  res.cookie('session_token', sessionId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

function formatSubscriptionResponse(subscription) {
  if (!subscription) return null;
  let toolsList = [];
  try {
    toolsList = typeof subscription.tools_accessible === 'string'
      ? JSON.parse(subscription.tools_accessible)
      : (subscription.tools_accessible || []);
  } catch {
    toolsList = [];
  }

  let daysRemaining = null;
  let isExpiringSoon = false;
  let isExpired = false;

  if (subscription.end_date) {
    const end = new Date(subscription.end_date);
    daysRemaining = Math.ceil((end.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    if (daysRemaining <= 3 && daysRemaining >= 0 && subscription.status === 'active') {
      isExpiringSoon = true;
    }
    if (daysRemaining < 0 || subscription.status !== 'active') {
      isExpired = true;
    }
  }

  return {
    planName: subscription.plan_name,
    billingCycle: subscription.billing_cycle,
    status: isExpired ? 'expired' : subscription.status,
    price: subscription.price,
    toolsAccessible: toolsList,
    startDate: subscription.start_date,
    endDate: subscription.end_date,
    daysRemaining,
    isExpiringSoon,
    isExpired,
  };
}

// 1. Sign Up
router.post('/signup', async (req, res) => {
  try {
    const { email, password, fullName } = req.body;
    if (!email || !password || !fullName) {
      return res.status(400).json({ success: false, error: 'Full name, email, and password are required.' });
    }

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedName = fullName.trim();
    if (password.length < 6) {
      return res.status(400).json({ success: false, error: 'Password must be at least 6 characters.' });
    }

    const [existing] = await pool.query('SELECT id, is_verified FROM users WHERE email = ? LIMIT 1', [trimmedEmail]);
    if (existing.length > 0) {
      if (existing[0].is_verified === 0) {
        return res.status(409).json({
          success: false,
          error: 'An account with this email exists but has not been verified. Please check your inbox or request a new verification email.',
          code: 'EMAIL_NOT_VERIFIED',
          email: trimmedEmail,
        });
      }
      return res.status(409).json({
        success: false,
        error: 'An account with this email address already exists. Please log in.',
      });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const verificationToken = crypto.randomBytes(32).toString('hex');

    await pool.query(
      `INSERT INTO users (email, password_hash, full_name, is_verified, verification_token, verification_token_expires_at)
       VALUES (?, ?, ?, 0, ?, DATE_ADD(NOW(), INTERVAL 24 HOUR))`,
      [trimmedEmail, passwordHash, trimmedName, verificationToken]
    );

    const originUrl = req.headers.origin || process.env.APP_URL || 'https://ffufsa.com';
    try {
      await sendVerificationEmail({
        to: trimmedEmail,
        fullName: trimmedName,
        token: verificationToken,
        appUrl: originUrl,
      });
    } catch (mailErr) {
      console.error('[SIGNUP EMAIL NOTICE]', mailErr.message);
    }

    return res.status(201).json({
      success: true,
      requiresEmailVerification: true,
      email: trimmedEmail,
      message: 'Account created! Please check your email to verify your account.',
    });
  } catch (err) {
    console.error('[SIGNUP ERROR]', err);
    return res.status(500).json({ success: false, error: 'Failed to create account. Please try again later.' });
  }
});

// 1.1 Verify Email
router.get('/verify-email', async (req, res) => {
  try {
    const { token } = req.query;
    if (!token || typeof token !== 'string') {
      return res.status(400).json({ success: false, error: 'Verification token is required.' });
    }

    const [rows] = await pool.query(
      `SELECT id, email, full_name, is_verified, verification_token_expires_at
       FROM users WHERE verification_token = ? LIMIT 1`,
      [token.trim()]
    );

    if (rows.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or already used verification link. If you already verified your account, please log in.',
      });
    }

    const user = rows[0];
    if (user.verification_token_expires_at && new Date(user.verification_token_expires_at) < new Date()) {
      return res.status(400).json({
        success: false,
        error: 'This verification link has expired. Please request a new verification link.',
        code: 'TOKEN_EXPIRED',
        email: user.email,
      });
    }

    await pool.query(
      `UPDATE users
       SET is_verified = 1,
           last_verified_at = NOW(),
           verification_token = NULL,
           verification_token_expires_at = NULL
       WHERE id = ?`,
      [user.id]
    );

    return res.status(200).json({
      success: true,
      email: user.email,
      fullName: user.full_name,
      message: 'Email verified successfully! You can now log in.',
    });
  } catch (err) {
    console.error('[VERIFY EMAIL ERROR]', err);
    return res.status(500).json({ success: false, error: 'Failed to verify email. Please try again.' });
  }
});

// 1.2 Resend Verification
router.post('/resend-verification', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, error: 'Email is required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const [rows] = await pool.query(
      'SELECT id, email, full_name, is_verified FROM users WHERE email = ? LIMIT 1',
      [cleanEmail]
    );

    if (rows.length === 0) {
      return res.status(200).json({ success: true, message: 'If an account exists, a verification link has been sent.' });
    }

    const user = rows[0];
    if (user.is_verified === 1) {
      return res.status(400).json({ success: false, error: 'This email is already verified. Please sign in directly.' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    await pool.query(
      `UPDATE users SET verification_token = ?, verification_token_expires_at = DATE_ADD(NOW(), INTERVAL 24 HOUR) WHERE id = ?`,
      [token, user.id]
    );

    const originUrl = req.headers.origin || process.env.APP_URL || 'https://ffufsa.com';
    await sendVerificationEmail({
      to: user.email,
      fullName: user.full_name,
      token,
      appUrl: originUrl,
    });

    return res.status(200).json({ success: true, message: 'A new verification link has been sent to your email.' });
  } catch (err) {
    console.error('[RESEND VERIFICATION ERROR]', err);
    return res.status(500).json({ success: false, error: 'Failed to resend verification link.' });
  }
});

// 2. Log In (Email verification + 7-day weekly 2FA OTP)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required.' });
    }

    const trimmedEmail = email.trim().toLowerCase();
    const [users] = await pool.query(
      'SELECT id, email, password_hash, full_name, role, avatar_url, is_verified, last_verified_at, created_at FROM users WHERE email = ? LIMIT 1',
      [trimmedEmail]
    );

    if (users.length === 0) {
      return res.status(401).json({ success: false, error: 'Invalid email or password.' });
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, error: 'Invalid email or password.' });
    }

    if (user.is_verified === 0) {
      return res.status(403).json({
        success: false,
        error: 'Please verify your email address before logging in. Check your inbox for the activation link.',
        code: 'EMAIL_NOT_VERIFIED',
        email: user.email,
      });
    }

    const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
    const lastVerifiedTime = user.last_verified_at ? new Date(user.last_verified_at).getTime() : 0;
    const isWeeklyVerificationDue = (Date.now() - lastVerifiedTime) > SEVEN_DAYS_MS;

    if (isWeeklyVerificationDue) {
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      await pool.query(
        `UPDATE users SET weekly_verification_code = ?, weekly_code_expires_at = DATE_ADD(NOW(), INTERVAL 15 MINUTE) WHERE id = ?`,
        [code, user.id]
      );

      try {
        await sendWeeklyVerificationCodeEmail({ to: user.email, fullName: user.full_name, code });
      } catch (otpErr) {
        console.error('[WEEKLY OTP DISPATCH NOTICE]', otpErr.message);
      }

      const challengeToken = jwt.sign(
        { userId: user.id, purpose: 'weekly_verification' },
        JWT_SECRET,
        { expiresIn: '15m' }
      );
      const [uName, uDomain] = user.email.split('@');
      const maskedEmail = `${uName.slice(0, 1)}***@${uDomain}`;

      return res.status(200).json({
        success: false,
        requiresWeeklyVerification: true,
        challengeToken,
        maskedEmail,
        message: `Weekly security verification required. A 6-digit code has been sent to ${maskedEmail}.`,
      });
    }

    const sessionId = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + SESSION_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
    const ipAddress = req.ip || req.connection?.remoteAddress || null;
    const userAgent = req.headers['user-agent'] || null;

    await pool.query(
      `INSERT INTO user_sessions (session_id, user_id, ip_address, user_agent, expires_at) VALUES (?, ?, ?, ?, ?)`,
      [sessionId, user.id, ipAddress, userAgent, expiresAt]
    );

    setSessionCookie(res, sessionId);

    const [subscriptions] = await pool.query(
      `SELECT * FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`,
      [user.id]
    );

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        role: user.role,
        avatarUrl: user.avatar_url,
        isVerified: Boolean(user.is_verified),
        createdAt: user.created_at,
        subscription: formatSubscriptionResponse(subscriptions[0] || null),
      },
      sessionToken: sessionId,
    });
  } catch (err) {
    console.error('[LOGIN ERROR]', err);
    return res.status(500).json({ success: false, error: 'Failed to log in. Please try again later.' });
  }
});

// 2.1 Verify Weekly Code
router.post('/verify-weekly-code', async (req, res) => {
  try {
    const { challengeToken, code } = req.body;
    if (!challengeToken || !code) {
      return res.status(400).json({ success: false, error: 'Challenge session and 6-digit code are required.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(challengeToken, JWT_SECRET);
    } catch {
      return res.status(401).json({ success: false, error: 'Verification session expired. Please enter your password to sign in again.' });
    }

    if (decoded.purpose !== 'weekly_verification') {
      return res.status(400).json({ success: false, error: 'Invalid challenge session.' });
    }

    const [users] = await pool.query(
      `SELECT id, email, full_name, role, avatar_url, is_verified, weekly_verification_code, weekly_code_expires_at, created_at
       FROM users WHERE id = ? LIMIT 1`,
      [decoded.userId]
    );
    if (users.length === 0) {
      return res.status(404).json({ success: false, error: 'User account not found.' });
    }

    const user = users[0];
    if (!user.weekly_verification_code || String(user.weekly_verification_code).trim() !== String(code).trim()) {
      return res.status(400).json({ success: false, error: 'Invalid 6-digit code. Please check your email and try again.' });
    }
    if (user.weekly_code_expires_at && new Date(user.weekly_code_expires_at) < new Date()) {
      return res.status(400).json({ success: false, error: 'Verification code has expired. Please click Resend Code.' });
    }

    await pool.query(
      `UPDATE users SET is_verified = 1, last_verified_at = NOW(), weekly_verification_code = NULL, weekly_code_expires_at = NULL WHERE id = ?`,
      [user.id]
    );

    const sessionId = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + SESSION_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
    const ipAddress = req.ip || req.connection?.remoteAddress || null;
    const userAgent = req.headers['user-agent'] || null;

    await pool.query(
      `INSERT INTO user_sessions (session_id, user_id, ip_address, user_agent, expires_at) VALUES (?, ?, ?, ?, ?)`,
      [sessionId, user.id, ipAddress, userAgent, expiresAt]
    );

    setSessionCookie(res, sessionId);

    const [subscriptions] = await pool.query(
      `SELECT * FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`,
      [user.id]
    );

    return res.status(200).json({
      success: true,
      message: 'Security verification confirmed! Logged in successfully.',
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        role: user.role,
        avatarUrl: user.avatar_url,
        isVerified: true,
        createdAt: user.created_at,
        subscription: formatSubscriptionResponse(subscriptions[0] || null),
      },
      sessionToken: sessionId,
    });
  } catch (err) {
    console.error('[VERIFY WEEKLY CODE ERROR]', err);
    return res.status(500).json({ success: false, error: 'Failed to complete verification.' });
  }
});

// 2.2 Resend Weekly Code
router.post('/resend-weekly-code', async (req, res) => {
  try {
    const { challengeToken } = req.body;
    if (!challengeToken) {
      return res.status(400).json({ success: false, error: 'Challenge token is required.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(challengeToken, JWT_SECRET);
    } catch {
      return res.status(401).json({ success: false, error: 'Verification session expired. Please log in again.' });
    }

    const [users] = await pool.query('SELECT id, email, full_name FROM users WHERE id = ? LIMIT 1', [decoded.userId]);
    if (users.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found.' });
    }

    const user = users[0];
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    await pool.query(
      `UPDATE users SET weekly_verification_code = ?, weekly_code_expires_at = DATE_ADD(NOW(), INTERVAL 15 MINUTE) WHERE id = ?`,
      [code, user.id]
    );
    await sendWeeklyVerificationCodeEmail({ to: user.email, fullName: user.full_name, code });

    return res.status(200).json({ success: true, message: 'A fresh 6-digit code has been sent to your email.' });
  } catch (err) {
    console.error('[RESEND WEEKLY CODE ERROR]', err);
    return res.status(500).json({ success: false, error: 'Failed to resend code.' });
  }
});

// 2.3 Forgot Password
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !email.includes('@')) {
      return res.status(400).json({ success: false, error: 'Please provide a valid email address.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const [users] = await pool.query(`SELECT id, email, full_name FROM users WHERE email = ? LIMIT 1`, [normalizedEmail]);
    if (users.length === 0) {
      return res.status(200).json({ success: true, message: 'If an account exists with that email, a password reset link has been dispatched.' });
    }

    const user = users[0];
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await pool.query(
      `UPDATE users SET reset_password_token = ?, reset_password_expires_at = ? WHERE id = ?`,
      [resetToken, resetExpiresAt, user.id]
    );

    try {
      await sendPasswordResetEmail({ to: user.email, fullName: user.full_name, resetToken });
    } catch (mailErr) {
      console.error('[FORGOT PASSWORD EMAIL NOTICE]', mailErr.message);
    }

    return res.status(200).json({ success: true, message: 'If an account exists with that email, a password reset link has been dispatched.' });
  } catch (err) {
    console.error('[FORGOT PASSWORD ERROR]', err);
    return res.status(500).json({ success: false, error: 'Failed to process password reset request.' });
  }
});

// 2.4 Verify Reset Token
router.get('/verify-reset-token', async (req, res) => {
  try {
    const { token } = req.query;
    if (!token) {
      return res.status(400).json({ success: false, valid: false, error: 'Reset token is required.' });
    }

    const [users] = await pool.query(
      `SELECT id, email, reset_password_expires_at FROM users WHERE reset_password_token = ? LIMIT 1`,
      [token]
    );
    if (users.length === 0) {
      return res.status(400).json({ success: false, valid: false, error: 'Invalid or expired password reset link.' });
    }
    if (new Date(users[0].reset_password_expires_at) < new Date()) {
      return res.status(400).json({ success: false, valid: false, error: 'Password reset link has expired. Please request a new one.' });
    }

    return res.status(200).json({ success: true, valid: true, email: users[0].email });
  } catch (err) {
    console.error('[VERIFY RESET TOKEN ERROR]', err);
    return res.status(500).json({ success: false, valid: false, error: 'Failed to verify reset token.' });
  }
});

// 2.5 Reset Password
router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return res.status(400).json({ success: false, error: 'Reset token and new password are required.' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ success: false, error: 'Password must be at least 8 characters long.' });
    }

    const [users] = await pool.query(
      `SELECT id, reset_password_expires_at FROM users WHERE reset_password_token = ? LIMIT 1`,
      [token]
    );
    if (users.length === 0) {
      return res.status(400).json({ success: false, error: 'Invalid or expired password reset link.' });
    }
    if (new Date(users[0].reset_password_expires_at) < new Date()) {
      return res.status(400).json({ success: false, error: 'Password reset link has expired. Please request a new one.' });
    }

    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(newPassword, salt);
    await pool.query(
      `UPDATE users SET password_hash = ?, reset_password_token = NULL, reset_password_expires_at = NULL, last_verified_at = NOW() WHERE id = ?`,
      [passwordHash, users[0].id]
    );
    await pool.query('DELETE FROM user_sessions WHERE user_id = ?', [users[0].id]);

    return res.status(200).json({ success: true, message: 'Password successfully updated. You can now log in with your new password.' });
  } catch (err) {
    console.error('[RESET PASSWORD ERROR]', err);
    return res.status(500).json({ success: false, error: 'Failed to reset password.' });
  }
});

// 3. Log Out
router.post('/logout', optionalAuth, async (req, res) => {
  try {
    const token = req.cookies?.session_token || req.headers.authorization?.replace(/^Bearer\s+/, '');
    if (token) {
      await pool.query('DELETE FROM user_sessions WHERE session_id = ?', [token]);
    }
    res.clearCookie('session_token', { path: '/' });
    return res.status(200).json({ success: true, message: 'Logged out successfully.' });
  } catch {
    res.clearCookie('session_token', { path: '/' });
    return res.status(200).json({ success: true });
  }
});

// 4. Current Authenticated User
router.get('/me', requireAuth, async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      user: {
        ...req.user,
        subscription: formatSubscriptionResponse(req.subscription || null),
      },
    });
  } catch (err) {
    console.error('[AUTH ME ERROR]', err);
    return res.status(500).json({ success: false, error: 'Failed to retrieve user profile.' });
  }
});

// 5. Central Service Login (SSO Authentication for StoreDude, NextChef, Pharma, WeaveMaster)
router.post('/service-login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const rawTool = req.body.toolName || req.body.tool || 'storedude';
    const cleanTool = normalizeToolName(rawTool);

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const [userRows] = await pool.query(
      `SELECT id, email, password_hash, full_name, role, is_verified FROM users WHERE email = ? LIMIT 1`,
      [cleanEmail]
    );
    if (userRows.length === 0) {
      return res.status(401).json({ success: false, error: 'Invalid email or password.' });
    }

    const user = userRows[0];
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({ success: false, error: 'Invalid email or password.' });
    }

    if (user.is_verified === 0) {
      return res.status(403).json({
        success: false,
        error: 'Please verify your email address on FFUFSA before accessing your workspace.',
        code: 'EMAIL_NOT_VERIFIED',
      });
    }

    const setupUrl = `https://ffufsa.com/products?tool=${encodeURIComponent(cleanTool)}`;

    // Check Kelviq entitlement (fail-closed) AND sync if active
    const entFeature = TOOL_TO_ENTITLEMENT[cleanTool];
    let hasKelviqAccess = false;
    if (entFeature) {
      hasKelviqAccess = await hasFeature(user.id, entFeature);
      if (hasKelviqAccess) {
        await syncCustomerSubscriptionsFromKelviq(user.id).catch(() => null);
      }
    }

    // Look up tool workspace row in ffufsa.user_databases&businesses
    const dbPrefix = cleanTool === 'weaving' ? 'weavemaster_' : `${cleanTool}_`;
    const [udbRows] = await pool.query(
      `SELECT id, user_id, tool_name, database_name, business_name, status, end_date
       FROM \`user_databases&businesses\`
       WHERE user_id = ? AND (tool_name = ? OR database_name LIKE ?)
       ORDER BY id DESC LIMIT 1`,
      [user.id, cleanTool, `${dbPrefix}%`]
    );

    const [subscriptions] = await pool.query(
      `SELECT * FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`,
      [user.id]
    );
    const activeSub = subscriptions[0] || null;

    let subExpired = false;
    let subDaysRemaining = null;
    let subExpiringSoon = false;
    if (activeSub?.end_date) {
      subDaysRemaining = Math.ceil((new Date(activeSub.end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
      if (subDaysRemaining <= 3 && subDaysRemaining >= 0 && activeSub.status === 'active') subExpiringSoon = true;
      if (subDaysRemaining < 0 || activeSub.status !== 'active') subExpired = true;
    }

    // Evaluate per-tool workspace state
    let databaseName = getTenantDatabaseName(user.id, cleanTool);
    let businessName = user.full_name
      ? (cleanTool === 'weaving'
        ? `${user.full_name}'s Textile Mills`
        : cleanTool === 'nextchef'
        ? `${user.full_name}'s Restaurant`
        : cleanTool === 'pharma'
        ? `${user.full_name}'s Pharmacy`
        : `${user.full_name}'s Store`)
      : 'My Business';

    if (udbRows.length > 0) {
      const udb = udbRows[0];
      if (!hasKelviqAccess) {
        if (udb.status === 'suspended' || udb.status === 'inactive' || udb.status === 'purged') {
          return res.status(403).json({
            success: false,
            error: `Your workspace for ${cleanTool.toUpperCase()} is currently suspended or inactive. Please renew on ffufsa.com.`,
            code: 'WORKSPACE_SUSPENDED',
            setupUrl,
            isExpired: true,
          });
        }
        if (udb.end_date && new Date(udb.end_date).getTime() < Date.now()) {
          return res.status(403).json({
            success: false,
            error: `Your subscription for ${cleanTool.toUpperCase()} has expired. Please renew on ffufsa.com.`,
            code: 'SUBSCRIPTION_EXPIRED',
            setupUrl,
            isExpired: true,
          });
        }
      }
      databaseName = udb.database_name;
      businessName = udb.business_name || businessName;
      if (udb.end_date) {
        subDaysRemaining = Math.ceil((new Date(udb.end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
        subExpiringSoon = subDaysRemaining <= 3 && subDaysRemaining >= 0;
        subExpired = false;
      }
    } else if (hasKelviqAccess) {
      await provisionToolDatabase({ userId: user.id, toolName: cleanTool, businessName }).catch(() => null);
      await pool.query(
        `INSERT IGNORE INTO \`user_databases&businesses\` (user_id, tool_name, database_name, business_name, status)
         VALUES (?, ?, ?, ?, 'active')`,
        [user.id, cleanTool, databaseName, businessName]
      ).catch(() => null);
    } else {
      // No tool row and no Kelviq entitlement for this tool
      return res.status(403).json({
        success: false,
        error: `You do not have an active ${cleanTool.toUpperCase()} subscription. Please activate it on ffufsa.com/products.`,
        code: 'SUBSCRIPTION_EXPIRED',
        setupUrl,
        isExpired: true,
      });
    }

    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        fullName: user.full_name,
        role: user.role,
        toolName: cleanTool,
        databaseName,
      },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    return res.status(200).json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        role: user.role,
      },
      databaseName,
      businessName,
      hasCloudAccess: true,
      subscription: {
        planName: activeSub?.plan_name || 'Pro',
        status: subExpired && !hasKelviqAccess ? 'expired' : 'active',
        hasCloudAccess: true,
        startDate: activeSub?.start_date || null,
        endDate: udbRows[0]?.end_date || activeSub?.end_date || null,
        daysRemaining: subDaysRemaining,
        isExpiringSoon: subExpiringSoon,
        isExpired: false,
      },
    });
  } catch (err) {
    console.error('[SERVICE LOGIN ERROR]', err);
    return res.status(500).json({ success: false, error: 'Central authentication service error.' });
  }
});

// 6. Central Verify Token
router.get('/verify-token', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, error: 'Bearer token required.' });
    }
    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, JWT_SECRET);
    return res.status(200).json({ success: true, valid: true, payload: decoded });
  } catch {
    return res.status(401).json({ success: false, valid: false, error: 'Invalid or expired token.' });
  }
});

export default router;
