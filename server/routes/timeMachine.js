import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  getUserDatabases,
  getDatabaseTimeline,
  requestRollbackOtp,
  verifyAndExecuteRollback,
  undoRollback,
  streamDatabaseJson,
} from '../services/timeMachineService.js';

const router = express.Router();
router.use(requireAuth);

router.get('/tools', async (req, res) => {
  try {
    const databases = await getUserDatabases(req.user.id, req.user.role);
    return res.status(200).json({ success: true, databases, count: databases.length });
  } catch (err) {
    console.error('[TIME MACHINE API ERROR] /tools:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/timeline', async (req, res) => {
  try {
    const databaseName = req.query.database;
    if (!databaseName) return res.status(400).json({ success: false, error: 'Database parameter is required.' });
    const timeline = await getDatabaseTimeline(req.user.id, databaseName, req.user.role);
    return res.status(200).json({ success: true, ...timeline });
  } catch (err) {
    const status = err.message.includes('administrative ownership') ? 403 : 400;
    return res.status(status).json({ success: false, error: err.message });
  }
});

router.post('/request-otp', async (req, res) => {
  try {
    const { databaseName, targetTimestamp, localFormatted, clientTimezoneOffset } = req.body;
    if (!databaseName || !targetTimestamp) {
      return res.status(400).json({ success: false, error: 'Both databaseName and targetTimestamp are required.' });
    }
    const result = await requestRollbackOtp({
      userId: req.user.id,
      databaseName,
      targetTimestamp,
      localFormatted,
      clientTimezoneOffset,
      userRole: req.user.role,
    });
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    const status = err.message.includes('administrative ownership') ? 403 : 400;
    return res.status(status).json({ success: false, error: err.message });
  }
});

router.post('/confirm-restore', async (req, res) => {
  try {
    const { databaseName, code, targetTimestamp, localFormatted } = req.body;
    if (!databaseName || !code) {
      return res.status(400).json({ success: false, error: 'Database name and 6-digit code are required.' });
    }
    const result = await verifyAndExecuteRollback({
      userId: req.user.id,
      databaseName,
      code,
      targetTimestamp,
      localFormatted,
      userRole: req.user.role,
    });
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    const status = err.message.includes('administrative ownership') ? 403 : 400;
    return res.status(status).json({ success: false, error: err.message });
  }
});

router.post('/undo', async (req, res) => {
  try {
    const { databaseName, safetySessionId } = req.body;
    if (!databaseName) return res.status(400).json({ success: false, error: 'Database name is required.' });
    const result = await undoRollback({
      userId: req.user.id,
      databaseName,
      safetySessionId,
      userRole: req.user.role,
    });
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

router.get('/export-json', async (req, res) => {
  try {
    const databaseName = req.query.database;
    if (!databaseName) return res.status(400).json({ success: false, error: 'Database parameter is required.' });
    await streamDatabaseJson(req.user.id, databaseName, res, req.user.role);
  } catch (err) {
    if (!res.headersSent) return res.status(400).json({ success: false, error: err.message });
  }
});

router.get('/download', async (req, res) => {
  try {
    const databaseName = req.query.database;
    if (!databaseName) return res.status(400).json({ success: false, error: 'Database parameter is required.' });
    await streamDatabaseJson(req.user.id, databaseName, res, req.user.role);
  } catch (err) {
    if (!res.headersSent) return res.status(400).json({ success: false, error: err.message });
  }
});

export default router;
