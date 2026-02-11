const db = require('../config/database');

// GET /api/maintenance/work-orders
async function listWorkOrders(req, res, next) {
  try {
    const { page = 1, limit = 20, property_id, status, priority } = req.query;
    const offset = (page - 1) * limit;
    const conditions = [];
    const params = [];
    let paramIdx = 1;

    if (property_id) {
      conditions.push(`wo.property_id = $${paramIdx++}`);
      params.push(property_id);
    }
    if (status) {
      conditions.push(`wo.status = $${paramIdx++}`);
      params.push(status);
    }
    if (priority) {
      conditions.push(`wo.priority = $${paramIdx++}`);
      params.push(priority);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    params.push(limit, offset);
    const result = await db.query(
      `SELECT wo.*,
              p.name AS property_name,
              u.unit_number,
              t.first_name || ' ' || t.last_name AS tenant_name,
              v.name AS vendor_name
       FROM work_orders wo
       JOIN properties p ON p.id = wo.property_id
       LEFT JOIN units u ON u.id = wo.unit_id
       LEFT JOIN tenants t ON t.id = wo.tenant_id
       LEFT JOIN vendors v ON v.id = wo.vendor_id
       ${where}
       ORDER BY
         CASE wo.priority
           WHEN 'emergency' THEN 1
           WHEN 'high' THEN 2
           WHEN 'medium' THEN 3
           WHEN 'low' THEN 4
         END,
         wo.requested_date DESC
       LIMIT $${paramIdx++} OFFSET $${paramIdx++}`,
      params
    );

    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
}

// GET /api/maintenance/work-orders/:id
async function getWorkOrder(req, res, next) {
  try {
    const { id } = req.params;
    const woResult = await db.query(
      `SELECT wo.*,
              p.name AS property_name,
              u.unit_number,
              t.first_name || ' ' || t.last_name AS tenant_name,
              v.name AS vendor_name, v.phone AS vendor_phone
       FROM work_orders wo
       JOIN properties p ON p.id = wo.property_id
       LEFT JOIN units u ON u.id = wo.unit_id
       LEFT JOIN tenants t ON t.id = wo.tenant_id
       LEFT JOIN vendors v ON v.id = wo.vendor_id
       WHERE wo.id = $1`,
      [id]
    );

    if (woResult.rows.length === 0) {
      return res.status(404).json({ error: 'Work order not found' });
    }

    const commentsResult = await db.query(
      `SELECT woc.*, usr.first_name || ' ' || usr.last_name AS author
       FROM work_order_comments woc
       JOIN users usr ON usr.id = woc.user_id
       WHERE woc.work_order_id = $1
       ORDER BY woc.created_at ASC`,
      [id]
    );

    res.json({
      data: {
        ...woResult.rows[0],
        comments: commentsResult.rows,
      },
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/maintenance/work-orders
async function createWorkOrder(req, res, next) {
  try {
    const {
      property_id, unit_id, tenant_id, title, description,
      category, priority = 'medium', photos = [],
    } = req.body;

    const result = await db.query(
      `INSERT INTO work_orders
        (property_id, unit_id, tenant_id, title, description,
         category, priority, photos)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING *`,
      [property_id, unit_id, tenant_id, title, description,
       category, priority, JSON.stringify(photos)]
    );

    res.status(201).json({ data: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

// PUT /api/maintenance/work-orders/:id
async function updateWorkOrder(req, res, next) {
  try {
    const { id } = req.params;
    const fields = req.body;
    const setClauses = [];
    const values = [];
    let paramIdx = 1;

    const allowedFields = [
      'vendor_id', 'status', 'priority', 'scheduled_date',
      'actual_cost', 'tax_amount', 'notes', 'title', 'description',
    ];

    for (const field of allowedFields) {
      if (fields[field] !== undefined) {
        setClauses.push(`${field} = $${paramIdx++}`);
        values.push(fields[field]);
      }
    }

    // Auto-set timestamps based on status transitions
    if (fields.status === 'in_progress') {
      setClauses.push(`started_at = NOW()`);
    }
    if (fields.status === 'completed') {
      setClauses.push(`completed_at = NOW()`);
    }
    if (fields.vendor_id && fields.status === undefined) {
      setClauses.push(`status = 'assigned'`);
    }

    if (setClauses.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    values.push(id);
    const result = await db.query(
      `UPDATE work_orders SET ${setClauses.join(', ')} WHERE id = $${paramIdx} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Work order not found' });
    }

    res.json({ data: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

// POST /api/maintenance/work-orders/:id/comments
async function addComment(req, res, next) {
  try {
    const { id } = req.params;
    const { comment, is_internal = false, attachments = [] } = req.body;
    // In a real app, user_id comes from auth middleware
    const user_id = req.body.user_id;

    const result = await db.query(
      `INSERT INTO work_order_comments (work_order_id, user_id, comment, is_internal, attachments)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [id, user_id, comment, is_internal, JSON.stringify(attachments)]
    );

    res.status(201).json({ data: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

// GET /api/maintenance/vendors
async function listVendors(req, res, next) {
  try {
    const result = await db.query(
      `SELECT * FROM vendors WHERE is_active = true ORDER BY name`
    );
    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
}

// POST /api/maintenance/vendors
async function createVendor(req, res, next) {
  try {
    const {
      name, contact_name, email, phone, specialty,
      hourly_rate, is_hst_registered = false, hst_number,
    } = req.body;

    const result = await db.query(
      `INSERT INTO vendors
        (name, contact_name, email, phone, specialty,
         hourly_rate, is_hst_registered, hst_number)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING *`,
      [name, contact_name, email, phone, specialty,
       hourly_rate, is_hst_registered, hst_number]
    );

    res.status(201).json({ data: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listWorkOrders,
  getWorkOrder,
  createWorkOrder,
  updateWorkOrder,
  addComment,
  listVendors,
  createVendor,
};
