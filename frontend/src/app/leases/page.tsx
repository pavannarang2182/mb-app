'use client';

import { useState } from 'react';
import Link from 'next/link';
import { StatusBadge, getStatusVariant } from '@/components/common/StatusBadge';
import { PolarBear } from '@/components/common/PolarBear';

const DEMO_LEASES = [
  { id: '1', tenant: 'Sarah Chen', unit: '305', property: 'Bayview Towers', type: 'residential', status: 'active', start: '2026-02-01', end: '2027-01-31', rent: 1850, deposit: 1850, tax: 'exempt' },
  { id: '2', tenant: 'Acme Corp', unit: 'G01', property: 'Harbour Landing', type: 'commercial', status: 'active', start: '2025-06-01', end: '2028-05-31', rent: 4500, deposit: 0, tax: 'hst' },
  { id: '3', tenant: 'James Wilson', unit: '1204', property: 'Bayview Towers', type: 'residential', status: 'active', start: '2025-09-01', end: '2026-08-31', rent: 2100, deposit: 2100, tax: 'exempt' },
  { id: '4', tenant: 'Priya Patel', unit: '208', property: 'Harbour Landing', type: 'residential', status: 'expired', start: '2024-03-01', end: '2025-02-28', rent: 1650, deposit: 1650, tax: 'exempt' },
  { id: '5', tenant: 'Marcus Johnson', unit: '712', property: 'King West Lofts', type: 'residential', status: 'terminated', start: '2025-01-01', end: '2025-12-31', rent: 1650, deposit: 1650, tax: 'exempt' },
];

export default function LeasesPage() {
  const [filter, setFilter] = useState('all');

  const filtered = filter === 'all' ? DEMO_LEASES : DEMO_LEASES.filter(l => l.status === filter);

  const fmt = (n: number) => new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', minimumFractionDigits: 0 }).format(n);
  const fmtDate = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric' });

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Leases</h1>
          <p className="mt-1 text-sm text-gray-500">Track every den agreement from start to finish</p>
        </div>
        <Link href="/leases/create" className="btn-primary">+ New Lease</Link>
      </div>

      {/* Summary */}
      <div className="card flex items-center gap-8 text-sm">
        <div><span className="font-semibold text-gray-900">{DEMO_LEASES.length}</span> <span className="text-gray-500">Total</span></div>
        <div className="h-4 border-l border-gray-200" />
        <div><span className="font-semibold text-emerald-600">{DEMO_LEASES.filter(l=>l.status==='active').length}</span> <span className="text-gray-500">Active</span></div>
        <div className="h-4 border-l border-gray-200" />
        <div><span className="font-semibold text-amber-600">{DEMO_LEASES.filter(l=>l.type==='commercial').length}</span> <span className="text-gray-500">Commercial (HST)</span></div>
        <div className="h-4 border-l border-gray-200" />
        <div><span className="font-semibold text-sky-600">{fmt(DEMO_LEASES.filter(l=>l.status==='active').reduce((s,l)=>s+l.rent,0))}</span> <span className="text-gray-500">/mo active rent</span></div>
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        {['all','active','expired','terminated'].map(s => (
          <button key={s} onClick={() => setFilter(s)} className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${filter===s ? 'bg-sky-100 text-sky-700' : 'text-gray-500 hover:bg-gray-100'}`}>
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="card flex flex-col items-center py-16">
          <PolarBear mood="thinking" size="lg" message="No leases match that filter, eh?" />
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-gray-500">
                <th className="pb-3 pr-4 font-medium">Tenant</th>
                <th className="pb-3 pr-4 font-medium">Unit</th>
                <th className="pb-3 pr-4 font-medium">Type</th>
                <th className="pb-3 pr-4 font-medium">Term</th>
                <th className="pb-3 pr-4 font-medium">Rent</th>
                <th className="pb-3 pr-4 font-medium">Tax</th>
                <th className="pb-3 pr-4 font-medium">Deposit</th>
                <th className="pb-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(l => (
                <tr key={l.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                  <td className="py-3 pr-4 font-medium text-gray-900">{l.tenant}</td>
                  <td className="py-3 pr-4 text-gray-600">{l.unit} - {l.property}</td>
                  <td className="py-3 pr-4">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${l.type === 'commercial' ? 'bg-purple-50 text-purple-700' : 'bg-sky-50 text-sky-700'}`}>
                      {l.type}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-gray-600">{fmtDate(l.start)} - {fmtDate(l.end)}</td>
                  <td className="py-3 pr-4 font-medium text-gray-900">{fmt(l.rent)}/mo</td>
                  <td className="py-3 pr-4 text-gray-500">{l.tax === 'hst' ? '13% HST' : 'Exempt'}</td>
                  <td className="py-3 pr-4 text-gray-600">{fmt(l.deposit)}</td>
                  <td className="py-3"><StatusBadge label={l.status} variant={getStatusVariant(l.status)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
