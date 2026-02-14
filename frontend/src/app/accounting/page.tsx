'use client';

import { useState } from 'react';
import { StatusBadge, getStatusVariant } from '@/components/common/StatusBadge';
import { PolarBear } from '@/components/common/PolarBear';

// ── Types ────────────────────────────────────────────────────────────────────

type Tab = 'overview' | 'journal_entries' | 'payments' | 'disbursements';

interface Payment {
  id: number;
  tenant: string;
  amount: number;
  date: string;
  method: string;
  reference: string;
  status: string;
}

interface JournalEntry {
  id: number;
  date: string;
  entryNumber: string;
  description: string;
  debits: number;
  credits: number;
  status: string;
}

interface Disbursement {
  id: number;
  period: string;
  owner: string;
  property: string;
  grossRent: number;
  mgmtFee: number;
  netAmount: number;
  status: string;
}

// ── Demo Data ────────────────────────────────────────────────────────────────

const DEMO_PAYMENTS: Payment[] = [
  {
    id: 1,
    tenant: 'Sarah Chen',
    amount: 1850,
    date: '2026-02-01',
    method: 'e_transfer',
    reference: 'ET-20260201-001',
    status: 'completed',
  },
  {
    id: 2,
    tenant: 'James Wilson',
    amount: 2100,
    date: '2026-02-01',
    method: 'cheque',
    reference: 'CHQ-4582',
    status: 'completed',
  },
  {
    id: 3,
    tenant: 'Priya Patel',
    amount: 4500,
    date: '2026-02-03',
    method: 'e_transfer',
    reference: 'ET-20260203-003',
    status: 'completed',
  },
  {
    id: 4,
    tenant: 'Marcus Johnson',
    amount: 1650,
    date: '2026-02-05',
    method: 'pad',
    reference: 'PAD-20260205-004',
    status: 'pending',
  },
  {
    id: 5,
    tenant: 'Emily Rodriguez',
    amount: 1375,
    date: '2026-02-01',
    method: 'cheque',
    reference: 'CHQ-4601',
    status: 'nsf',
  },
];

const DEMO_JOURNAL_ENTRIES: JournalEntry[] = [
  {
    id: 1,
    date: '2026-02-01',
    entryNumber: 'JE-2026-0042',
    description: 'February rent receivable - Bayview Towers',
    debits: 82400,
    credits: 82400,
    status: 'posted',
  },
  {
    id: 2,
    date: '2026-02-01',
    entryNumber: 'JE-2026-0043',
    description: 'February rent receivable - Harbour Landing',
    debits: 63750,
    credits: 63750,
    status: 'posted',
  },
  {
    id: 3,
    date: '2026-02-03',
    entryNumber: 'JE-2026-0044',
    description: 'Management fee accrual - January',
    debits: 9350,
    credits: 9350,
    status: 'draft',
  },
  {
    id: 4,
    date: '2026-02-05',
    entryNumber: 'JE-2026-0045',
    description: 'NSF reversal - Emily Rodriguez CHQ-4601',
    debits: 1375,
    credits: 1375,
    status: 'pending',
  },
];

const DEMO_DISBURSEMENTS: Disbursement[] = [
  {
    id: 1,
    period: 'January 2026',
    owner: 'Northland Properties Inc.',
    property: 'Bayview Towers',
    grossRent: 82400,
    mgmtFee: 4120,
    netAmount: 78280,
    status: 'completed',
  },
  {
    id: 2,
    period: 'January 2026',
    owner: 'Harbour Holdings Ltd.',
    property: 'Harbour Landing',
    grossRent: 63750,
    mgmtFee: 3188,
    netAmount: 60562,
    status: 'pending',
  },
];

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: 'CAD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

function formatCurrencyPrecise(value: number) {
  return new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: 'CAD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-CA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function methodLabel(method: string) {
  const labels: Record<string, string> = {
    e_transfer: 'e-Transfer',
    cheque: 'Cheque',
    pad: 'PAD',
    cash: 'Cash',
    eft: 'EFT',
  };
  return labels[method] || method;
}

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    completed: 'Completed',
    pending: 'Pending',
    nsf: 'NSF',
    posted: 'Posted',
    draft: 'Draft',
    reversed: 'Reversed',
    processed: 'Processed',
  };
  return labels[status] || status;
}

// ── Inline SVG Icons ─────────────────────────────────────────────────────────

function DollarIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
      <line x1="12" x2="12" y1="2" y2="22" />
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  );
}

function ReceivablesIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
      <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
      <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
      <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
    </svg>
  );
}

function TaxIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
      <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
      <path d="M13 5v2" />
      <path d="M13 17v2" />
      <path d="M13 11v2" />
    </svg>
  );
}

function TrendUpIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
      <polyline points="16 7 22 7 22 13" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <path d="m9 11 3 3L22 4" />
    </svg>
  );
}

// ── Metric Card ──────────────────────────────────────────────────────────────

