const express = require('express');
const { query } = require('express-validator');
const validate = require('../middleware/validate');
const controller = require('../controllers/dashboardController');

const router = express.Router();

/**
 * GET /api/dashboard/overview
 * Get key metrics: occupancy, delinquency, maintenance, revenue
 */
router.get('/overview',
  [query('property_id').optional().isUUID()],
  validate,
  controller.getOverview
);

/**
 * GET /api/dashboard/occupancy
 * Get detailed occupancy data by property
 */
router.get('/occupancy',
  [query('property_id').optional().isUUID()],
  validate,
  controller.getOccupancy
);

/**
 * GET /api/dashboard/delinquency
 * Get delinquency report with aging buckets
 */
router.get('/delinquency',
  [query('property_id').optional().isUUID()],
  validate,
  controller.getDelinquency
);

/**
 * GET /api/dashboard/revenue
 * Get revenue summary for charting
 * Query: ?months=12&property_id=uuid
 */
router.get('/revenue',
  [
    query('property_id').optional().isUUID(),
    query('months').optional().isInt({ min: 1, max: 24 }),
  ],
  validate,
  controller.getRevenueSummary
);

module.exports = router;
