const db = require('../config/database');

const HST_RATE = parseFloat(process.env.HST_RATE || '0.13');

// GET /api/accounting/accounts
async function listAccounts(req, res, next) {
  try {
    const { type } = req.query;
    const conditions = ['is_active = true'];
    const params = [];

    if (type) {
      conditions.push('account_type = $1');
      params.push(type);
    }

    const result = await db.query(
      `SELECT * FROM chart_of_accounts
       WHERE ${conditions.join(' AND ')}
       ORDER BY account_code`,
      params
    );

    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
}

// GET /api/accounting/journal-entries
async function listJournalEntries(req, res, next) {
  try {
    const { page = 1, limit = 20, property_id, start_date, end_date, status } = req.query;
    const offset = (page - 1) * limit;
    const conditions = [];
    const params = [];
    let paramIdx = 1;

    if (property_id) {
      conditions.push(`je.property_id = $${paramIdx++}`);
      params.push(property_id);
    }
    if (start_date) {
      conditions.push(`je.date >= $${paramIdx++}`);
      params.push(start_date);
    }
    if (end_date) {
      conditions.push(`je.date <= $${paramIdx++}`);
      params.push(end_date);
    }
    if (status) {
      conditions.push(`je.status = $${paramIdx++}`);
      params.push(status);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    params.push(limit, offset);
    const result = await db.query(
      `SELECT je.*,
              json_agg(
                json_build_object(
                  'id', jl.id,
                  'account_code', coa.account_code,
                  'account_name', coa.name,
                  'debit_amount', jl.debit_amount,
                  'credit_amount', jl.credit_amount,
                  'description', jl.description
                ) ORDER BY jl.debit_amount DESC
              ) AS lines
       FROM journal_entries je
       LEFT JOIN journal_lines jl ON jl.journal_entry_id = je.id
       LEFT JOIN chart_of_accounts coa ON coa.id = jl.account_id
       ${where}
       GROUP BY je.id
       ORDER BY je.date DESC, je.entry_number DESC
       LIMIT $${paramIdx++} OFFSET $${paramIdx++}`,
      params
    );

    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
}

// POST /api/accounting/journal-entries
async function createJournalEntry(req, res, next) {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const { property_id, date, description, lines, tax_type } = req.body;

    // Validate balanced entry
    let totalDebits = 0;
    let totalCredits = 0;
    for (const line of lines) {
      totalDebits += parseFloat(line.debit_amount || 0);
      totalCredits += parseFloat(line.credit_amount || 0);
    }

    if (Math.abs(totalDebits - totalCredits) > 0.01) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: 'Journal entry must balance. ' +
          `Debits: ${totalDebits.toFixed(2)}, Credits: ${totalCredits.toFixed(2)}`,
      });
    }

    const tax_amount = tax_type === 'hst' ? totalDebits * HST_RATE : 0;

    const entryResult = await client.query(
      `INSERT INTO journal_entries (property_id, date, description, tax_type, tax_amount)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [property_id, date, description, tax_type || 'exempt', tax_amount]
    );

    const entry = entryResult.rows[0];

    // Insert lines
    for (const line of lines) {
      await client.query(
        `INSERT INTO journal_lines
          (journal_entry_id, account_id, description, debit_amount, credit_amount,
           property_id, unit_id, tenant_id, owner_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [entry.id, line.account_id, line.description || '',
         line.debit_amount || 0, line.credit_amount || 0,
         line.property_id || property_id, line.unit_id || null,
         line.tenant_id || null, line.owner_id || null]
      );
    }

    await client.query('COMMIT');
    res.status(201).json({ data: entry });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

// POST /api/accounting/journal-entries/:id/post
async function postJournalEntry(req, res, next) {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const { id } = req.params;

    // Verify balanced
    const balanceCheck = await client.query(
      `SELECT
         COALESCE(SUM(debit_amount), 0) AS total_debits,
         COALESCE(SUM(credit_amount), 0) AS total_credits
       FROM journal_lines WHERE journal_entry_id = $1`,
      [id]
    );

    const { total_debits, total_credits } = balanceCheck.rows[0];
    if (Math.abs(parseFloat(total_debits) - parseFloat(total_credits)) > 0.01) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Cannot post unbalanced entry' });
    }

    const result = await client.query(
      `UPDATE journal_entries
       SET status = 'posted', posted_at = NOW()
       WHERE id = $1 AND status = 'draft'
       RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Entry not found or already posted' });
    }

    await client.query('COMMIT');
    res.json({ data: result.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

// POST /api/accounting/journal-entries/:id/reverse
async function reverseJournalEntry(req, res, next) {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const { id } = req.params;

    const original = await client.query(
      `SELECT * FROM journal_entries WHERE id = $1 AND status = 'posted'`,
      [id]
    );

    if (original.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Entry not found or not posted' });
    }

    const entry = original.rows[0];

    // Create reversal entry
    const reversalResult = await client.query(
      `INSERT INTO journal_entries
        (property_id, date, description, status, reversal_of, posted_at)
       VALUES ($1, CURRENT_DATE, $2, 'posted', $3, NOW())
       RETURNING *`,
      [entry.property_id, `Reversal of: ${entry.description}`, id]
    );

    const reversal = reversalResult.rows[0];

    // Copy lines with swapped debits/credits
    await client.query(
      `INSERT INTO journal_lines
        (journal_entry_id, account_id, description, debit_amount, credit_amount,
         property_id, unit_id, tenant_id, owner_id)
       SELECT $1, account_id, 'Reversal: ' || COALESCE(description, ''),
              credit_amount, debit_amount,
              property_id, unit_id, tenant_id, owner_id
       FROM journal_lines WHERE journal_entry_id = $2`,
      [reversal.id, id]
    );

    // Mark original as reversed
    await client.query(
      `UPDATE journal_entries SET status = 'reversed', reversed_at = NOW()
       WHERE id = $1`,
      [id]
    );

    await client.query('COMMIT');
    res.json({ data: reversal });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

// POST /api/accounting/rent-charges/generate
async function generateRentCharges(req, res, next) {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const { period_start, period_end } = req.body;

    // Get all active leases
    const leases = await client.query(
      `SELECT l.*, lt.tenant_id, u.tax_applicable
       FROM leases l
       JOIN lease_tenants lt ON lt.lease_id = l.id AND lt.is_primary = true
       JOIN units u ON u.id = l.unit_id
       WHERE l.status = 'active'
         AND l.start_date <= $2
         AND (l.end_date IS NULL OR l.end_date >= $1)`,
      [period_start, period_end]
    );

    const charges = [];

    for (const lease of leases.rows) {
      // Check if charge already exists for this period
      const existing = await client.query(
        `SELECT id FROM rent_charges
         WHERE lease_id = $1 AND period_start = $2 AND period_end = $3`,
        [lease.id, period_start, period_end]
      );

      if (existing.rows.length > 0) continue;

      const amount = parseFloat(lease.monthly_rent);
      const tax_amount = lease.tax_type === 'hst'
        ? parseFloat((amount * HST_RATE).toFixed(2))
        : 0;
      const total_amount = amount + tax_amount;

      // Calculate due date
      const dueDate = new Date(period_start);
      dueDate.setDate(lease.rent_due_day);

      const chargeResult = await client.query(
        `INSERT INTO rent_charges
          (lease_id, tenant_id, property_id, unit_id,
           period_start, period_end, amount, tax_amount, total_amount, due_date)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING *`,
        [lease.id, lease.tenant_id, lease.property_id, lease.unit_id,
         period_start, period_end, amount, tax_amount, total_amount, dueDate.toISOString().split('T')[0]]
      );

      // Create journal entry: Debit AR, Credit Rent Revenue (+ HST if applicable)
      const revenueAccount = lease.lease_type === 'commercial' ? '4010' : '4000';

      const jeResult = await client.query(
        `INSERT INTO journal_entries
          (property_id, date, description, reference_type, reference_id, tax_type, tax_amount)
         VALUES ($1, $2, $3, 'rent_charge', $4, $5, $6)
         RETURNING id`,
        [lease.property_id, dueDate.toISOString().split('T')[0],
         `Rent charge: ${period_start} to ${period_end}`,
         chargeResult.rows[0].id, lease.tax_type, tax_amount]
      );

      // Debit: Accounts Receivable
      const arAccount = await client.query(
        `SELECT id FROM chart_of_accounts WHERE account_code = '1100'`
      );
      await client.query(
        `INSERT INTO journal_lines
          (journal_entry_id, account_id, debit_amount, credit_amount, tenant_id, property_id)
         VALUES ($1, $2, $3, 0, $4, $5)`,
        [jeResult.rows[0].id, arAccount.rows[0].id, total_amount,
         lease.tenant_id, lease.property_id]
      );

      // Credit: Rent Revenue
      const revAccount = await client.query(
        `SELECT id FROM chart_of_accounts WHERE account_code = $1`,
        [revenueAccount]
      );
      await client.query(
        `INSERT INTO journal_lines
          (journal_entry_id, account_id, debit_amount, credit_amount, tenant_id, property_id)
         VALUES ($1, $2, 0, $3, $4, $5)`,
        [jeResult.rows[0].id, revAccount.rows[0].id, amount,
         lease.tenant_id, lease.property_id]
      );

      // Credit: HST Collected (if applicable)
      if (tax_amount > 0) {
        const hstAccount = await client.query(
          `SELECT id FROM chart_of_accounts WHERE account_code = '2200'`
        );
        await client.query(
          `INSERT INTO journal_lines
            (journal_entry_id, account_id, debit_amount, credit_amount, property_id)
           VALUES ($1, $2, 0, $3, $4)`,
          [jeResult.rows[0].id, hstAccount.rows[0].id, tax_amount, lease.property_id]
        );
      }

      // Update charge with journal entry reference
      await client.query(
        `UPDATE rent_charges SET journal_entry_id = $1, is_posted = true WHERE id = $2`,
        [jeResult.rows[0].id, chargeResult.rows[0].id]
      );

      charges.push(chargeResult.rows[0]);
    }

    await client.query('COMMIT');
    res.status(201).json({
      data: charges,
      message: `Generated ${charges.length} rent charges`,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

// GET /api/accounting/rent-charges
async function listRentCharges(req, res, next) {
  try {
    const { page = 1, limit = 20, tenant_id, property_id, start_date, end_date } = req.query;
    const offset = (page - 1) * limit;
    const conditions = [];
    const params = [];
    let paramIdx = 1;

    if (tenant_id) {
      conditions.push(`rc.tenant_id = $${paramIdx++}`);
      params.push(tenant_id);
    }
    if (property_id) {
      conditions.push(`rc.property_id = $${paramIdx++}`);
      params.push(property_id);
    }
    if (start_date) {
      conditions.push(`rc.due_date >= $${paramIdx++}`);
      params.push(start_date);
    }
    if (end_date) {
      conditions.push(`rc.due_date <= $${paramIdx++}`);
      params.push(end_date);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    params.push(limit, offset);
    const result = await db.query(
      `SELECT rc.*,
              t.first_name || ' ' || t.last_name AS tenant_name,
              u.unit_number,
              p.name AS property_name,
              COALESCE(pa.total_paid, 0) AS amount_paid,
              rc.total_amount - COALESCE(pa.total_paid, 0) AS balance_due
       FROM rent_charges rc
       JOIN tenants t ON t.id = rc.tenant_id
       JOIN units u ON u.id = rc.unit_id
       JOIN properties p ON p.id = rc.property_id
       LEFT JOIN (
         SELECT rent_charge_id, SUM(amount) AS total_paid
         FROM payment_allocations GROUP BY rent_charge_id
       ) pa ON pa.rent_charge_id = rc.id
       ${where}
       ORDER BY rc.due_date DESC
       LIMIT $${paramIdx++} OFFSET $${paramIdx++}`,
      params
    );

    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
}

// POST /api/accounting/payments
async function recordPayment(req, res, next) {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const {
      tenant_id, property_id, lease_id, amount,
      payment_method, payment_date, reference_number, notes,
    } = req.body;

    // Record the payment
    const paymentResult = await client.query(
      `INSERT INTO payments
        (tenant_id, lease_id, property_id, amount, payment_method,
         payment_date, status, reference_number, notes)
       VALUES ($1,$2,$3,$4,$5,$6,'completed',$7,$8)
       RETURNING *`,
      [tenant_id, lease_id, property_id, amount,
       payment_method, payment_date, reference_number, notes]
    );

    const payment = paymentResult.rows[0];

    // Auto-allocate to oldest outstanding charges
    let remaining = parseFloat(amount);
    const outstandingCharges = await client.query(
      `SELECT rc.id, rc.total_amount,
              COALESCE(pa.total_paid, 0) AS paid,
              rc.total_amount - COALESCE(pa.total_paid, 0) AS balance
       FROM rent_charges rc
       LEFT JOIN (
         SELECT rent_charge_id, SUM(amount) AS total_paid
         FROM payment_allocations GROUP BY rent_charge_id
       ) pa ON pa.rent_charge_id = rc.id
       WHERE rc.tenant_id = $1
         AND rc.total_amount - COALESCE(pa.total_paid, 0) > 0
       ORDER BY rc.due_date ASC`,
      [tenant_id]
    );

    for (const charge of outstandingCharges.rows) {
      if (remaining <= 0) break;

      const balance = parseFloat(charge.balance);
      const allocation = Math.min(remaining, balance);

      await client.query(
        `INSERT INTO payment_allocations (payment_id, rent_charge_id, amount)
         VALUES ($1, $2, $3)`,
        [payment.id, charge.id, allocation]
      );

      remaining -= allocation;
    }

    // Create journal entry: Debit Cash, Credit AR
    const bankAccount = await client.query(
      `SELECT id FROM chart_of_accounts WHERE account_code = '1000'`
    );
    const arAccount = await client.query(
      `SELECT id FROM chart_of_accounts WHERE account_code = '1100'`
    );

    const jeResult = await client.query(
      `INSERT INTO journal_entries
        (property_id, date, description, status, reference_type, reference_id, posted_at)
       VALUES ($1, $2, $3, 'posted', 'payment', $4, NOW())
       RETURNING id`,
      [property_id, payment_date,
       `Payment received: ${payment_method} - ${reference_number || ''}`,
       payment.id]
    );

    // Debit: Bank
    await client.query(
      `INSERT INTO journal_lines
        (journal_entry_id, account_id, debit_amount, credit_amount, tenant_id, property_id)
       VALUES ($1, $2, $3, 0, $4, $5)`,
      [jeResult.rows[0].id, bankAccount.rows[0].id, amount, tenant_id, property_id]
    );

    // Credit: AR
    await client.query(
      `INSERT INTO journal_lines
        (journal_entry_id, account_id, debit_amount, credit_amount, tenant_id, property_id)
       VALUES ($1, $2, 0, $3, $4, $5)`,
      [jeResult.rows[0].id, arAccount.rows[0].id, amount, tenant_id, property_id]
    );

    // Update payment with journal entry reference
    await client.query(
      `UPDATE payments SET journal_entry_id = $1 WHERE id = $2`,
      [jeResult.rows[0].id, payment.id]
    );

    await client.query('COMMIT');
    res.status(201).json({ data: payment });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

// GET /api/accounting/payments
async function listPayments(req, res, next) {
  try {
    const { page = 1, limit = 20, tenant_id, property_id, status } = req.query;
    const offset = (page - 1) * limit;
    const conditions = [];
    const params = [];
    let paramIdx = 1;

    if (tenant_id) {
      conditions.push(`p.tenant_id = $${paramIdx++}`);
      params.push(tenant_id);
    }
    if (property_id) {
      conditions.push(`p.property_id = $${paramIdx++}`);
      params.push(property_id);
    }
    if (status) {
      conditions.push(`p.status = $${paramIdx++}`);
      params.push(status);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    params.push(limit, offset);
    const result = await db.query(
      `SELECT p.*,
              t.first_name || ' ' || t.last_name AS tenant_name,
              pr.name AS property_name
       FROM payments p
       JOIN tenants t ON t.id = p.tenant_id
       JOIN properties pr ON pr.id = p.property_id
       ${where}
       ORDER BY p.payment_date DESC
       LIMIT $${paramIdx++} OFFSET $${paramIdx++}`,
      params
    );

    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
}

// POST /api/accounting/disbursements/calculate
async function calculateDisbursement(req, res, next) {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const { owner_id, property_id, period_start, period_end, management_fee_pct } = req.body;

    // Calculate gross rent collected
    const rentResult = await client.query(
      `SELECT COALESCE(SUM(p.amount), 0) AS gross_rent
       FROM payments p
       WHERE p.property_id = $1
         AND p.status = 'completed'
         AND p.payment_date BETWEEN $2 AND $3`,
      [property_id, period_start, period_end]
    );

    // Calculate HST collected
    const hstResult = await client.query(
      `SELECT COALESCE(SUM(rc.tax_amount), 0) AS hst_collected
       FROM rent_charges rc
       WHERE rc.property_id = $1
         AND rc.period_start >= $2 AND rc.period_end <= $3
         AND rc.is_posted = true`,
      [property_id, period_start, period_end]
    );

    // Calculate maintenance costs
    const maintResult = await client.query(
      `SELECT COALESCE(SUM(wo.actual_cost + wo.tax_amount), 0) AS maintenance_costs
       FROM work_orders wo
       WHERE wo.property_id = $1
         AND wo.status = 'completed'
         AND wo.completed_at BETWEEN $2 AND $3`,
      [property_id, period_start, period_end]
    );

    const gross_rent = parseFloat(rentResult.rows[0].gross_rent);
    const hst_collected = parseFloat(hstResult.rows[0].hst_collected);
    const maintenance_costs = parseFloat(maintResult.rows[0].maintenance_costs);
    const management_fee = parseFloat((gross_rent * parseFloat(management_fee_pct)).toFixed(2));
    const net_amount = gross_rent - management_fee - maintenance_costs;

    const disbResult = await client.query(
      `INSERT INTO owner_disbursements
        (owner_id, property_id, period_start, period_end,
         gross_rent, management_fee, maintenance_costs, hst_collected, net_amount)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING *`,
      [owner_id, property_id, period_start, period_end,
       gross_rent, management_fee, maintenance_costs, hst_collected, net_amount]
    );

    await client.query('COMMIT');
    res.status(201).json({ data: disbResult.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

// GET /api/accounting/disbursements
async function listDisbursements(req, res, next) {
  try {
    const { owner_id, property_id, status } = req.query;
    const conditions = [];
    const params = [];
    let paramIdx = 1;

    if (owner_id) {
      conditions.push(`od.owner_id = $${paramIdx++}`);
      params.push(owner_id);
    }
    if (property_id) {
      conditions.push(`od.property_id = $${paramIdx++}`);
      params.push(property_id);
    }
    if (status) {
      conditions.push(`od.status = $${paramIdx++}`);
      params.push(status);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await db.query(
      `SELECT od.*,
              u.first_name || ' ' || u.last_name AS owner_name,
              p.name AS property_name
       FROM owner_disbursements od
       JOIN users u ON u.id = od.owner_id
       JOIN properties p ON p.id = od.property_id
       ${where}
       ORDER BY od.period_end DESC`,
      params
    );

    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
}

// GET /api/accounting/reports/trial-balance
async function trialBalance(req, res, next) {
  try {
    const { property_id, as_of_date } = req.query;
    const conditions = ["je.status = 'posted'"];
    const params = [];
    let paramIdx = 1;

    if (property_id) {
      conditions.push(`jl.property_id = $${paramIdx++}`);
      params.push(property_id);
    }
    if (as_of_date) {
      conditions.push(`je.date <= $${paramIdx++}`);
      params.push(as_of_date);
    }

    const where = conditions.join(' AND ');

    const result = await db.query(
      `SELECT coa.account_code, coa.name, coa.account_type, coa.normal_balance,
              COALESCE(SUM(jl.debit_amount), 0) AS total_debits,
              COALESCE(SUM(jl.credit_amount), 0) AS total_credits,
              COALESCE(SUM(jl.debit_amount), 0) - COALESCE(SUM(jl.credit_amount), 0) AS balance
       FROM chart_of_accounts coa
       LEFT JOIN journal_lines jl ON jl.account_id = coa.id
       LEFT JOIN journal_entries je ON je.id = jl.journal_entry_id AND ${where}
       WHERE coa.is_active = true
       GROUP BY coa.id, coa.account_code, coa.name, coa.account_type, coa.normal_balance
       HAVING COALESCE(SUM(jl.debit_amount), 0) != 0
           OR COALESCE(SUM(jl.credit_amount), 0) != 0
       ORDER BY coa.account_code`,
      params
    );

    const totals = result.rows.reduce(
      (acc, row) => ({
        total_debits: acc.total_debits + parseFloat(row.total_debits),
        total_credits: acc.total_credits + parseFloat(row.total_credits),
      }),
      { total_debits: 0, total_credits: 0 }
    );

    res.json({
      data: {
        accounts: result.rows,
        totals: {
          total_debits: totals.total_debits.toFixed(2),
          total_credits: totals.total_credits.toFixed(2),
          is_balanced: Math.abs(totals.total_debits - totals.total_credits) < 0.01,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/accounting/reports/income-statement
async function incomeStatement(req, res, next) {
  try {
    const { property_id, start_date, end_date } = req.query;
    const conditions = ["je.status = 'posted'", `je.date BETWEEN $1 AND $2`];
    const params = [start_date, end_date];
    let paramIdx = 3;

    if (property_id) {
      conditions.push(`jl.property_id = $${paramIdx++}`);
      params.push(property_id);
    }

    const where = conditions.join(' AND ');

    const result = await db.query(
      `SELECT coa.account_code, coa.name, coa.account_type,
              COALESCE(SUM(jl.credit_amount) - SUM(jl.debit_amount), 0) AS net_amount
       FROM chart_of_accounts coa
       JOIN journal_lines jl ON jl.account_id = coa.id
       JOIN journal_entries je ON je.id = jl.journal_entry_id
       WHERE coa.account_type IN ('revenue', 'expense')
         AND ${where}
       GROUP BY coa.id, coa.account_code, coa.name, coa.account_type
       ORDER BY coa.account_code`,
      params
    );

    const revenue = result.rows
      .filter(r => r.account_type === 'revenue')
      .map(r => ({ ...r, net_amount: parseFloat(r.net_amount) }));

    const expenses = result.rows
      .filter(r => r.account_type === 'expense')
      .map(r => ({ ...r, net_amount: Math.abs(parseFloat(r.net_amount)) }));

    const totalRevenue = revenue.reduce((sum, r) => sum + r.net_amount, 0);
    const totalExpenses = expenses.reduce((sum, r) => sum + r.net_amount, 0);

    res.json({
      data: {
        period: { start_date, end_date },
        revenue,
        expenses,
        total_revenue: totalRevenue.toFixed(2),
        total_expenses: totalExpenses.toFixed(2),
        net_income: (totalRevenue - totalExpenses).toFixed(2),
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listAccounts,
  listJournalEntries,
  createJournalEntry,
  postJournalEntry,
  reverseJournalEntry,
  generateRentCharges,
  listRentCharges,
  recordPayment,
  listPayments,
  calculateDisbursement,
  listDisbursements,
  trialBalance,
  incomeStatement,
};
