/**
 * Ontario Tax Service
 * Handles HST calculations for commercial leases and taxable services.
 *
 * HST in Ontario: 13% (5% federal GST + 8% provincial PST)
 * - Commercial leases: HST applies to base rent + CAM charges
 * - Residential leases: EXEMPT from HST
 * - Maintenance services: HST applies if vendor is registered
 */

const HST_RATE = 0.13;
const GST_COMPONENT = 0.05;
const PST_COMPONENT = 0.08;

/**
 * Calculate HST on an amount.
 * @param {number} amount - Pre-tax amount
 * @param {boolean} isTaxable - Whether HST applies
 * @returns {{ amount, hst, gstComponent, pstComponent, total }}
 */
function calculateHST(amount, isTaxable = false) {
  if (!isTaxable) {
    return {
      amount: parseFloat(amount.toFixed(2)),
      hst: 0,
      gst_component: 0,
      pst_component: 0,
      total: parseFloat(amount.toFixed(2)),
    };
  }

  const hst = parseFloat((amount * HST_RATE).toFixed(2));
  const gst_component = parseFloat((amount * GST_COMPONENT).toFixed(2));
  const pst_component = parseFloat((amount * PST_COMPONENT).toFixed(2));
  const total = parseFloat((amount + hst).toFixed(2));

  return { amount: parseFloat(amount.toFixed(2)), hst, gst_component, pst_component, total };
}

/**
 * Determine if a lease is subject to HST.
 * @param {string} leaseType - 'residential' | 'commercial'
 * @param {boolean} isHSTRegistered - Whether the property has an HST registration
 * @returns {boolean}
 */
function isLeaseTaxable(leaseType, isHSTRegistered) {
  // Only commercial leases from HST-registered landlords are taxable
  return leaseType === 'commercial' && isHSTRegistered;
}

/**
 * Calculate commercial lease charges including CAM + HST.
 * @param {{ baseRent: number, camCharges: number, isHSTRegistered: boolean }} params
 * @returns {{ baseRent, camCharges, subtotal, hst, total, breakdown }}
 */
function calculateCommercialRent({ baseRent, camCharges = 0, isHSTRegistered = false }) {
  const subtotal = baseRent + camCharges;

  if (!isHSTRegistered) {
    return {
      base_rent: parseFloat(baseRent.toFixed(2)),
      cam_charges: parseFloat(camCharges.toFixed(2)),
      subtotal: parseFloat(subtotal.toFixed(2)),
      hst: 0,
      total: parseFloat(subtotal.toFixed(2)),
    };
  }

  const hst = parseFloat((subtotal * HST_RATE).toFixed(2));

  return {
    base_rent: parseFloat(baseRent.toFixed(2)),
    cam_charges: parseFloat(camCharges.toFixed(2)),
    subtotal: parseFloat(subtotal.toFixed(2)),
    hst,
    total: parseFloat((subtotal + hst).toFixed(2)),
    breakdown: {
      gst: parseFloat((subtotal * GST_COMPONENT).toFixed(2)),
      pst: parseFloat((subtotal * PST_COMPONENT).toFixed(2)),
    },
  };
}

/**
 * Calculate vendor invoice with Input Tax Credits (ITC).
 * @param {{ invoiceAmount: number, vendorIsHSTRegistered: boolean }} params
 * @returns {{ amount, hst, itc_claimable, total }}
 */
function calculateVendorInvoice({ invoiceAmount, vendorIsHSTRegistered }) {
  if (!vendorIsHSTRegistered) {
    return {
      amount: parseFloat(invoiceAmount.toFixed(2)),
      hst: 0,
      itc_claimable: 0,
      total: parseFloat(invoiceAmount.toFixed(2)),
    };
  }

  const hst = parseFloat((invoiceAmount * HST_RATE).toFixed(2));

  return {
    amount: parseFloat(invoiceAmount.toFixed(2)),
    hst,
    itc_claimable: hst, // Full ITC can be claimed if property is commercial
    total: parseFloat((invoiceAmount + hst).toFixed(2)),
  };
}

module.exports = {
  HST_RATE,
  GST_COMPONENT,
  PST_COMPONENT,
  calculateHST,
  isLeaseTaxable,
  calculateCommercialRent,
  calculateVendorInvoice,
};
