const db = require('../config/database');

// GET /api/tenants
async function listTenants(req, res, next) {
  try {
    const { page = 1, limit = 20, status, property_id } = req.query;
    const offset = (page - 1) * limit;
    const conditions = [];
    const params = [];
    let paramIdx = 1;

    if (status) {
      conditions.push(`t.status = $${paramIdx++}`);
      params.push(status);
    }
    if (property_id) {
      conditions.push(`l.property_id = $${paramIdx++}`);
      params.push(property_id);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await db.query(
      `SELECT COUNT(DISTINCT t.id)
       FROM tenants t
       LEFT JOIN lease_tenants lt ON lt.tenant_id = t.id
       LEFT JOIN leases l ON l.id = lt.lease_id AND l.status = 'active'
       ${where}`,
      params
    );

    params.push(limit, offset);
    const result = await db.query(
      `SELECT t.*,
              l.id AS active_lease_id,
              l.monthly_rent,
              l.start_date AS lease_start,
              l.end_date AS lease_end,
              u.unit_number,
              p.name AS property_name
       FROM tenants t
       LEFT JOIN lease_tenants lt ON lt.tenant_id = t.id
       LEFT JOIN leases l ON l.id = lt.lease_id AND l.status = 'active'
       LEFT JOIN units u ON u.id = l.unit_id
       LEFT JOIN properties p ON p.id = l.property_id
       ${where}
       ORDER BY t.last_name, t.first_name
       LIMIT $${paramIdx++} OFFSET $${paramIdx++}`,
      params
    );

    res.json({
      data: result.rows,
      pagination: {
        total: parseInt(countResult.rows[0].count),
        page: parseInt(page),
        limit: parseInt(limit),
        total_pages: Math.ceil(countResult.rows[0].count / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/tenants/:id
async function getTenant(req, res, next) {
  try {
    const { id } = req.params;

    const tenantResult = await db.query(
      `SELECT t.*,
              json_agg(
                json_build_object(
                  'lease_id', l.id,
                  'status', l.status,
                  'unit_number', u.unit_number,
                  'property_name', p.name,
                  'monthly_rent', l.monthly_rent,
                  'start_date', l.start_date,
                  'end_date', l.end_date
                )
              ) FILTER (WHERE l.id IS NOT NULL) AS leases
       FROM tenants t
       LEFT JOIN lease_tenants lt ON lt.tenant_id = t.id
       LEFT JOIN leases l ON l.id = lt.lease_id
       LEFT JOIN units u ON u.id = l.unit_id
       LEFT JOIN properties p ON p.id = l.property_id
       WHERE t.id = $1
       GROUP BY t.id`,
      [id]
    );

    if (tenantResult.rows.length === 0) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    // Get outstanding balance
    const balanceResult = await db.query(
      `SELECT
         COALESCE(SUM(rc.total_amount), 0) AS total_charges,
         COALESCE(SUM(pa.allocated), 0) AS total_paid,
         COALESCE(SUM(rc.total_amount), 0) - COALESCE(SUM(pa.allocated), 0) AS balance
       FROM rent_charges rc
       LEFT JOIN (
         SELECT rent_charge_id, SUM(amount) AS allocated
         FROM payment_allocations
         GROUP BY rent_charge_id
       ) pa ON pa.rent_charge_id = rc.id
       WHERE rc.tenant_id = $1`,
      [id]
    );

    res.json({
      data: {
        ...tenantResult.rows[0],
        balance: balanceResult.rows[0],
      },
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/tenants
async function createTenant(req, res, next) {
  try {
    const {
      first_name, last_name, email, phone, date_of_birth,
      emergency_contact_name, emergency_contact_phone,
      employer, annual_income, status = 'prospect',
    } = req.body;

    const result = await db.query(
      `INSERT INTO tenants
        (first_name, last_name, email, phone, date_of_birth,
         emergency_contact_name, emergency_contact_phone,
         employer, annual_income, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [first_name, last_name, email, phone, date_of_birth,
       emergency_contact_name, emergency_contact_phone,
       employer, annual_income, status]
    );

    res.status(201).json({ data: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

// PUT /api/tenants/:id
async function updateTenant(req, res, next) {
  try {
    const { id } = req.params;
    const fields = req.body;
    const setClauses = [];
    const values = [];
    let paramIdx = 1;

    const allowedFields = [
      'first_name', 'last_name', 'email', 'phone', 'date_of_birth',
      'emergency_contact_name', 'emergency_contact_phone',
      'employer', 'annual_income', 'status', 'credit_score',
    ];

    for (const field of allowedFields) {
      if (fields[field] !== undefined) {
        setClauses.push(`${field} = $${paramIdx++}`);
        values.push(fields[field]);
      }
    }

    if (setClauses.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    values.push(id);
    const result = await db.query(
      `UPDATE tenants SET ${setClauses.join(', ')} WHERE id = $${paramIdx} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    res.json({ data: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

// GET /api/tenants/:id/leases
async function getTenantLeases(req, res, next) {
  try {
    const { id } = req.params;
    const result = await db.query(
      `SELECT l.*, u.unit_number, p.name AS property_name
       FROM leases l
       JOIN lease_tenants lt ON lt.lease_id = l.id
       JOIN units u ON u.id = l.unit_id
       JOIN properties p ON p.id = l.property_id
       WHERE lt.tenant_id = $1
       ORDER BY l.start_date DESC`,
      [id]
    );

    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
}

// POST /api/tenants/:id/leases
async function createLease(req, res, next) {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const tenant_id = req.params.id;
    const {
      unit_id, property_id, lease_type, start_date, end_date,
      monthly_rent, rent_due_day = 1, last_month_rent_deposit = 0,
      security_deposit = 0, is_month_to_month = false,
      auto_renew = false, tax_type = 'exempt',
    } = req.body;

    // Ontario HST: 13% on commercial leases
    const tax_rate = (lease_type === 'commercial' && tax_type === 'hst') ? 0.13 : 0;

    const leaseResult = await client.query(
      `INSERT INTO leases
        (unit_id, property_id, lease_type, status, start_date, end_date,
         monthly_rent, rent_due_day, last_month_rent_deposit, security_deposit,
         is_month_to_month, auto_renew, tax_type, tax_rate)
       VALUES ($1,$2,$3,'draft',$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       RETURNING *`,
      [unit_id, property_id, lease_type, start_date, end_date,
       monthly_rent, rent_due_day, last_month_rent_deposit, security_deposit,
       is_month_to_month, auto_renew, tax_type, tax_rate]
    );

    const lease = leaseResult.rows[0];

    // Link tenant to lease
    await client.query(
      `INSERT INTO lease_tenants (lease_id, tenant_id, is_primary)
       VALUES ($1, $2, true)`,
      [lease.id, tenant_id]
    );

    // Update unit status
    await client.query(
      `UPDATE units SET status = 'occupied' WHERE id = $1`,
      [unit_id]
    );

    // Update tenant status
    await client.query(
      `UPDATE tenants SET status = 'active' WHERE id = $1`,
      [tenant_id]
    );

    // Create move-in event
    await client.query(
      `INSERT INTO move_events (lease_id, event_type, scheduled_date)
       VALUES ($1, 'move_in', $2)`,
      [lease.id, start_date]
    );

    await client.query('COMMIT');
    res.status(201).json({ data: lease });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

// GET /api/tenants/:id/balance
async function getTenantBalance(req, res, next) {
  try {
    const { id } = req.params;

    const result = await db.query(
      `SELECT
         rc.id AS charge_id,
         rc.period_start,
         rc.period_end,
         rc.due_date,
         rc.total_amount AS charged,
         COALESCE(pa.allocated, 0) AS paid,
         rc.total_amount - COALESCE(pa.allocated, 0) AS outstanding,
         rc.description
       FROM rent_charges rc
       LEFT JOIN (
         SELECT rent_charge_id, SUM(amount) AS allocated
         FROM payment_allocations GROUP BY rent_charge_id
       ) pa ON pa.rent_charge_id = rc.id
       WHERE rc.tenant_id = $1
       ORDER BY rc.due_date DESC`,
      [id]
    );

    const total_outstanding = result.rows.reduce(
      (sum, row) => sum + parseFloat(row.outstanding), 0
    );

    res.json({
      data: {
        charges: result.rows,
        total_outstanding: total_outstanding.toFixed(2),
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listTenants,
  getTenant,
  createTenant,
  updateTenant,
  getTenantLeases,
  createLease,
  getTenantBalance,
};
