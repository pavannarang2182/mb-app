const db = require('../config/database');

// GET /api/dashboard/overview
async function getOverview(req, res, next) {
  try {
    const { property_id } = req.query;
    const propertyFilter = property_id ? 'AND property_id = $1' : '';
    const unitFilter = property_id ? 'AND u.property_id = $1' : '';
    const woFilter = property_id ? 'AND wo.property_id = $1' : '';
    const params = property_id ? [property_id] : [];

    // Occupancy
    const occupancyResult = await db.query(
      `SELECT
         COUNT(*) AS total_units,
         COUNT(*) FILTER (WHERE status = 'occupied') AS occupied,
         COUNT(*) FILTER (WHERE status = 'vacant') AS vacant,
         COUNT(*) FILTER (WHERE status = 'maintenance') AS in_maintenance
       FROM units u
       WHERE 1=1 ${unitFilter}`,
      params
    );

    const occ = occupancyResult.rows[0];
    const totalUnits = parseInt(occ.total_units) || 1;
    const occupancyRate = ((parseInt(occ.occupied) / totalUnits) * 100).toFixed(1);

    // Delinquency (outstanding balances)
    const delinquencyResult = await db.query(
      `SELECT
         COUNT(DISTINCT rc.tenant_id) AS delinquent_tenants,
         COALESCE(SUM(rc.total_amount - COALESCE(pa.paid, 0)), 0) AS total_outstanding
       FROM rent_charges rc
       LEFT JOIN (
         SELECT rent_charge_id, SUM(amount) AS paid
         FROM payment_allocations GROUP BY rent_charge_id
       ) pa ON pa.rent_charge_id = rc.id
       WHERE rc.due_date < CURRENT_DATE
         AND rc.total_amount - COALESCE(pa.paid, 0) > 0
         ${property_id ? 'AND rc.property_id = $1' : ''}`,
      params
    );

    // Active maintenance
    const maintenanceResult = await db.query(
      `SELECT
         COUNT(*) AS total_open,
         COUNT(*) FILTER (WHERE wo.priority = 'emergency') AS emergency,
         COUNT(*) FILTER (WHERE wo.priority = 'high') AS high_priority,
         COUNT(*) FILTER (WHERE wo.status = 'in_progress') AS in_progress
       FROM work_orders wo
       WHERE wo.status NOT IN ('completed', 'cancelled')
         ${woFilter}`,
      params
    );

    // Revenue this month
    const revenueResult = await db.query(
      `SELECT COALESCE(SUM(amount), 0) AS month_revenue
       FROM payments
       WHERE status = 'completed'
         AND payment_date >= date_trunc('month', CURRENT_DATE)
         AND payment_date < date_trunc('month', CURRENT_DATE) + INTERVAL '1 month'
         ${property_id ? 'AND property_id = $1' : ''}`,
      params
    );

    // Lease expirations within 60 days
    const expiringResult = await db.query(
      `SELECT COUNT(*) AS expiring_soon
       FROM leases l
       WHERE l.status = 'active'
         AND l.end_date IS NOT NULL
         AND l.end_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '60 days'
         ${property_id ? 'AND l.property_id = $1' : ''}`,
      params
    );

    res.json({
      data: {
        occupancy: {
          total_units: parseInt(occ.total_units),
          occupied: parseInt(occ.occupied),
          vacant: parseInt(occ.vacant),
          in_maintenance: parseInt(occ.in_maintenance),
          occupancy_rate: parseFloat(occupancyRate),
        },
        delinquency: {
          delinquent_tenants: parseInt(delinquencyResult.rows[0].delinquent_tenants),
          total_outstanding: parseFloat(delinquencyResult.rows[0].total_outstanding).toFixed(2),
        },
        maintenance: {
          total_open: parseInt(maintenanceResult.rows[0].total_open),
          emergency: parseInt(maintenanceResult.rows[0].emergency),
          high_priority: parseInt(maintenanceResult.rows[0].high_priority),
          in_progress: parseInt(maintenanceResult.rows[0].in_progress),
        },
        revenue: {
          current_month: parseFloat(revenueResult.rows[0].month_revenue).toFixed(2),
        },
        leases: {
          expiring_within_60_days: parseInt(expiringResult.rows[0].expiring_soon),
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/dashboard/occupancy
async function getOccupancy(req, res, next) {
  try {
    const { property_id } = req.query;
    const filter = property_id ? 'WHERE p.id = $1' : '';
    const params = property_id ? [property_id] : [];

    const result = await db.query(
      `SELECT p.id, p.name,
              COUNT(u.id) AS total_units,
              COUNT(u.id) FILTER (WHERE u.status = 'occupied') AS occupied,
              COUNT(u.id) FILTER (WHERE u.status = 'vacant') AS vacant,
              ROUND(
                COUNT(u.id) FILTER (WHERE u.status = 'occupied')::NUMERIC /
                NULLIF(COUNT(u.id), 0) * 100, 1
              ) AS occupancy_rate
       FROM properties p
       LEFT JOIN units u ON u.property_id = p.id
       ${filter}
       GROUP BY p.id, p.name
       ORDER BY p.name`,
      params
    );

    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
}

// GET /api/dashboard/delinquency
async function getDelinquency(req, res, next) {
  try {
    const { property_id } = req.query;
    const filter = property_id ? 'AND rc.property_id = $1' : '';
    const params = property_id ? [property_id] : [];

    const result = await db.query(
      `SELECT
         t.id AS tenant_id,
         t.first_name || ' ' || t.last_name AS tenant_name,
         p.name AS property_name,
         u.unit_number,
         SUM(CASE WHEN CURRENT_DATE - rc.due_date BETWEEN 1 AND 30
             THEN rc.total_amount - COALESCE(pa.paid, 0) ELSE 0 END) AS "1_30_days",
         SUM(CASE WHEN CURRENT_DATE - rc.due_date BETWEEN 31 AND 60
             THEN rc.total_amount - COALESCE(pa.paid, 0) ELSE 0 END) AS "31_60_days",
         SUM(CASE WHEN CURRENT_DATE - rc.due_date BETWEEN 61 AND 90
             THEN rc.total_amount - COALESCE(pa.paid, 0) ELSE 0 END) AS "61_90_days",
         SUM(CASE WHEN CURRENT_DATE - rc.due_date > 90
             THEN rc.total_amount - COALESCE(pa.paid, 0) ELSE 0 END) AS "over_90_days",
         SUM(rc.total_amount - COALESCE(pa.paid, 0)) AS total_outstanding
       FROM rent_charges rc
       JOIN tenants t ON t.id = rc.tenant_id
       JOIN properties p ON p.id = rc.property_id
       JOIN units u ON u.id = rc.unit_id
       LEFT JOIN (
         SELECT rent_charge_id, SUM(amount) AS paid
         FROM payment_allocations GROUP BY rent_charge_id
       ) pa ON pa.rent_charge_id = rc.id
       WHERE rc.due_date < CURRENT_DATE
         AND rc.total_amount - COALESCE(pa.paid, 0) > 0
         ${filter}
       GROUP BY t.id, t.first_name, t.last_name, p.name, u.unit_number
       ORDER BY total_outstanding DESC`,
      params
    );

    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
}

// GET /api/dashboard/revenue
async function getRevenueSummary(req, res, next) {
  try {
    const { property_id, months = 12 } = req.query;
    const filter = property_id ? 'AND p.property_id = $2' : '';
    const params = [parseInt(months)];
    if (property_id) params.push(property_id);

    const result = await db.query(
      `SELECT
         to_char(date_trunc('month', p.payment_date), 'YYYY-MM') AS month,
         SUM(p.amount) AS total_collected,
         COUNT(p.id) AS payment_count
       FROM payments p
       WHERE p.status = 'completed'
         AND p.payment_date >= date_trunc('month', CURRENT_DATE) - ($1 || ' months')::INTERVAL
         ${filter}
       GROUP BY date_trunc('month', p.payment_date)
       ORDER BY month`,
      params
    );

    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getOverview,
  getOccupancy,
  getDelinquency,
  getRevenueSummary,
};
