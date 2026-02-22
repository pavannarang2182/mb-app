'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { StatusBadge, getStatusVariant } from '@/components/common/StatusBadge';
import { PolarBear } from '@/components/common/PolarBear';

// -- Demo data ----------------------------------------------------------------

interface Tenant {
  id: number;
  name: string;
  email: string;
  phone: string;
  unit_number: string | null;
  property_name: string | null;
  status: string;
  lease_end: string | null;
  monthly_rent: number | null;
  outstanding_balance: number | null;
}

const DEMO_TENANTS: Tenant[] = [
  {
    id: 1,
    name: 'Sarah Chen',
    email: 'sarah.chen@email.com',
    phone: '(416) 555-0142',
    unit_number: '305',
    property_name: 'Bayview Towers',
    status: 'active',
    lease_end: '2026-08-31',
    monthly_rent: 1850,
    outstanding_balance: 0,
  },
  {
    id: 2,
    name: 'James Wilson',
    email: 'james.wilson@email.com',
    phone: '(416) 555-0287',
    unit_number: '1204',
    property_name: 'Bayview Towers',
    status: 'active',
    lease_end: '2026-11-30',
    monthly_rent: 2100,
    outstanding_balance: 2100,
  },
  {
    id: 3,
    name: 'Priya Patel',
    email: 'priya.patel@email.com',
    phone: '(416) 555-0391',
    unit_number: 'G01',
    property_name: 'Harbour Landing',
    status: 'active',
    lease_end: '2027-03-31',
    monthly_rent: 4500,
    outstanding_balance: 0,
  },
  {
    id: 4,
    name: 'Marcus Johnson',
    email: 'marcus.j@email.com',
    phone: '(416) 555-0564',
    unit_number: '712',
    property_name: 'King West Lofts',
    status: 'notice_given',
    lease_end: '2026-04-30',
    monthly_rent: 1650,
    outstanding_balance: 0,
  },
  {
    id: 5,
    name: 'Emily Rodriguez',
    email: 'emily.rod@email.com',
    phone: '(647) 555-0823',
    unit_number: null,
    property_name: null,
    status: 'prospect',
    lease_end: null,
    monthly_rent: null,
    outstanding_balance: null,
  },
];

// -- Helpers ------------------------------------------------------------------

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: 'CAD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    active: 'Active',
    prospect: 'Prospect',
    notice_given: 'Notice Given',
    moved_out: 'Moved Out',
    applicant: 'Applicant',
  };
  return labels[status] || status;
}

/** Deterministic colour from initials so the same name always gets the same hue. */
const AVATAR_COLORS = [
  'bg-blue-500',
  'bg-emerald-500',
  'bg-amber-500',
  'bg-rose-500',
  'bg-violet-500',
  'bg-cyan-500',
  'bg-fuchsia-500',
  'bg-teal-500',
  'bg-orange-500',
  'bg-indigo-500',
];

function getAvatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function getInitials(name: string) {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

// -- Inline SVG icons ---------------------------------------------------------

function PlusIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-gray-400">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function UsersIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-gray-400">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function CheckCircleIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-gray-400">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <path d="m9 11 3 3L22 4" />
    </svg>
  );
}

function DollarIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-gray-400">
      <line x1="12" x2="12" y1="2" y2="22" />
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-gray-400">
      <path d="M18 8L22 12L18 16" />
      <path d="M2 12h20" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

// -- Empty State --------------------------------------------------------------

function EmptyState() {
  return (
    <div className="card flex flex-col items-center justify-center py-16 text-center">
      <PolarBear mood="waving" size="lg" message="No tenants yet. Time to fill those igloos!" />
      <div className="mt-6">
        <h3 className="text-lg font-semibold text-gray-900">No tenants found</h3>
        <p className="mt-1 text-sm text-gray-500">
          Add your first tenant to start managing your community.
        </p>
      </div>
      <Link href="/tenants/create" className="btn-primary mt-6 gap-2">
        <PlusIcon />
        Add Your First Tenant
      </Link>
    </div>
  );
}

// -- Page ---------------------------------------------------------------------

