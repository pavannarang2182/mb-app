-- ============================================================================
-- Seed: Chart of Accounts for Property Management (Canadian)
-- Standard double-entry accounts for rental property operations
-- ============================================================================

-- ASSETS (1000-1999)
INSERT INTO chart_of_accounts (account_code, name, account_type, normal_balance, is_system, description) VALUES
('1000', 'Operating Bank Account',        'asset',    'debit', true, 'Primary operating bank account'),
('1010', 'Trust Bank Account',            'asset',    'debit', true, 'Tenant deposits and trust funds'),
('1100', 'Accounts Receivable - Tenants', 'asset',    'debit', true, 'Outstanding tenant balances'),
('1110', 'Accounts Receivable - Other',   'asset',    'debit', false, 'Other receivables'),
('1200', 'Prepaid Expenses',              'asset',    'debit', false, 'Insurance, taxes paid in advance'),
('1300', 'Security Deposits Held',        'asset',    'debit', true, 'Deposits held in trust');

-- LIABILITIES (2000-2999)
INSERT INTO chart_of_accounts (account_code, name, account_type, normal_balance, is_system, description) VALUES
('2000', 'Accounts Payable',               'liability', 'credit', true, 'Vendor invoices and bills'),
('2010', 'Accounts Payable - Owners',      'liability', 'credit', true, 'Amounts owed to property owners'),
('2100', 'Tenant Deposits Liability',      'liability', 'credit', true, 'Last month rent deposits held'),
('2200', 'HST Collected',                  'liability', 'credit', true, 'HST collected on commercial leases'),
('2210', 'HST Paid on Purchases (ITC)',    'liability', 'debit',  true, 'Input Tax Credits for HST paid'),
('2300', 'Prepaid Rent',                   'liability', 'credit', true, 'Rent received in advance'),
('2400', 'Accrued Liabilities',            'liability', 'credit', false, 'Accrued but unpaid expenses');

-- EQUITY (3000-3999)
INSERT INTO chart_of_accounts (account_code, name, account_type, normal_balance, is_system, description) VALUES
('3000', 'Owner Equity',           'equity', 'credit', true, 'Owner contributed capital'),
('3100', 'Retained Earnings',      'equity', 'credit', true, 'Accumulated net income');

-- REVENUE (4000-4999)
INSERT INTO chart_of_accounts (account_code, name, account_type, normal_balance, is_system, description) VALUES
('4000', 'Rental Revenue - Residential',   'revenue', 'credit', true, 'Residential rent income'),
('4010', 'Rental Revenue - Commercial',    'revenue', 'credit', true, 'Commercial rent income'),
('4100', 'Late Fee Revenue',               'revenue', 'credit', true, 'Late payment fees'),
('4200', 'Parking Revenue',                'revenue', 'credit', false, 'Parking space income'),
('4300', 'Laundry Revenue',                'revenue', 'credit', false, 'Laundry facility income'),
('4400', 'CAM Recovery',                   'revenue', 'credit', false, 'Common area maintenance recovery'),
('4500', 'NSF Fee Revenue',                'revenue', 'credit', false, 'Non-sufficient funds fees'),
('4900', 'Other Revenue',                  'revenue', 'credit', false, 'Miscellaneous income');

-- EXPENSES (5000-5999)
INSERT INTO chart_of_accounts (account_code, name, account_type, normal_balance, is_system, description) VALUES
('5000', 'Management Fees',                'expense', 'debit', true, 'Property management fees'),
('5100', 'Repairs & Maintenance',          'expense', 'debit', true, 'General repairs and maintenance'),
('5110', 'Plumbing',                       'expense', 'debit', false, 'Plumbing repairs'),
('5120', 'Electrical',                     'expense', 'debit', false, 'Electrical repairs'),
('5130', 'HVAC',                           'expense', 'debit', false, 'Heating and cooling'),
('5140', 'Appliance Repair',               'expense', 'debit', false, 'Appliance service and repair'),
('5200', 'Utilities',                      'expense', 'debit', false, 'Water, gas, electric (landlord-paid)'),
('5300', 'Insurance',                      'expense', 'debit', false, 'Property insurance premiums'),
('5400', 'Property Tax',                   'expense', 'debit', false, 'Municipal property taxes'),
('5500', 'Legal & Professional',           'expense', 'debit', false, 'Legal fees, accounting, LTB filings'),
('5600', 'Landscaping & Snow Removal',     'expense', 'debit', false, 'Grounds maintenance'),
('5700', 'Cleaning & Janitorial',          'expense', 'debit', false, 'Cleaning services'),
('5800', 'Capital Expenditures',           'expense', 'debit', false, 'Major improvements and renovations'),
('5900', 'Bad Debt Expense',               'expense', 'debit', true, 'Uncollectable tenant balances'),
('5950', 'Bank Charges & Fees',            'expense', 'debit', false, 'Bank service charges');
