import { z } from 'zod';

export { z };

export function validateBody(schema, { includeSuccess = true } = {}) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body ?? {});
    if (!parsed.success) {
      const message = parsed.error.issues?.[0]?.message || 'Invalid request payload.';
      return res.status(400).json(includeSuccess ? { success: false, error: message } : { error: message });
    }
    req.body = parsed.data;
    return next();
  };
}
