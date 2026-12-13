import pool from '../db/connection.js';

export async function optionalAuth(req, res, next) {
  try {
    const token = req.cookies?.session_token || req.headers.authorization?.replace(/^Bearer\s+/, '');

    if (!token) {
      req.user = null;
      req.session = null;
      return next();
    }

    const [sessions] = await pool.query(
      `SELECT s.*, u.id as user_id, u.email, u.full_name, u.role, u.avatar_url, u.is_verified, u.created_at as user_created_at
       FROM user_sessions s
       JOIN users u ON s.user_id = u.id
       WHERE s.session_id = ? AND s.expires_at > NOW()
       LIMIT 1`,
      [token]
    );

    if (sessions.length === 0) {
      req.user = null;
      req.session = null;
      return next();
    }

    const sessionData = sessions[0];
    req.user = {
      id: sessionData.user_id,
      email: sessionData.email,
      fullName: sessionData.full_name,
      role: sessionData.role,
      avatarUrl: sessionData.avatar_url,
      isVerified: Boolean(sessionData.is_verified),
      createdAt: sessionData.user_created_at,
    };
    req.session = {
      sessionId: sessionData.session_id,
      expiresAt: sessionData.expires_at,
    };

    const [subscriptions] = await pool.query(
      `SELECT * FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`,
      [sessionData.user_id]
    );

    req.subscription = subscriptions[0] || null;
    next();
  } catch (err) {
    console.error('[AUTH MIDDLEWARE ERROR]', err);
    req.user = null;
    req.session = null;
    next();
  }
}

export function requireAuth(req, res, next) {
  optionalAuth(req, res, () => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized. Please log in to continue.',
      });
    }
    next();
  });
}
