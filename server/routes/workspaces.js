import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  WorkspaceUserError,
  getUserDatabases,
  streamDatabaseJson,
} from '../services/workspaceService.js';

const router = express.Router();
router.use(requireAuth);

function handleWorkspaceError(res, err, context) {
  if (err instanceof WorkspaceUserError) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
  console.error(`[WORKSPACES API ERROR] ${context}:`, err);
  return res.status(500).json({
    success: false,
    error: 'Unable to complete workspace request right now. Please try again later.',
  });
}

router.get('/', async (req, res) => {
  try {
    const databases = await getUserDatabases(req.user.id, req.user.role);
    return res.status(200).json({ success: true, databases, count: databases.length });
  } catch (err) {
    return handleWorkspaceError(res, err, '/');
  }
});

router.get('/export-json', async (req, res) => {
  try {
    const databaseName = req.query.database;
    if (!databaseName || typeof databaseName !== 'string') {
      return res.status(400).json({ success: false, error: 'Database parameter is required.' });
    }
    const requestedTenantId = req.user.role === 'admin' ? req.query.tenantId : null;
    await streamDatabaseJson(req.user.id, databaseName, res, req.user.role, requestedTenantId);
  } catch (err) {
    if (!res.headersSent) return handleWorkspaceError(res, err, '/export-json');
  }
});

export default router;
