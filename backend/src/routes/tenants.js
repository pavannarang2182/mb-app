const express = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const controller = require('../controllers/tenantsController');

const router = express.Router();

// ============================================================================
// Tenants
// ============================================================================

/**
 * GET /api/tenants
 * List tenants with filters
 * Query: ?status=active&property_id=uuid&page=1&limit=20
 */
router.get('/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('status').optional().isIn([
      'prospect', 'applicant', 'approved', 'active', 'notice_given', 'moved_out', 'evicted',
    ]),
    query('property_id').optional().isUUID(),
  ],
  validate,
  controller.listTenants
);

/**
 * GET /api/tenants/:id
 * Get tenant details with lease and balance info
 */
router.get('/:id',
  [param('id').isUUID()],
  validate,
  controller.getTenant
);

/**
 * POST /api/tenants
 * Create a new tenant (onboarding)
 */
router.post('/',
  [
    body('first_name').trim().notEmpty().isLength({ max: 100 }),
    body('last_name').trim().notEmpty().isLength({ max: 100 }),
    body('email').isEmail().normalizeEmail(),
    body('phone').optional().isMobilePhone('en-CA'),
    body('date_of_birth').optional().isISO8601(),
    body('employer').optional().trim(),
    body('annual_income').optional().isDecimal(),
  ],
  validate,
  controller.createTenant
);

/**
 * PUT /api/tenants/:id
 * Update tenant info
 */
router.put('/:id',
  [
    param('id').isUUID(),
    body('first_name').optional().trim().notEmpty(),
    body('last_name').optional().trim().notEmpty(),
    body('email').optional().isEmail().normalizeEmail(),
    body('status').optional().isIn([
      'prospect', 'applicant', 'approved', 'active', 'notice_given', 'moved_out', 'evicted',
    ]),
  ],
  validate,
  controller.updateTenant
);

// ============================================================================
// Leases (nested under tenants)
// ============================================================================

/**
 * GET /api/tenants/:id/leases
 * Get all leases for a tenant
 */
router.get('/:id/leases',
  [param('id').isUUID()],
  validate,
  controller.getTenantLeases
);

/**
 * POST /api/tenants/:id/leases
 * Create a lease for a tenant
 */
router.post('/:id/leases',
  [
    param('id').isUUID(),
    body('unit_id').isUUID(),
    body('property_id').isUUID(),
    body('lease_type').isIn(['residential', 'commercial']),
    body('start_date').isISO8601(),
    body('end_date').optional().isISO8601(),
    body('monthly_rent').isDecimal({ decimal_digits: '0,2' }),
    body('rent_due_day').optional().isInt({ min: 1, max: 28 }),
    body('last_month_rent_deposit').optional().isDecimal(),
    body('tax_type').optional().isIn(['hst', 'exempt']),
  ],
  validate,
  controller.createLease
);

/**
 * GET /api/tenants/:tenantId/balance
 * Get tenant's outstanding balance
 */
router.get('/:id/balance',
  [param('id').isUUID()],
  validate,
  controller.getTenantBalance
);

module.exports = router;
