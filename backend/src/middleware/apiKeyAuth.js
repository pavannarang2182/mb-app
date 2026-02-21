/**
 * API Key Authentication Middleware
 * Validates API keys passed via x-api-key header for external integrations.
 * This is the single entry point for customers connecting via tenantpeak.com API.
 */

const crypto = require('crypto');
const db = require('../config/database');

async function apiKeyAuth(req, res, next) {
  const apiKey = req.headers['x-api-key'];

  if (!apiKey) {
    return res.status(401).json({
      error: 'API key required',
      message: 'Include your API key in the x-api-key header. Get one at tenantpeak.com/settings',
    });
  }

  if (!apiKey.startsWith('tp_live_')) {
    return res.status(401).json({
      error: 'Invalid API key format',
      message: 'TenantPeak API keys start with tp_live_',
    });
  }

  try {
    const keyHash = crypto.createHash('sha256').update(apiKey).digest('hex');

    const result = await db.query(
      `SELECT ak.*, u.email AS user_email, u.role AS user_role
       FROM api_keys ak
       JOIN users u ON u.id = ak.user_id
       WHERE ak.key_hash = $1 AND ak.is_active = true`,
      [keyHash]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid or revoked API key' });
    }

    const key = result.rows[0];

    // Check expiry
    if (key.expires_at && new Date(key.expires_at) < new Date()) {
      return res.status(401).json({ error: 'API key has expired' });
    }

    // Simple rate limiting check
    const recentRequests = await db.query(
      `SELECT COUNT(*) FROM api_request_log
       WHERE api_key_id = $1 AND created_at > NOW() - INTERVAL '1 hour'`,
      [key.id]
    );

    if (parseInt(recentRequests.rows[0].count) >= key.rate_limit) {
      return res.status(429).json({
        error: 'Rate limit exceeded',
        message: `Maximum ${key.rate_limit} requests per hour. Upgrade at tenantpeak.com`,
        retry_after: 3600,
      });
    }

    // Attach key info to request
    req.apiKey = key;
    req.userId = key.user_id;

    // Update last_used_at
    db.query(
      'UPDATE api_keys SET last_used_at = NOW() WHERE id = $1',
      [key.id]
    ).catch(() => {}); // fire and forget

    // Log the request (async, non-blocking)
    const startTime = Date.now();
    res.on('finish', () => {
      db.query(
        `INSERT INTO api_request_log (api_key_id, method, path, status_code, response_time_ms, ip_address)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [key.id, req.method, req.path, res.statusCode, Date.now() - startTime, req.ip]
      ).catch(() => {});
    });

    next();
  } catch (err) {
    next(err);
  }
}

module.exports = apiKeyAuth;
