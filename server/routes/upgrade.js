import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from '../db/connection.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const tempUploadsDir = path.resolve(__dirname, '../temp_uploads');

if (!fs.existsSync(tempUploadsDir)) {
  fs.mkdirSync(tempUploadsDir, { recursive: true });
}

const router = express.Router();

router.post(['/prepare', '/upload'], async (req, res) => {
  try {
    const { databaseBase64, shopName, appVersion, metadata = {} } = req.body;
    const token = crypto.randomBytes(24).toString('hex');
    let filePath = null;

    if (databaseBase64) {
      const fileName = `upgrade_${token}.db`;
      filePath = path.join(tempUploadsDir, fileName);
      fs.writeFileSync(filePath, Buffer.from(databaseBase64, 'base64'));
    }

    const sessionMeta = {
      shopName: shopName || metadata.shopName || 'StoreDude Desktop Store',
      appVersion: appVersion || '1.0.0',
      ...metadata,
      stagedAt: new Date().toISOString(),
    };

    await pool.query(
      `INSERT INTO upgrade_staging_sessions (token, sqlite_file_path, status, metadata) VALUES (?, ?, 'pending', ?)`,
      [token, filePath, JSON.stringify(sessionMeta)]
    );

    const redirectUrl = `https://ffufsa.com/products?tool=storedude&upgrade_token=${token}`;
    return res.status(200).json({
      success: true,
      token,
      redirectUrl,
      shopName: sessionMeta.shopName,
      message: 'Upgrade staging session created successfully.',
    });
  } catch (err) {
    console.error('[UPGRADE PREPARE ERROR]', err);
    return res.status(500).json({ success: false, error: 'Failed to prepare upgrade session.' });
  }
});

router.get('/verify-token', async (req, res) => {
  try {
    const token = req.query.token;
    if (!token) return res.status(400).json({ success: false, error: 'Token is required.' });
    const [sessions] = await pool.query(
      `SELECT token, status, created_at FROM upgrade_staging_sessions WHERE token = ? LIMIT 1`,
      [token]
    );
    if (sessions.length === 0 || sessions[0].status !== 'pending') {
      return res.status(404).json({ success: false, valid: false, error: 'Invalid, consumed, or expired upgrade token.' });
    }
    return res.status(200).json({ success: true, valid: true, token: sessions[0].token, createdAt: sessions[0].created_at });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Failed to verify upgrade token.' });
  }
});

export default router;