export default function TenantsPage() {
  const [tenants, setTenants] = useState<Tenant[]>(DEMO_TENANTS);

  useEffect(() => {
    async function fetchTenants() {
      try {
        const res = await api.tenants.list();
        if (res.data && res.data.length > 0) {
          setTenants(res.data.map((t: any) => ({
            id: t.id,
            name: `${t.first_name} ${t.last_name}`,
            email: t.email,
            phone: t.phone || '',
            unit_number: t.unit_number || null,
            property_name: t.property_name || null,
            status: t.status,
            lease_end: t.lease_end || null,
            monthly_rent: t.monthly_rent ? Number(t.monthly_rent) : null,
            outstanding_balance: t.outstanding_balance ? Number(t.outstanding_balance) : null,
          })));
        }
      } catch { /* keep demo data */ }
    }
    fetchTenants();
  }, []);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Filtered tenants
  const filtered = useMemo(() => {
    return tenants.filter((t) => {
      const matchesSearch =
        search.trim() === '' ||
        t.name.toLowerCase().includes(search.toLowerCase()) ||
        t.email.toLowerCase().includes(search.toLowerCase()) ||
        (t.unit_number && t.unit_number.toLowerCase().includes(search.toLowerCase())) ||
        (t.property_name && t.property_name.toLowerCase().includes(search.toLowerCase()));

      const matchesStatus = statusFilter === 'all' || t.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [tenants, search, statusFilter]);

  // Summary stats
  const totalTenants = tenants.length;
  const activeTenants = tenants.filter((t) => t.status === 'active').length;
  const totalOutstanding = tenants.reduce((sum, t) => sum + (t.outstanding_balance || 0), 0);
  const upcomingMoveOuts = tenants.filter((t) => t.status === 'notice_given').length;

  // Unique statuses for filter dropdown
  const statuses = Array.from(new Set(tenants.map((t) => t.status)));

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tenants</h1>
          <p className="mt-1 text-sm text-gray-500">
            Every bear... tenant deserves a warm den
          </p>
        </div>
        <Link href="/tenants/create" className="btn-primary gap-2">
          <PlusIcon />
          Add Tenant
        </Link>
      </div>

      {/* Summary Stats */}
      <div className="card flex flex-wrap items-center gap-6 text-sm">
        <div className="flex items-center gap-2">
          <UsersIcon />
          <div>
            <span className="text-gray-500">Total Tenants</span>
            <span className="ml-2 font-semibold text-gray-900">{totalTenants}</span>
          </div>
        </div>
        <div className="h-4 w-px bg-gray-200" />
        <div className="flex items-center gap-2">
          <CheckCircleIcon />
          <div>
            <span className="text-gray-500">Active</span>
            <span className="ml-2 font-semibold text-gray-900">{activeTenants}</span>
          </div>
        </div>
        <div className="h-4 w-px bg-gray-200" />
        <div className="flex items-center gap-2">
          <DollarIcon />
          <div>
            <span className="text-gray-500">Outstanding Balance</span>
            <span className={`ml-2 font-semibold ${totalOutstanding > 0 ? 'text-red-600' : 'text-gray-900'}`}>
              {formatCurrency(totalOutstanding)}
            </span>
          </div>
        </div>
        <div className="h-4 w-px bg-gray-200" />
        <div className="flex items-center gap-2">
          <ArrowRightIcon />
          <div>
            <span className="text-gray-500">Upcoming Move-outs</span>
            <span className="ml-2 font-semibold text-gray-900">{upcomingMoveOuts}</span>
          </div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="card flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
        <div className="relative flex-1">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
            <SearchIcon />
          </div>
          <input
            type="text"
            placeholder="Search by name, email, unit, or property..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-10 pr-4 text-sm text-gray-900 placeholder-gray-400 outline-none transition-colors focus:border-sky-300 focus:ring-2 focus:ring-sky-100"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none transition-colors focus:border-sky-300 focus:ring-2 focus:ring-sky-100"
        >
          <option value="all">All Statuses</option>
          {statuses.map((s) => (
            <option key={s} value={s}>
              {statusLabel(s)}
            </option>
          ))}
        </select>
      </div>

      {/* Tenant Table or Empty State */}
      {filtered.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/60 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Unit</th>
                  <th className="px-4 py-3">Property</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Lease End</th>
                  <th className="px-4 py-3 text-right">Monthly Rent</th>
                  <th className="px-4 py-3 text-right">Balance</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((tenant) => (
                  <tr key={tenant.id} className="transition-colors hover:bg-gray-50/50">
                    {/* Name + Avatar */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white ${getAvatarColor(tenant.name)}`}
                        >
                          {getInitials(tenant.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-gray-900 truncate">{tenant.name}</div>
                          <div className="text-xs text-gray-500 truncate">{tenant.email}</div>
                        </div>
                      </div>
                    </td>

                    {/* Unit */}
                    <td className="px-4 py-3 text-gray-700">
                      {tenant.unit_number ? (
                        <span className="inline-flex items-center rounded bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">
                          {tenant.unit_number}
                        </span>
                      ) : (
                        <span className="text-gray-400">N/A</span>
                      )}
                    </td>

                    {/* Property */}
                    <td className="px-4 py-3 text-gray-700">
                      {tenant.property_name || <span className="text-gray-400">N/A</span>}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={statusLabel(tenant.status)}
                        variant={getStatusVariant(tenant.status)}
                      />
                    </td>

                    {/* Lease End */}
                    <td className="px-4 py-3 text-gray-700">
                      {tenant.lease_end ? (
                        new Date(tenant.lease_end).toLocaleDateString('en-CA', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })
                      ) : (
                        <span className="text-gray-400">N/A</span>
                      )}
                    </td>

                    {/* Monthly Rent */}
                    <td className="px-4 py-3 text-right font-medium text-gray-900">
                      {tenant.monthly_rent != null ? (
                        formatCurrency(tenant.monthly_rent)
                      ) : (
                        <span className="text-gray-400">N/A</span>
                      )}
                    </td>

                    {/* Balance */}
                    <td className="px-4 py-3 text-right">
                      {tenant.outstanding_balance != null ? (
                        <span
                          className={`font-medium ${
                            tenant.outstanding_balance > 0 ? 'text-red-600' : 'text-gray-900'
                          }`}
                        >
                          {formatCurrency(tenant.outstanding_balance)}
                        </span>
                      ) : (
                        <span className="text-gray-400">N/A</span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3 text-right">
                      <Link href={`/tenants/${tenant.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50 hover:text-gray-900">
                        <EyeIcon />
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
