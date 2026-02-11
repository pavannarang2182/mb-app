const db = require('../config/database');

// GET /api/properties
async function listProperties(req, res, next) {
  try {
    const { page = 1, limit = 20, type, manager_id } = req.query;
    const offset = (page - 1) * limit;
    const conditions = ['p.is_active = true'];
    const params = [];
    let paramIdx = 1;

    if (type) {
      conditions.push(`p.property_type = $${paramIdx++}`);
      params.push(type);
    }
    if (manager_id) {
      conditions.push(`p.manager_id = $${paramIdx++}`);
      params.push(manager_id);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await db.query(
      `SELECT COUNT(*) FROM properties p ${where}`,
      params
    );

    params.push(limit, offset);
    const result = await db.query(
      `SELECT p.*,
              COUNT(u.id) FILTER (WHERE u.status = 'occupied') AS occupied_units,
              COUNT(u.id) FILTER (WHERE u.status = 'vacant') AS vacant_units,
              COUNT(u.id) AS total_units_count
       FROM properties p
       LEFT JOIN units u ON u.property_id = p.id
       ${where}
       GROUP BY p.id
       ORDER BY p.created_at DESC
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

// GET /api/properties/:id
async function getProperty(req, res, next) {
  try {
    const { id } = req.params;
    const result = await db.query(
      `SELECT p.*,
              json_agg(
                json_build_object(
                  'id', u.id,
                  'unit_number', u.unit_number,
                  'status', u.status,
                  'market_rent', u.market_rent,
                  'bedrooms', u.bedrooms,
                  'bathrooms', u.bathrooms,
                  'is_commercial', u.is_commercial
                )
              ) FILTER (WHERE u.id IS NOT NULL) AS units
       FROM properties p
       LEFT JOIN units u ON u.property_id = p.id
       WHERE p.id = $1
       GROUP BY p.id`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Property not found' });
    }

    res.json({ data: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

// POST /api/properties
async function createProperty(req, res, next) {
  try {
    const {
      name, property_type, address_street, address_city,
      address_province = 'ON', address_postal_code, address_country = 'CA',
      year_built, square_footage, hst_number, owner_id, manager_id,
    } = req.body;

    const is_hst_registered = !!hst_number;

    const result = await db.query(
      `INSERT INTO properties
        (name, property_type, address_street, address_city, address_province,
         address_postal_code, address_country, year_built, square_footage,
         hst_number, is_hst_registered, owner_id, manager_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       RETURNING *`,
      [name, property_type, address_street, address_city, address_province,
       address_postal_code, address_country, year_built, square_footage,
       hst_number, is_hst_registered, owner_id, manager_id]
    );

    res.status(201).json({ data: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

// PUT /api/properties/:id
async function updateProperty(req, res, next) {
  try {
    const { id } = req.params;
    const fields = req.body;
    const setClauses = [];
    const values = [];
    let paramIdx = 1;

    const allowedFields = [
      'name', 'property_type', 'address_street', 'address_city',
      'address_province', 'address_postal_code', 'year_built',
      'square_footage', 'hst_number', 'is_hst_registered',
      'owner_id', 'manager_id',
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
      `UPDATE properties SET ${setClauses.join(', ')} WHERE id = $${paramIdx} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Property not found' });
    }

    res.json({ data: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/properties/:id (soft delete)
async function deleteProperty(req, res, next) {
  try {
    const { id } = req.params;
    const result = await db.query(
      `UPDATE properties SET is_active = false WHERE id = $1 RETURNING id`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Property not found' });
    }

    res.json({ message: 'Property deactivated', id: result.rows[0].id });
  } catch (err) {
    next(err);
  }
}

// GET /api/properties/:id/units
async function listUnits(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.query;
    const conditions = ['u.property_id = $1'];
    const params = [id];

    if (status) {
      conditions.push('u.status = $2');
      params.push(status);
    }

    const result = await db.query(
      `SELECT u.*,
              l.id AS active_lease_id,
              l.monthly_rent AS current_rent,
              t.first_name || ' ' || t.last_name AS tenant_name
       FROM units u
       LEFT JOIN leases l ON l.unit_id = u.id AND l.status = 'active'
       LEFT JOIN lease_tenants lt ON lt.lease_id = l.id AND lt.is_primary = true
       LEFT JOIN tenants t ON t.id = lt.tenant_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY u.unit_number`,
      params
    );

    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
}

// POST /api/properties/:id/units
async function createUnit(req, res, next) {
  try {
    const property_id = req.params.id;
    const {
      unit_number, floor, bedrooms, bathrooms, square_footage,
      market_rent, is_commercial = false, cam_charges = 0,
    } = req.body;

    const tax_applicable = is_commercial ? 'hst' : 'exempt';

    const result = await db.query(
      `INSERT INTO units
        (property_id, unit_number, floor, bedrooms, bathrooms, square_footage,
         market_rent, is_commercial, cam_charges, tax_applicable)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [property_id, unit_number, floor, bedrooms, bathrooms, square_footage,
       market_rent, is_commercial, cam_charges, tax_applicable]
    );

    // Update property total_units count
    await db.query(
      `UPDATE properties SET total_units = (
        SELECT COUNT(*) FROM units WHERE property_id = $1
       ) WHERE id = $1`,
      [property_id]
    );

    res.status(201).json({ data: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

// PUT /api/properties/:propertyId/units/:unitId
async function updateUnit(req, res, next) {
  try {
    const { unitId } = req.params;
    const fields = req.body;
    const setClauses = [];
    const values = [];
    let paramIdx = 1;

    const allowedFields = [
      'unit_number', 'floor', 'bedrooms', 'bathrooms', 'square_footage',
      'market_rent', 'status', 'is_commercial', 'cam_charges', 'tax_applicable',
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

    values.push(unitId);
    const result = await db.query(
      `UPDATE units SET ${setClauses.join(', ')} WHERE id = $${paramIdx} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Unit not found' });
    }

    res.json({ data: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listProperties,
  getProperty,
  createProperty,
  updateProperty,
  deleteProperty,
  listUnits,
  createUnit,
  updateUnit,
};
