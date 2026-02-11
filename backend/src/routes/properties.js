const express = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const controller = require('../controllers/propertiesController');

const router = express.Router();

// ============================================================================
// Properties
// ============================================================================

/**
 * GET /api/properties
 * List all properties with optional filters
 * Query: ?type=residential_multi_family&manager_id=uuid&page=1&limit=20
 */
router.get('/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('type').optional().isIn(['residential_multi_family', 'commercial', 'mixed_use']),
  ],
  validate,
  controller.listProperties
);

/**
 * GET /api/properties/:id
 * Get property details with units summary
 */
router.get('/:id',
  [param('id').isUUID()],
  validate,
  controller.getProperty
);

/**
 * POST /api/properties
 * Create a new property
 */
router.post('/',
  [
    body('name').trim().notEmpty().isLength({ max: 255 }),
    body('property_type').isIn(['residential_multi_family', 'commercial', 'mixed_use']),
    body('address_street').trim().notEmpty(),
    body('address_city').trim().notEmpty(),
    body('address_province').optional().isLength({ min: 2, max: 2 }),
    body('address_postal_code').matches(/^[A-Za-z]\d[A-Za-z]\s?\d[A-Za-z]\d$/),
    body('owner_id').optional().isUUID(),
    body('manager_id').optional().isUUID(),
    body('hst_number').optional().matches(/^\d{9}RT\d{4}$/),
  ],
  validate,
  controller.createProperty
);

/**
 * PUT /api/properties/:id
 * Update property details
 */
router.put('/:id',
  [
    param('id').isUUID(),
    body('name').optional().trim().notEmpty().isLength({ max: 255 }),
    body('property_type').optional().isIn(['residential_multi_family', 'commercial', 'mixed_use']),
  ],
  validate,
  controller.updateProperty
);

/**
 * DELETE /api/properties/:id
 * Soft-delete (deactivate) a property
 */
router.delete('/:id',
  [param('id').isUUID()],
  validate,
  controller.deleteProperty
);

// ============================================================================
// Units (nested under properties)
// ============================================================================

/**
 * GET /api/properties/:id/units
 * List all units for a property
 */
router.get('/:id/units',
  [
    param('id').isUUID(),
    query('status').optional().isIn(['vacant', 'occupied', 'maintenance', 'offline']),
  ],
  validate,
  controller.listUnits
);

/**
 * POST /api/properties/:id/units
 * Add a unit to a property
 */
router.post('/:id/units',
  [
    param('id').isUUID(),
    body('unit_number').trim().notEmpty(),
    body('bedrooms').optional().isDecimal(),
    body('bathrooms').optional().isDecimal(),
    body('square_footage').optional().isDecimal(),
    body('market_rent').isDecimal({ decimal_digits: '0,2' }),
    body('is_commercial').optional().isBoolean(),
  ],
  validate,
  controller.createUnit
);

/**
 * PUT /api/properties/:propertyId/units/:unitId
 * Update a unit
 */
router.put('/:propertyId/units/:unitId',
  [
    param('propertyId').isUUID(),
    param('unitId').isUUID(),
  ],
  validate,
  controller.updateUnit
);

module.exports = router;
