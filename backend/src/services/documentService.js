/**
 * Ontario Document Template Service
 * Generates data structures for Ontario-specific legal documents.
 *
 * Supported templates:
 * - Ontario Standard Lease (mandatory for most residential tenancies)
 * - N1: Notice of Rent Increase
 * - N4: Notice to End Tenancy for Non-payment of Rent
 * - N11: Agreement to End Tenancy
 *
 * These generate the structured data needed for PDF rendering.
 * Actual PDF generation would use a library like puppeteer or pdfkit.
 */

const db = require('../config/database');

/**
 * Generate Ontario Standard Lease data.
 * Required for most residential tenancies since April 30, 2018.
 */
async function generateStandardLease(leaseId) {
  const result = await db.query(
    `SELECT l.*,
            t.first_name AS tenant_first, t.last_name AS tenant_last,
            t.email AS tenant_email, t.phone AS tenant_phone,
            t.date_of_birth AS tenant_dob,
            p.name AS property_name,
            p.address_street, p.address_city, p.address_province,
            p.address_postal_code,
            u.unit_number, u.bedrooms, u.bathrooms,
            u.is_commercial, u.square_footage,
            owner.first_name AS owner_first, owner.last_name AS owner_last,
            owner.email AS owner_email, owner.phone AS owner_phone
     FROM leases l
     JOIN lease_tenants lt ON lt.lease_id = l.id AND lt.is_primary = true
     JOIN tenants t ON t.id = lt.tenant_id
     JOIN units u ON u.id = l.unit_id
     JOIN properties p ON p.id = l.property_id
     LEFT JOIN users owner ON owner.id = p.owner_id
     WHERE l.id = $1`,
    [leaseId]
  );

  if (result.rows.length === 0) {
    throw new Error('Lease not found');
  }

  const lease = result.rows[0];

  return {
    document_type: 'ontario_standard_lease',
    template_version: '2024',
    generated_at: new Date().toISOString(),
    data: {
      // Section 1: Parties
      landlord: {
        name: `${lease.owner_first || ''} ${lease.owner_last || ''}`.trim(),
        email: lease.owner_email,
        phone: lease.owner_phone,
      },
      tenant: {
        name: `${lease.tenant_first} ${lease.tenant_last}`,
        email: lease.tenant_email,
        phone: lease.tenant_phone,
        date_of_birth: lease.tenant_dob,
      },
      // Section 2: Rental Unit
      rental_unit: {
        address: `${lease.unit_number ? `Unit ${lease.unit_number}, ` : ''}${lease.address_street}`,
        city: lease.address_city,
        province: lease.address_province,
        postal_code: lease.address_postal_code,
        unit_type: lease.is_commercial ? 'commercial' : 'residential',
        is_condo: false,
        parking_included: false,
      },
      // Section 3: Term
      tenancy_term: {
        type: lease.is_month_to_month ? 'month_to_month' : 'fixed',
        start_date: lease.start_date,
        end_date: lease.end_date,
      },
      // Section 4: Rent
      rent: {
        amount: parseFloat(lease.monthly_rent),
        payment_period: 'monthly',
        first_payment_date: lease.start_date,
        payment_method: 'As agreed',
      },
      // Section 5: Deposits
      deposits: {
        last_month_rent: parseFloat(lease.last_month_rent_deposit || 0),
        // Ontario: No damage/security deposits allowed for residential
        key_deposit: 0,
        note: 'Ontario law prohibits security/damage deposits for residential tenancies.',
      },
      // Ontario-specific notices
      notices: {
        rent_increase_guideline: 'Annual rent increases are subject to the Ontario Rent Increase Guideline.',
        ltb_info: 'Disputes may be filed with the Landlord and Tenant Board (LTB).',
      },
    },
  };
}

/**
 * Generate N1 Notice: Rent Increase
 * Must be served at least 90 days before the increase takes effect.
 * Can only be issued once every 12 months.
 */
async function generateN1Notice(leaseId, newRentAmount, effectiveDate) {
  const result = await db.query(
    `SELECT l.monthly_rent, l.start_date,
            t.first_name, t.last_name,
            p.address_street, p.address_city, p.address_province,
            p.address_postal_code,
            u.unit_number
     FROM leases l
     JOIN lease_tenants lt ON lt.lease_id = l.id AND lt.is_primary = true
     JOIN tenants t ON t.id = lt.tenant_id
     JOIN units u ON u.id = l.unit_id
     JOIN properties p ON p.id = l.property_id
     WHERE l.id = $1`,
    [leaseId]
  );

  if (result.rows.length === 0) {
    throw new Error('Lease not found');
  }

  const lease = result.rows[0];
  const currentRent = parseFloat(lease.monthly_rent);
  const increasePct = ((newRentAmount - currentRent) / currentRent * 100).toFixed(2);

  return {
    document_type: 'n1_notice',
    form_number: 'N1',
    title: 'Notice of Rent Increase',
    generated_at: new Date().toISOString(),
    data: {
      tenant_name: `${lease.first_name} ${lease.last_name}`,
      rental_unit: {
        address: `${lease.unit_number ? `Unit ${lease.unit_number}, ` : ''}${lease.address_street}`,
        city: lease.address_city,
        province: lease.address_province,
        postal_code: lease.address_postal_code,
      },
      current_rent: currentRent,
      new_rent: newRentAmount,
      increase_percentage: parseFloat(increasePct),
      effective_date: effectiveDate,
      minimum_notice_days: 90,
      notes: 'This increase is subject to the Ontario Rent Increase Guideline. ' +
        'If the increase exceeds the guideline, landlord must apply to the LTB for approval.',
    },
  };
}

