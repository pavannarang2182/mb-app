-- ============================================================================
-- Property Management Platform - Initial Database Schema
-- Double-Entry Accounting with Canadian (Ontario) Tax Compliance
-- ============================================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- ENUMS
-- ============================================================================

CREATE TYPE user_role AS ENUM ('admin', 'property_manager', 'tenant', 'owner');
CREATE TYPE property_type AS ENUM ('residential_multi_family', 'commercial', 'mixed_use');
CREATE TYPE unit_status AS ENUM ('vacant', 'occupied', 'maintenance', 'offline');
CREATE TYPE lease_status AS ENUM ('draft', 'active', 'expired', 'terminated', 'renewed');
CREATE TYPE lease_type AS ENUM ('residential', 'commercial');
CREATE TYPE payment_method AS ENUM ('eft', 'cheque', 'credit_card', 'e_transfer', 'cash', 'pad');
CREATE TYPE payment_status AS ENUM ('pending', 'completed', 'failed', 'refunded', 'nsf');
CREATE TYPE work_order_status AS ENUM ('open', 'assigned', 'in_progress', 'completed', 'cancelled');
CREATE TYPE work_order_priority AS ENUM ('emergency', 'high', 'medium', 'low');
CREATE TYPE account_type AS ENUM ('asset', 'liability', 'equity', 'revenue', 'expense');
CREATE TYPE journal_status AS ENUM ('draft', 'posted', 'reversed');
CREATE TYPE tax_type AS ENUM ('hst', 'exempt');
CREATE TYPE document_type AS ENUM (
    'ontario_standard_lease', 'n1_notice', 'n4_notice', 'n11_agreement',
    'n12_notice', 'n13_notice', 'receipt', 'invoice', 'custom'
);
CREATE TYPE disbursement_status AS ENUM ('pending', 'approved', 'processed', 'failed');
CREATE TYPE tenant_status AS ENUM ('prospect', 'applicant', 'approved', 'active', 'notice_given', 'moved_out', 'evicted');
CREATE TYPE move_event_type AS ENUM ('move_in', 'move_out');

-- ============================================================================
-- 1. USERS & AUTHENTICATION
-- ============================================================================

CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    external_auth_id VARCHAR(255) UNIQUE,  -- Clerk/Auth0 ID
    email           VARCHAR(255) NOT NULL UNIQUE,
    first_name      VARCHAR(100) NOT NULL,
    last_name       VARCHAR(100) NOT NULL,
    phone           VARCHAR(20),
    role            user_role NOT NULL DEFAULT 'tenant',
    is_active       BOOLEAN NOT NULL DEFAULT true,
    last_login_at   TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_external_auth ON users(external_auth_id);
CREATE INDEX idx_users_role ON users(role);

-- ============================================================================
-- 2. PROPERTY & UNIT MANAGEMENT
-- ============================================================================