function MetricCard({
  label,
  value,
  icon,
  accent,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  accent?: string;
}) {
  return (
    <div className="card flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-500">{label}</span>
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-50 text-gray-400">
          {icon}
        </div>
      </div>
      <span className={`text-2xl font-bold ${accent || 'text-gray-900'}`}>{value}</span>
    </div>
  );
}

// ── Trial Balance ────────────────────────────────────────────────────────────

function TrialBalanceSummary() {
  const accounts = [
    { group: 'Assets', debit: 245600, credit: 0 },
    { group: 'Liabilities', debit: 0, credit: 58200 },
    { group: 'Equity', debit: 0, credit: 44600 },
    { group: 'Revenue', debit: 0, credit: 187450 },
    { group: 'Expenses', debit: 44650, credit: 0 },
  ];

  const totalDebits = accounts.reduce((sum, a) => sum + a.debit, 0);
  const totalCredits = accounts.reduce((sum, a) => sum + a.credit, 0);
  const isBalanced = totalDebits === totalCredits;

  return (
    <div className="card flex flex-col">
      <h3 className="text-base font-semibold text-gray-900">Trial Balance Summary</h3>
      <p className="mt-0.5 text-xs text-gray-500">As of February 2026</p>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              <th className="pb-2">Account Group</th>
              <th className="pb-2 text-right">Debits</th>
              <th className="pb-2 text-right">Credits</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {accounts.map((account) => (
              <tr key={account.group}>
                <td className="py-2.5 font-medium text-gray-700">{account.group}</td>
                <td className="py-2.5 text-right tabular-nums text-gray-700">
                  {account.debit > 0 ? formatCurrency(account.debit) : '--'}
                </td>
                <td className="py-2.5 text-right tabular-nums text-gray-700">
                  {account.credit > 0 ? formatCurrency(account.credit) : '--'}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-gray-200">
              <td className="pt-3 font-semibold text-gray-900">Totals</td>
              <td className="pt-3 text-right font-semibold tabular-nums text-gray-900">
                {formatCurrency(totalDebits)}
              </td>
              <td className="pt-3 text-right font-semibold tabular-nums text-gray-900">
                {formatCurrency(totalCredits)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-emerald-50 px-3 py-2.5">
        {isBalanced ? (
          <>
            <div className="text-emerald-600">
              <CheckIcon />
            </div>
            <span className="text-sm font-semibold text-emerald-700">Balanced</span>
          </>
        ) : (
          <span className="text-sm font-semibold text-red-700">Out of Balance</span>
        )}
      </div>
    </div>
  );
}

// ── Recent Payments List (Overview) ──────────────────────────────────────────

function RecentPaymentsList() {
  return (
    <div className="card flex flex-col">
      <h3 className="text-base font-semibold text-gray-900">Recent Payments</h3>
      <p className="mt-0.5 text-xs text-gray-500">Last 5 transactions</p>

      <ul className="mt-4 divide-y divide-gray-50">
        {DEMO_PAYMENTS.map((payment) => (
          <li key={payment.id} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium text-gray-900 truncate">{payment.tenant}</span>
                <StatusBadge
                  label={statusLabel(payment.status)}
                  variant={getStatusVariant(payment.status)}
                />
              </div>
              <div className="mt-0.5 flex items-center gap-2 text-xs text-gray-500">
                <span>{formatDate(payment.date)}</span>
                <span className="text-gray-300">|</span>
                <span>{methodLabel(payment.method)}</span>
              </div>
            </div>
            <span
              className={`shrink-0 font-semibold tabular-nums ${
                payment.status === 'nsf' ? 'text-red-600' : 'text-emerald-700'
              }`}
            >
              {payment.status === 'nsf' ? '-' : '+'}{formatCurrencyPrecise(payment.amount)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── Tab Content: Overview ────────────────────────────────────────────────────

function OverviewTab() {
  return (
    <div className="space-y-6">
      {/* Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Total Revenue (YTD)"
          value={formatCurrency(187450)}
          icon={<DollarIcon />}
          accent="text-emerald-700"
        />
        <MetricCard
          label="Outstanding Receivables"
          value={formatCurrency(14250)}
          icon={<ReceivablesIcon />}
          accent="text-red-600"
        />
        <MetricCard
          label="HST Collected"
          value={formatCurrency(2925)}
          icon={<TaxIcon />}
        />
        <MetricCard
          label="Net Operating Income"
          value={formatCurrency(142800)}
          icon={<TrendUpIcon />}
          accent="text-emerald-700"
        />
      </div>

      {/* Two-column: Payments + Trial Balance */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <RecentPaymentsList />
        <TrialBalanceSummary />
      </div>
    </div>
  );
}

// ── Tab Content: Journal Entries ──────────────────────────────────────────────

function JournalEntriesTab() {
  return (
    <div className="card overflow-hidden p-0">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50/60 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Entry #</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3 text-right">Debits</th>
              <th className="px-4 py-3 text-right">Credits</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {DEMO_JOURNAL_ENTRIES.map((entry) => (
              <tr key={entry.id} className="transition-colors hover:bg-gray-50/50">
                <td className="px-4 py-3 text-gray-700">{formatDate(entry.date)}</td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center rounded bg-gray-100 px-2 py-0.5 text-xs font-mono font-medium text-gray-700">
                    {entry.entryNumber}
                  </span>
                </td>
                <td className="px-4 py-3 font-medium text-gray-900">{entry.description}</td>
                <td className="px-4 py-3 text-right font-medium tabular-nums text-gray-900">
                  {formatCurrencyPrecise(entry.debits)}
                </td>
                <td className="px-4 py-3 text-right font-medium tabular-nums text-gray-900">
                  {formatCurrencyPrecise(entry.credits)}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge
                    label={statusLabel(entry.status)}
                    variant={getStatusVariant(entry.status)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Tab Content: Payments ────────────────────────────────────────────────────

function PaymentsTab() {
  return (
    <div className="card overflow-hidden p-0">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50/60 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Tenant</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3">Method</th>
              <th className="px-4 py-3">Reference</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {DEMO_PAYMENTS.map((payment) => (
              <tr key={payment.id} className="transition-colors hover:bg-gray-50/50">
                <td className="px-4 py-3 text-gray-700">{formatDate(payment.date)}</td>
                <td className="px-4 py-3 font-medium text-gray-900">{payment.tenant}</td>
                <td className={`px-4 py-3 text-right font-medium tabular-nums ${
                  payment.status === 'nsf' ? 'text-red-600' : 'text-emerald-700'
                }`}>
                  {formatCurrencyPrecise(payment.amount)}
                </td>
                <td className="px-4 py-3 text-gray-700">{methodLabel(payment.method)}</td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center rounded bg-gray-100 px-2 py-0.5 text-xs font-mono font-medium text-gray-700">
                    {payment.reference}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge
                    label={statusLabel(payment.status)}
                    variant={getStatusVariant(payment.status)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Tab Content: Disbursements ───────────────────────────────────────────────

function DisbursementsTab() {
  return (
    <div className="card overflow-hidden p-0">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50/60 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              <th className="px-4 py-3">Period</th>
              <th className="px-4 py-3">Owner</th>
              <th className="px-4 py-3">Property</th>
              <th className="px-4 py-3 text-right">Gross Rent</th>
              <th className="px-4 py-3 text-right">Mgmt Fee</th>
              <th className="px-4 py-3 text-right">Net Amount</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {DEMO_DISBURSEMENTS.map((d) => (
              <tr key={d.id} className="transition-colors hover:bg-gray-50/50">
                <td className="px-4 py-3 text-gray-700">{d.period}</td>
                <td className="px-4 py-3 font-medium text-gray-900">{d.owner}</td>
                <td className="px-4 py-3 text-gray-700">{d.property}</td>
                <td className="px-4 py-3 text-right font-medium tabular-nums text-emerald-700">
                  {formatCurrencyPrecise(d.grossRent)}
                </td>
                <td className="px-4 py-3 text-right font-medium tabular-nums text-red-600">
                  -{formatCurrencyPrecise(d.mgmtFee)}
                </td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums text-gray-900">
                  {formatCurrencyPrecise(d.netAmount)}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge
                    label={statusLabel(d.status)}
                    variant={getStatusVariant(d.status)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Tab Configuration ────────────────────────────────────────────────────────

const TABS: { key: Tab; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'journal_entries', label: 'Journal Entries' },
  { key: 'payments', label: 'Payments' },
  { key: 'disbursements', label: 'Disbursements' },
];

// ── Page ─────────────────────────────────────────────────────────────────────

export default function AccountingPage() {
  const [activeTab, setActiveTab] = useState<Tab>('overview');

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Accounting</h1>
          <p className="mt-1 text-sm text-gray-500">
            Keeping your books colder than the Arctic... and twice as balanced
          </p>
        </div>
        <PolarBear mood="working" size="sm" />
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex gap-6" aria-label="Accounting tabs">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`whitespace-nowrap border-b-2 px-1 py-3 text-sm font-medium transition-colors ${
                activeTab === tab.key
                  ? 'border-brand-500 text-brand-600'
                  : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && <OverviewTab />}
      {activeTab === 'journal_entries' && <JournalEntriesTab />}
      {activeTab === 'payments' && <PaymentsTab />}
      {activeTab === 'disbursements' && <DisbursementsTab />}

      {/* Bear empty state fallback (shown if no data existed) */}
      {activeTab !== 'overview' && false && (
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <PolarBear mood="working" size="lg" message="Crunching numbers like salmon bones..." />
          <div className="mt-6">
            <h3 className="text-lg font-semibold text-gray-900">No entries yet</h3>
            <p className="mt-1 text-sm text-gray-500">
              Transactions will appear here once recorded.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
