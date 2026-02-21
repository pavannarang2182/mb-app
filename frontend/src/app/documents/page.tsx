'use client';

import { PolarBear } from '@/components/common/PolarBear';
import { StatusBadge } from '@/components/common/StatusBadge';

const TEMPLATES = [
  { id: '1', name: 'Ontario Standard Lease', type: 'ontario_standard_lease', desc: 'Mandatory residential lease form (April 2018+)', icon: '📋' },
  { id: '2', name: 'N1 - Rent Increase Notice', type: 'n1_notice', desc: '90-day notice required before rent increase', icon: '📈' },
  { id: '3', name: 'N4 - Non-Payment Notice', type: 'n4_notice', desc: '14-day notice to end tenancy for non-payment', icon: '⚠️' },
  { id: '4', name: 'N11 - Mutual Termination', type: 'n11_agreement', desc: 'Agreement to end tenancy by both parties', icon: '🤝' },
];

const RECENT_DOCS = [
  { id: '1', name: 'Standard Lease - Sarah Chen', type: 'ontario_standard_lease', tenant: 'Sarah Chen', unit: '305', date: '2026-02-01', status: 'signed' },
  { id: '2', name: 'N1 Notice - James Wilson', type: 'n1_notice', tenant: 'James Wilson', unit: '1204', date: '2026-01-15', status: 'sent' },
  { id: '3', name: 'Standard Lease - Acme Corp', type: 'ontario_standard_lease', tenant: 'Acme Corp', unit: 'G01', date: '2025-06-01', status: 'signed' },
  { id: '4', name: 'N4 Notice - Michael Brown', type: 'n4_notice', tenant: 'Michael Brown', unit: '712', date: '2025-12-10', status: 'sent' },
];

export default function DocumentsPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Documents</h1>
          <p className="mt-1 text-sm text-gray-500">Ontario-compliant templates - no bear paws required to sign</p>
        </div>
        <button className="btn-primary">+ Generate Document</button>
      </div>

      {/* Ontario Templates */}
      <div>
        <h2 className="mb-3 text-base font-semibold text-gray-900">Ontario Legal Templates</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TEMPLATES.map(t => (
            <button key={t.id} className="card-hover text-left transition-all hover:border-sky-300">
              <div className="mb-2 text-2xl">{t.icon}</div>
              <h3 className="text-sm font-semibold text-gray-900">{t.name}</h3>
              <p className="mt-1 text-xs text-gray-500">{t.desc}</p>
              <span className="mt-3 inline-block text-xs font-medium text-sky-600">Generate →</span>
            </button>
          ))}
        </div>
      </div>

      {/* Bear tip */}
      <div className="flex items-center gap-4 rounded-xl bg-gradient-to-r from-sky-50 to-blue-50 border border-sky-100 px-5 py-4">
        <PolarBear mood="working" size="sm" />
        <div>
          <p className="text-sm font-medium text-sky-900">Ontario compliance reminder</p>
          <p className="text-xs text-sky-700">All residential leases must use the Ontario Standard Lease form. N-series notices have strict delivery timelines - this bear keeps track so you don&apos;t have to!</p>
        </div>
      </div>

      {/* Recent Documents */}
      <div>
        <h2 className="mb-3 text-base font-semibold text-gray-900">Recent Documents</h2>
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-gray-500">
                <th className="pb-3 pr-4 font-medium">Document</th>
                <th className="pb-3 pr-4 font-medium">Tenant</th>
                <th className="pb-3 pr-4 font-medium">Unit</th>
                <th className="pb-3 pr-4 font-medium">Generated</th>
                <th className="pb-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {RECENT_DOCS.map(d => (
                <tr key={d.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                  <td className="py-3 pr-4">
                    <div className="font-medium text-gray-900">{d.name}</div>
                    <div className="text-xs text-gray-400">{d.type.replace(/_/g, ' ')}</div>
                  </td>
                  <td className="py-3 pr-4 text-gray-600">{d.tenant}</td>
                  <td className="py-3 pr-4 text-gray-600">{d.unit}</td>
                  <td className="py-3 pr-4 text-gray-600">{new Date(d.date + 'T00:00:00').toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                  <td className="py-3">
                    <StatusBadge label={d.status} variant={d.status === 'signed' ? 'success' : 'info'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
