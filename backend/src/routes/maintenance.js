const express = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const controller = require('../controllers/maintenanceController');

const router = express.Router();

/**
 * GET /api/maintenance/work-orders
 * List work orders with filters
 */
router.get('/work-orders',
  [
    query('property_id').optional().isUUID(),
    query('status').optional().isIn(['open', 'assigned', 'in_progress', 'completed', 'cancelled']),
    query('priority').optional().isIn(['emergency', 'high', 'medium', 'low']),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ],
  validate,
  controller.listWorkOrders
);

/**
 * GET /api/maintenance/work-orders/:id
 * Get work order details with comments
 */
router.get('/work-orders/:id',
  [param('id').isUUID()],
  validate,
  controller.getWorkOrder
);

/**
 * POST /api/maintenance/work-orders
 * Create a new work order
 */
router.post('/work-orders',
  [
    body('property_id').isUUID(),
    body('unit_id').optional().isUUID(),
    body('tenant_id').optional().isUUID(),
    body('title').trim().notEmpty().isLength({ max: 255 }),
    body('description').trim().notEmpty(),
    body('category').optional().trim(),
    body('priority').optional().isIn(['emergency', 'high', 'medium', 'low']),
    body('photos').optional().isArray(),
  ],
  validate,
  controller.createWorkOrder
);

/**
 * PUT /api/maintenance/work-orders/:id
 * Update work order (assign vendor, change status, etc.)
 */
router.put('/work-orders/:id',
  [
    param('id').isUUID(),
    body('vendor_id').optional().isUUID(),
    body('status').optional().isIn(['open', 'assigned', 'in_progress', 'completed', 'cancelled']),
    body('priority').optional().isIn(['emergency', 'high', 'medium', 'low']),
    body('scheduled_date').optional().isISO8601(),
    body('actual_cost').optional().isDecimal(),
  ],
  validate,
  controller.updateWorkOrder
);

/**
 * POST /api/maintenance/work-orders/:id/comments
 * Add a comment to a work order
 */
router.post('/work-orders/:id/comments',
  [
    param('id').isUUID(),
    body('comment').trim().notEmpty(),
    body('is_internal').optional().isBoolean(),
    body('attachments').optional().isArray(),
  ],
  validate,
  controller.addComment
);

/**
 * GET /api/maintenance/vendors
 * List vendors
 */
router.get('/vendors', controller.listVendors);

/**
 * POST /api/maintenance/vendors
 * Create a vendor
 */
router.post('/vendors',
  [
    body('name').trim().notEmpty().isLength({ max: 255 }),
    body('email').optional().isEmail(),
    body('phone').optional().trim(),
    body('specialty').optional().trim(),
    body('hourly_rate').optional().isDecimal(),
  ],
  validate,
  controller.createVendor
);

module.exports = router;