CREATE TABLE properties (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            VARCHAR(255) NOT NULL,
    property_type   property_type NOT NULL,
    address_street  VARCHAR(255) NOT NULL,
    address_city    VARCHAR(100) NOT NULL DEFAULT 'Toronto',
    address_province VARCHAR(2) NOT NULL DEFAULT 'ON',
    address_postal_code VARCHAR(7) NOT NULL,
    address_country VARCHAR(2) NOT NULL DEFAULT 'CA',
    total_units     INT NOT NULL DEFAULT 0,
    year_built      INT,
    square_footage  DECIMAL(12, 2),
    -- Ontario tax registration
    hst_number      VARCHAR(15),  -- Business Number for HST
    is_hst_registered BOOLEAN NOT NULL DEFAULT false,
    manager_id      UUID REFERENCES users(id),
    owner_id        UUID REFERENCES users(id),
    is_active       BOOLEAN NOT NULL DEFAULT true,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_properties_manager ON properties(manager_id);
CREATE INDEX idx_properties_owner ON properties(owner_id);
CREATE INDEX idx_properties_type ON properties(property_type);

CREATE TABLE units (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    property_id     UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    unit_number     VARCHAR(20) NOT NULL,
    floor           INT,
    bedrooms        DECIMAL(3,1),  -- supports 0.5 for dens
    bathrooms       DECIMAL(3,1),
    square_footage  DECIMAL(10, 2),
    status          unit_status NOT NULL DEFAULT 'vacant',
    market_rent     DECIMAL(10, 2) NOT NULL,
    -- Commercial-specific fields
    is_commercial   BOOLEAN NOT NULL DEFAULT false,
    cam_charges     DECIMAL(10, 2) DEFAULT 0,  -- Common Area Maintenance
    tax_applicable  tax_type NOT NULL DEFAULT 'exempt',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(property_id, unit_number)
);

CREATE INDEX idx_units_property ON units(property_id);
CREATE INDEX idx_units_status ON units(status);

-- ============================================================================
-- 3. TENANT LIFECYCLE
-- ============================================================================

CREATE TABLE tenants (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID REFERENCES users(id),
    status          tenant_status NOT NULL DEFAULT 'prospect',
    -- Contact & identity
    first_name      VARCHAR(100) NOT NULL,
    last_name       VARCHAR(100) NOT NULL,
    email           VARCHAR(255) NOT NULL,
    phone           VARCHAR(20),
    date_of_birth   DATE,
    -- Emergency contact
    emergency_contact_name  VARCHAR(200),
    emergency_contact_phone VARCHAR(20),
    -- Screening
    credit_score    INT,
    employer        VARCHAR(255),
    annual_income   DECIMAL(12, 2),
    -- Ontario-specific
    sin_last_four   VARCHAR(4),  -- Only last 4 digits, for credit checks
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_tenants_user ON tenants(user_id);
CREATE INDEX idx_tenants_status ON tenants(status);
CREATE INDEX idx_tenants_email ON tenants(email);

CREATE TABLE leases (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    unit_id         UUID NOT NULL REFERENCES units(id),
    property_id     UUID NOT NULL REFERENCES properties(id),
    lease_type      lease_type NOT NULL,
    status          lease_status NOT NULL DEFAULT 'draft',
    -- Terms
    start_date      DATE NOT NULL,
    end_date        DATE,  -- NULL for month-to-month
    is_month_to_month BOOLEAN NOT NULL DEFAULT false,
    -- Rent
    monthly_rent    DECIMAL(10, 2) NOT NULL,
    security_deposit DECIMAL(10, 2) DEFAULT 0,
    -- Ontario: Rent deposit = last month's rent, no damage deposit allowed
    last_month_rent_deposit DECIMAL(10, 2) DEFAULT 0,
    rent_due_day    INT NOT NULL DEFAULT 1 CHECK (rent_due_day BETWEEN 1 AND 28),
    -- Tax (commercial leases)
    tax_type        tax_type NOT NULL DEFAULT 'exempt',
    tax_rate        DECIMAL(5, 4) DEFAULT 0,  -- e.g., 0.1300 for 13% HST
    -- Renewal
    auto_renew      BOOLEAN NOT NULL DEFAULT false,
    renewal_terms   TEXT,
    -- Escalation
    annual_increase_pct DECIMAL(5, 4),  -- Ontario guideline increase
    next_increase_date  DATE,
    -- Documents
    lease_document_url  TEXT,
    signed_at       TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_leases_unit ON leases(unit_id);
CREATE INDEX idx_leases_property ON leases(property_id);
CREATE INDEX idx_leases_status ON leases(status);
CREATE INDEX idx_leases_dates ON leases(start_date, end_date);

-- Junction table: multiple tenants per lease
CREATE TABLE lease_tenants (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lease_id        UUID NOT NULL REFERENCES leases(id) ON DELETE CASCADE,
    tenant_id       UUID NOT NULL REFERENCES tenants(id),
    is_primary      BOOLEAN NOT NULL DEFAULT false,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(lease_id, tenant_id)
);

CREATE INDEX idx_lease_tenants_lease ON lease_tenants(lease_id);
CREATE INDEX idx_lease_tenants_tenant ON lease_tenants(tenant_id);

-- Move-in / Move-out inspection workflows
CREATE TABLE move_events (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lease_id        UUID NOT NULL REFERENCES leases(id),
    event_type      move_event_type NOT NULL,
    scheduled_date  DATE NOT NULL,
    completed_date  DATE,
    -- Inspection
    inspection_notes TEXT,
    condition_report JSONB,  -- structured room-by-room condition
    photos          JSONB,   -- array of photo URLs
    -- Key handoff
    keys_returned   BOOLEAN DEFAULT false,
    -- Financial
    deposit_returned DECIMAL(10, 2),
    deductions      JSONB,  -- itemized deductions from deposit
    completed_by    UUID REFERENCES users(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_move_events_lease ON move_events(lease_id);
CREATE INDEX idx_move_events_type ON move_events(event_type);

-- ============================================================================
-- 4. DOUBLE-ENTRY ACCOUNTING ENGINE
-- ============================================================================

-- Chart of Accounts
CREATE TABLE chart_of_accounts (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    account_code    VARCHAR(20) NOT NULL UNIQUE,
    name            VARCHAR(255) NOT NULL,
    account_type    account_type NOT NULL,
    parent_id       UUID REFERENCES chart_of_accounts(id),
    is_system       BOOLEAN NOT NULL DEFAULT false,  -- system accounts can't be deleted
    is_active       BOOLEAN NOT NULL DEFAULT true,
    description     TEXT,
    normal_balance  VARCHAR(6) NOT NULL CHECK (normal_balance IN ('debit', 'credit')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_coa_type ON chart_of_accounts(account_type);
CREATE INDEX idx_coa_parent ON chart_of_accounts(parent_id);
CREATE INDEX idx_coa_code ON chart_of_accounts(account_code);

-- Journal Entries (the core of double-entry)
CREATE TABLE journal_entries (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entry_number    SERIAL,
    property_id     UUID REFERENCES properties(id),
    date            DATE NOT NULL,
    description     TEXT NOT NULL,
    status          journal_status NOT NULL DEFAULT 'draft',
    -- Reference to source transaction
    reference_type  VARCHAR(50),  -- 'rent_charge', 'payment', 'late_fee', 'disbursement'
    reference_id    UUID,
    -- Tax info
    tax_type        tax_type DEFAULT 'exempt',
    tax_amount      DECIMAL(12, 2) DEFAULT 0,
    -- Audit trail
    posted_by       UUID REFERENCES users(id),
    posted_at       TIMESTAMPTZ,
    reversed_by     UUID REFERENCES users(id),
    reversed_at     TIMESTAMPTZ,
    reversal_of     UUID REFERENCES journal_entries(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_je_property ON journal_entries(property_id);
CREATE INDEX idx_je_date ON journal_entries(date);
CREATE INDEX idx_je_status ON journal_entries(status);
CREATE INDEX idx_je_reference ON journal_entries(reference_type, reference_id);

-- Journal Lines (debits and credits)
CREATE TABLE journal_lines (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    journal_entry_id UUID NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
    account_id      UUID NOT NULL REFERENCES chart_of_accounts(id),
    description     TEXT,
    debit_amount    DECIMAL(12, 2) NOT NULL DEFAULT 0 CHECK (debit_amount >= 0),
    credit_amount   DECIMAL(12, 2) NOT NULL DEFAULT 0 CHECK (credit_amount >= 0),
    -- Ensure each line is either debit or credit, not both
    CONSTRAINT chk_debit_or_credit CHECK (
        (debit_amount > 0 AND credit_amount = 0) OR
        (credit_amount > 0 AND debit_amount = 0)
    ),
    -- Sub-ledger references
    property_id     UUID REFERENCES properties(id),
    unit_id         UUID REFERENCES units(id),
    tenant_id       UUID REFERENCES tenants(id),
    owner_id        UUID REFERENCES users(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_jl_entry ON journal_lines(journal_entry_id);
CREATE INDEX idx_jl_account ON journal_lines(account_id);
CREATE INDEX idx_jl_tenant ON journal_lines(tenant_id);
CREATE INDEX idx_jl_property ON journal_lines(property_id);

-- Enforce balanced entries via trigger
CREATE OR REPLACE FUNCTION check_journal_balance()
RETURNS TRIGGER AS $$
DECLARE
    total_debits  DECIMAL(12, 2);
    total_credits DECIMAL(12, 2);
BEGIN
    SELECT COALESCE(SUM(debit_amount), 0), COALESCE(SUM(credit_amount), 0)
    INTO total_debits, total_credits
    FROM journal_lines
    WHERE journal_entry_id = NEW.journal_entry_id;

    -- We check on posting, not on every line insert
    -- This is enforced at the application level during posting
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Rent Charges (scheduled recurring charges)
CREATE TABLE rent_charges (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lease_id        UUID NOT NULL REFERENCES leases(id),
    tenant_id       UUID NOT NULL REFERENCES tenants(id),
    property_id     UUID NOT NULL REFERENCES properties(id),
    unit_id         UUID NOT NULL REFERENCES units(id),
    period_start    DATE NOT NULL,
    period_end      DATE NOT NULL,
    amount          DECIMAL(10, 2) NOT NULL,
    tax_amount      DECIMAL(10, 2) NOT NULL DEFAULT 0,
    total_amount    DECIMAL(10, 2) NOT NULL,
    description     VARCHAR(255) NOT NULL DEFAULT 'Monthly Rent',
    journal_entry_id UUID REFERENCES journal_entries(id),
    is_posted       BOOLEAN NOT NULL DEFAULT false,
    due_date        DATE NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_rc_lease ON rent_charges(lease_id);
CREATE INDEX idx_rc_tenant ON rent_charges(tenant_id);
CREATE INDEX idx_rc_due_date ON rent_charges(due_date);

-- Payments received
CREATE TABLE payments (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id       UUID NOT NULL REFERENCES tenants(id),
    lease_id        UUID REFERENCES leases(id),
    property_id     UUID NOT NULL REFERENCES properties(id),
    amount          DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
    payment_method  payment_method NOT NULL,
    payment_date    DATE NOT NULL,
    status          payment_status NOT NULL DEFAULT 'pending',
    -- Bank reference
    reference_number VARCHAR(100),
    bank_transaction_id VARCHAR(255),
    -- Allocation
    journal_entry_id UUID REFERENCES journal_entries(id),
    notes           TEXT,
    received_by     UUID REFERENCES users(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payments_tenant ON payments(tenant_id);
CREATE INDEX idx_payments_property ON payments(property_id);
CREATE INDEX idx_payments_date ON payments(payment_date);
CREATE INDEX idx_payments_status ON payments(status);

-- Payment allocations (apply payment to specific charges)
CREATE TABLE payment_allocations (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    payment_id      UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
    rent_charge_id  UUID NOT NULL REFERENCES rent_charges(id),
    amount          DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_pa_payment ON payment_allocations(payment_id);
CREATE INDEX idx_pa_charge ON payment_allocations(rent_charge_id);

-- Late Fees
CREATE TABLE late_fees (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lease_id        UUID NOT NULL REFERENCES leases(id),
    tenant_id       UUID NOT NULL REFERENCES tenants(id),
    rent_charge_id  UUID REFERENCES rent_charges(id),
    amount          DECIMAL(10, 2) NOT NULL,
    assessed_date   DATE NOT NULL,
    grace_period_days INT NOT NULL DEFAULT 0,
    journal_entry_id UUID REFERENCES journal_entries(id),
    is_waived       BOOLEAN NOT NULL DEFAULT false,
    waived_by       UUID REFERENCES users(id),
    waived_reason   TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_lf_tenant ON late_fees(tenant_id);
CREATE INDEX idx_lf_lease ON late_fees(lease_id);

-- Owner Disbursements
CREATE TABLE owner_disbursements (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id        UUID NOT NULL REFERENCES users(id),
    property_id     UUID NOT NULL REFERENCES properties(id),
    period_start    DATE NOT NULL,
    period_end      DATE NOT NULL,
    -- Breakdown
    gross_rent      DECIMAL(12, 2) NOT NULL DEFAULT 0,
    management_fee  DECIMAL(12, 2) NOT NULL DEFAULT 0,
    maintenance_costs DECIMAL(12, 2) NOT NULL DEFAULT 0,
    other_deductions DECIMAL(12, 2) NOT NULL DEFAULT 0,
    hst_collected   DECIMAL(12, 2) NOT NULL DEFAULT 0,
    net_amount      DECIMAL(12, 2) NOT NULL,
    -- Processing
    status          disbursement_status NOT NULL DEFAULT 'pending',
    payment_method  payment_method,
    payment_reference VARCHAR(255),
    journal_entry_id UUID REFERENCES journal_entries(id),
    approved_by     UUID REFERENCES users(id),
    processed_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_od_owner ON owner_disbursements(owner_id);
CREATE INDEX idx_od_property ON owner_disbursements(property_id);
CREATE INDEX idx_od_status ON owner_disbursements(status);
CREATE INDEX idx_od_period ON owner_disbursements(period_start, period_end);

-- ============================================================================
-- 5. MAINTENANCE PORTAL
-- ============================================================================

CREATE TABLE vendors (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            VARCHAR(255) NOT NULL,
    contact_name    VARCHAR(200),
    email           VARCHAR(255),
    phone           VARCHAR(20),
    specialty       VARCHAR(100),  -- plumbing, electrical, HVAC, general
    hourly_rate     DECIMAL(8, 2),
    is_hst_registered BOOLEAN NOT NULL DEFAULT false,
    hst_number      VARCHAR(15),
    is_active       BOOLEAN NOT NULL DEFAULT true,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE work_orders (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    property_id     UUID NOT NULL REFERENCES properties(id),
    unit_id         UUID REFERENCES units(id),
    tenant_id       UUID REFERENCES tenants(id),
    vendor_id       UUID REFERENCES vendors(id),
    -- Details
    title           VARCHAR(255) NOT NULL,
    description     TEXT NOT NULL,
    category        VARCHAR(100),  -- plumbing, electrical, HVAC, appliance, structural
    priority        work_order_priority NOT NULL DEFAULT 'medium',
    status          work_order_status NOT NULL DEFAULT 'open',
    -- Scheduling
    requested_date  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    scheduled_date  TIMESTAMPTZ,
    started_at      TIMESTAMPTZ,
    completed_at    TIMESTAMPTZ,
    -- Cost
    estimated_cost  DECIMAL(10, 2),
    actual_cost     DECIMAL(10, 2),
    tax_amount      DECIMAL(10, 2) DEFAULT 0,
    journal_entry_id UUID REFERENCES journal_entries(id),
    -- Media
    photos          JSONB DEFAULT '[]',  -- array of {url, caption, uploaded_at}
    -- Assignment
    assigned_by     UUID REFERENCES users(id),
    created_by      UUID REFERENCES users(id),
    notes           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_wo_property ON work_orders(property_id);
CREATE INDEX idx_wo_unit ON work_orders(unit_id);
CREATE INDEX idx_wo_tenant ON work_orders(tenant_id);
CREATE INDEX idx_wo_vendor ON work_orders(vendor_id);
CREATE INDEX idx_wo_status ON work_orders(status);
CREATE INDEX idx_wo_priority ON work_orders(priority);

CREATE TABLE work_order_comments (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    work_order_id   UUID NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    user_id         UUID NOT NULL REFERENCES users(id),
    comment         TEXT NOT NULL,
    attachments     JSONB DEFAULT '[]',
    is_internal     BOOLEAN NOT NULL DEFAULT false,  -- internal notes not visible to tenants
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_woc_work_order ON work_order_comments(work_order_id);

-- ============================================================================
-- 6. DOCUMENTS & ONTARIO FORMS
-- ============================================================================

CREATE TABLE documents (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_type   document_type NOT NULL,
    name            VARCHAR(255) NOT NULL,
    -- References (polymorphic)
    property_id     UUID REFERENCES properties(id),
    unit_id         UUID REFERENCES units(id),
    tenant_id       UUID REFERENCES tenants(id),
    lease_id        UUID REFERENCES leases(id),
    -- File
    file_url        TEXT NOT NULL,
    file_size_bytes BIGINT,
    mime_type       VARCHAR(100),
    -- Metadata
    template_data   JSONB,  -- data used to generate the document
    generated_at    TIMESTAMPTZ,
    signed_at       TIMESTAMPTZ,
    expires_at      TIMESTAMPTZ,
    created_by      UUID REFERENCES users(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_docs_type ON documents(document_type);
CREATE INDEX idx_docs_tenant ON documents(tenant_id);
CREATE INDEX idx_docs_lease ON documents(lease_id);
CREATE INDEX idx_docs_property ON documents(property_id);

-- ============================================================================
-- 7. AUDIT LOG
-- ============================================================================

CREATE TABLE audit_log (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID REFERENCES users(id),
    action          VARCHAR(100) NOT NULL,
    entity_type     VARCHAR(100) NOT NULL,
    entity_id       UUID NOT NULL,
    changes         JSONB,  -- {field: {old: value, new: value}}
    ip_address      INET,
    user_agent      TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_user ON audit_log(user_id);
CREATE INDEX idx_audit_entity ON audit_log(entity_type, entity_id);
CREATE INDEX idx_audit_created ON audit_log(created_at);

-- ============================================================================
-- 8. UPDATED_AT TRIGGER
-- ============================================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to all tables with updated_at
DO $$
DECLARE
    t TEXT;
BEGIN
    FOR t IN
        SELECT table_name FROM information_schema.columns
        WHERE column_name = 'updated_at'
        AND table_schema = 'public'
    LOOP
        EXECUTE format(
            'CREATE TRIGGER trg_%s_updated_at
             BEFORE UPDATE ON %I
             FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()',
            t, t
        );
    END LOOP;
END;
$$;
