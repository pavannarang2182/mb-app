const express = require('express');
const { body, param } = require('express-validator');
const crypto = require('crypto');
const validate = require('../middleware/validate');
const db = require('../config/database');

const router = express.Router();

/**
 * POST /api/api-keys
 * Generate a new API key for external integrations
 */
router.post('/',
  [
    body('name').trim().notEmpty().isLength({ max: 100 }),
    body('scopes').optional().isArray(),
    body('user_id').isUUID(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { name, scopes = ['read'], user_id } = req.body;

      // Generate a secure API key: tp_live_<32 random hex chars>
      const rawKey = `tp_live_${crypto.randomBytes(32).toString('hex')}`;
      const keyPrefix = rawKey.substring(0, 16);
      const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');

      const result = await db.query(
        `INSERT INTO api_keys (user_id, name, key_prefix, key_hash, scopes)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, name, key_prefix, scopes, is_active, rate_limit, created_at`,
        [user_id, name, keyPrefix, keyHash, JSON.stringify(scopes)]
      );

      // Return the full key ONCE — it's never shown again
      res.status(201).json({
        data: {
          ...result.rows[0],
          key: rawKey,  // Only returned at creation time
        },
        warning: 'Save this API key now. It will not be shown again.',
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/api-keys
 * List all API keys for a user (keys are masked)
 */
router.get('/', async (req, res, next) => {
  try {
    const { user_id } = req.query;
    const result = await db.query(
      `SELECT id, name, key_prefix, scopes, is_active, rate_limit,
              last_used_at, expires_at, created_at
       FROM api_keys
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [user_id]
    );

    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/api-keys/:id
 * Revoke an API key
 */
router.delete('/:id',
  [param('id').isUUID()],
  validate,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const result = await db.query(
        `UPDATE api_keys SET is_active = false WHERE id = $1 RETURNING id, name`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'API key not found' });
      }

      res.json({ message: 'API key revoked', data: result.rows[0] });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/api-keys/:id/usage
 * Get usage stats for an API key
 */
router.get('/:id/usage',
  [param('id').isUUID()],
  validate,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const result = await db.query(
        `SELECT
           COUNT(*) AS total_requests,
           COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '1 hour') AS last_hour,
           COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '24 hours') AS last_24h,
           COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '7 days') AS last_7d,
           AVG(response_time_ms)::INT AS avg_response_ms
         FROM api_request_log
         WHERE api_key_id = $1`,
        [id]
      );

      res.json({ data: result.rows[0] });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