/**
 * Generate N4 Notice: End Tenancy for Non-Payment
 * Tenant has 14 days (non-daily/weekly) to pay or vacate.
 */
async function generateN4Notice(leaseId, owingDetails) {
  const result = await db.query(
    `SELECT l.monthly_rent,
            t.first_name, t.last_name,
            p.address_street, p.address_city, p.address_province,
            p.address_postal_code,
            u.unit_number
     FROM leases l
     JOIN lease_tenants lt ON lt.lease_id = l.id AND lt.is_primary = true
     JOIN tenants t ON t.id = lt.tenant_id
     JOIN units u ON u.id = l.unit_id
     JOIN properties p ON p.id = l.property_id
     WHERE l.id = $1`,
    [leaseId]
  );

  if (result.rows.length === 0) {
    throw new Error('Lease not found');
  }

  const lease = result.rows[0];
  const terminationDate = new Date();
  terminationDate.setDate(terminationDate.getDate() + 14);

  return {
    document_type: 'n4_notice',
    form_number: 'N4',
    title: 'Notice to End your Tenancy Early for Non-payment of Rent',
    generated_at: new Date().toISOString(),
    data: {
      tenant_name: `${lease.first_name} ${lease.last_name}`,
      rental_unit: {
        address: `${lease.unit_number ? `Unit ${lease.unit_number}, ` : ''}${lease.address_street}`,
        city: lease.address_city,
        province: lease.address_province,
        postal_code: lease.address_postal_code,
      },
      termination_date: terminationDate.toISOString().split('T')[0],
      notice_period_days: 14,
      rent_owing: owingDetails, // Array of { period, amount_owing }
      total_owing: owingDetails.reduce((sum, d) => sum + d.amount_owing, 0),
      tenant_rights: [
        'You can pay all the rent you owe before the termination date to void this notice.',
        'You can dispute this notice by filing an application with the LTB.',
        'The landlord must apply to the LTB for an eviction order; they cannot lock you out.',
      ],
    },
  };
}

/**
 * Generate N11 Agreement: Mutual Agreement to End Tenancy
 * Both landlord and tenant agree to end the tenancy on a specific date.
 */
async function generateN11Agreement(leaseId, terminationDate) {
  const result = await db.query(
    `SELECT l.*,
            t.first_name, t.last_name,
            p.address_street, p.address_city, p.address_province,
            p.address_postal_code,
            u.unit_number,
            owner.first_name AS owner_first, owner.last_name AS owner_last
     FROM leases l
     JOIN lease_tenants lt ON lt.lease_id = l.id AND lt.is_primary = true
     JOIN tenants t ON t.id = lt.tenant_id
     JOIN units u ON u.id = l.unit_id
     JOIN properties p ON p.id = l.property_id
     LEFT JOIN users owner ON owner.id = p.owner_id
     WHERE l.id = $1`,
    [leaseId]
  );

  if (result.rows.length === 0) {
    throw new Error('Lease not found');
  }

  const lease = result.rows[0];

  return {
    document_type: 'n11_agreement',
    form_number: 'N11',
    title: 'Agreement to End the Tenancy',
    generated_at: new Date().toISOString(),
    data: {
      landlord_name: `${lease.owner_first || ''} ${lease.owner_last || ''}`.trim(),
      tenant_name: `${lease.first_name} ${lease.last_name}`,
      rental_unit: {
        address: `${lease.unit_number ? `Unit ${lease.unit_number}, ` : ''}${lease.address_street}`,
        city: lease.address_city,
        province: lease.address_province,
        postal_code: lease.address_postal_code,
      },
      termination_date: terminationDate,
      lease_start_date: lease.start_date,
      tenant_rights: [
        'The tenant can change their mind within 30 days if a new tenant has not signed a lease.',
        'This is a mutual agreement; neither party is being forced.',
      ],
      signatures_required: ['landlord', 'tenant'],
    },
  };
}

module.exports = {
  generateStandardLease,
  generateN1Notice,
  generateN4Notice,
  generateN11Agreement,
};
