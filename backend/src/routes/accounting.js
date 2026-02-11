const express = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const controller = require('../controllers/accountingController');

const router = express.Router();

// ============================================================================
// Chart of Accounts
// ============================================================================

/**
 * GET /api/accounting/accounts
 * List chart of accounts
 */
router.get('/accounts',
  [query('type').optional().isIn(['asset', 'liability', 'equity', 'revenue', 'expense'])],
  validate,
  controller.listAccounts
);

// ============================================================================
// Journal Entries
// ============================================================================

/**
 * GET /api/accounting/journal-entries
 * List journal entries with filters
 * Query: ?property_id=uuid&start_date=2024-01-01&end_date=2024-12-31&status=posted
 */
router.get('/journal-entries',
  [
    query('property_id').optional().isUUID(),
    query('start_date').optional().isISO8601(),
    query('end_date').optional().isISO8601(),
    query('status').optional().isIn(['draft', 'posted', 'reversed']),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ],
  validate,
  controller.listJournalEntries
);

/**
 * POST /api/accounting/journal-entries
 * Create a manual journal entry (double-entry)
 * Body must include balanced debit/credit lines
 */
router.post('/journal-entries',
  [
    body('property_id').optional().isUUID(),
    body('date').isISO8601(),
    body('description').trim().notEmpty(),
    body('lines').isArray({ min: 2 }),
    body('lines.*.account_id').isUUID(),
    body('lines.*.debit_amount').optional().isDecimal({ decimal_digits: '0,2' }),
    body('lines.*.credit_amount').optional().isDecimal({ decimal_digits: '0,2' }),
  ],
  validate,
  controller.createJournalEntry
);

/**
 * POST /api/accounting/journal-entries/:id/post
 * Post (finalize) a draft journal entry
 */
router.post('/journal-entries/:id/post',
  [param('id').isUUID()],
  validate,
  controller.postJournalEntry
);

/**
 * POST /api/accounting/journal-entries/:id/reverse
 * Reverse a posted journal entry
 */
router.post('/journal-entries/:id/reverse',
  [param('id').isUUID()],
  validate,
  controller.reverseJournalEntry
);

// ============================================================================
// Rent & Payments
// ============================================================================

/**
 * POST /api/accounting/rent-charges/generate
 * Generate rent charges for a period (batch operation)
 * Body: { period_start, period_end }
 */
router.post('/rent-charges/generate',
  [
    body('period_start').isISO8601(),
    body('period_end').isISO8601(),
  ],
  validate,
  controller.generateRentCharges
);

/**
 * GET /api/accounting/rent-charges
 * List rent charges with filters
 */
router.get('/rent-charges',
  [
    query('tenant_id').optional().isUUID(),
    query('property_id').optional().isUUID(),
    query('start_date').optional().isISO8601(),
    query('end_date').optional().isISO8601(),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ],
  validate,
  controller.listRentCharges
);

/**
 * POST /api/accounting/payments
 * Record a payment from a tenant
 */
router.post('/payments',
  [
    body('tenant_id').isUUID(),
    body('property_id').isUUID(),
    body('lease_id').optional().isUUID(),
    body('amount').isDecimal({ decimal_digits: '0,2' }),
    body('payment_method').isIn(['eft', 'cheque', 'credit_card', 'e_transfer', 'cash', 'pad']),
    body('payment_date').isISO8601(),
    body('reference_number').optional().trim(),
  ],
  validate,
  controller.recordPayment
);

/**
 * GET /api/accounting/payments
 * List payments
 */
router.get('/payments',
  [
    query('tenant_id').optional().isUUID(),
    query('property_id').optional().isUUID(),
    query('status').optional().isIn(['pending', 'completed', 'failed', 'refunded', 'nsf']),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ],
  validate,
  controller.listPayments
);

// ============================================================================
// Owner Disbursements
// ============================================================================

/**
 * POST /api/accounting/disbursements/calculate
 * Calculate owner disbursement for a period
 */
router.post('/disbursements/calculate',
  [
    body('owner_id').isUUID(),
    body('property_id').isUUID(),
    body('period_start').isISO8601(),
    body('period_end').isISO8601(),
    body('management_fee_pct').isDecimal(),
  ],
  validate,
  controller.calculateDisbursement
);

/**
 * GET /api/accounting/disbursements
 * List disbursements
 */
router.get('/disbursements',
  [
    query('owner_id').optional().isUUID(),
    query('property_id').optional().isUUID(),
    query('status').optional().isIn(['pending', 'approved', 'processed', 'failed']),
  ],
  validate,
  controller.listDisbursements
);

// ============================================================================
// Reports
// ============================================================================

/**
 * GET /api/accounting/reports/trial-balance
 * Generate trial balance report
 */
router.get('/reports/trial-balance',
  [
    query('property_id').optional().isUUID(),
    query('as_of_date').optional().isISO8601(),
  ],
  validate,
  controller.trialBalance
);

/**
 * GET /api/accounting/reports/income-statement
 * Generate income statement (P&L)
 */
router.get('/reports/income-statement',
  [
    query('property_id').optional().isUUID(),
    query('start_date').isISO8601(),
    query('end_date').isISO8601(),
  ],
  validate,
  controller.incomeStatement
);

module.exports = router;
