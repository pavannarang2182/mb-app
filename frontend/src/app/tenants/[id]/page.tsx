'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { StatusBadge, getStatusVariant } from '@/components/common/StatusBadge';

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', minimumFractionDigits: 0 }).format(value);
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric' });
}

function statusLabel(status: string) {
  const labels: Record<string, string> = { active: 'Active', prospect: 'Prospect', applicant: 'Applicant', approved: 'Approved', notice_given: 'Notice Given', moved_out: 'Moved Out', evicted: 'Evicted' };
  return labels[status] || status;
}

export default function TenantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [tenant, setTenant] = useState<any>(null);
  const [leases, setLeases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const res = await api.tenants.get(id);
        setTenant(res.data);
        if (res.data.leases) {
          setLeases(res.data.leases);
        } else {
          try {
            const leasesRes = await api.tenants.leases(id);
            setLeases(leasesRes.data || []);
          } catch { /* leases may not be available */ }
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load tenant');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/tenants" className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50">&larr; Back</Link>
        </div>
        <div className="card flex items-center justify-center py-16"><div className="text-gray-400">Loading tenant...</div></div>
      </div>
    );
  }

  if (error || !tenant) {
    return (
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/tenants" className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50">&larr; Back</Link>
        </div>
        <div className="card flex flex-col items-center py-16 text-center">
          <h3 className="text-lg font-semibold text-gray-900">Tenant not found</h3>
          <p className="mt-1 text-sm text-gray-500">{error || 'This tenant does not exist.'}</p>
        </div>
      </div>
    );
  }

  const initials = `${(tenant.first_name || '')[0] || ''}${(tenant.last_name || '')[0] || ''}`.toUpperCase();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/tenants" className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50">&larr; Back</Link>
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-500 text-sm font-semibold text-white">{initials}</div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{tenant.first_name} {tenant.last_name}</h1>
            <StatusBadge label={statusLabel(tenant.status)} variant={getStatusVariant(tenant.status)} />
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Contact Information</h2>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div><span className="text-gray-500">Email:</span> <span className="ml-2 font-medium text-gray-900">{tenant.email}</span></div>
          <div><span className="text-gray-500">Phone:</span> <span className="ml-2 font-medium text-gray-900">{tenant.phone || 'N/A'}</span></div>
          <div><span className="text-gray-500">Date of Birth:</span> <span className="ml-2 font-medium text-gray-900">{tenant.date_of_birth ? formatDate(tenant.date_of_birth) : 'N/A'}</span></div>
          <div><span className="text-gray-500">Employer:</span> <span className="ml-2 font-medium text-gray-900">{tenant.employer || 'N/A'}</span></div>
          <div><span className="text-gray-500">Annual Income:</span> <span className="ml-2 font-medium text-gray-900">{tenant.annual_income ? formatCurrency(Number(tenant.annual_income)) : 'N/A'}</span></div>
          <div><span className="text-gray-500">Credit Score:</span> <span className="ml-2 font-medium text-gray-900">{tenant.credit_score || 'N/A'}</span></div>
        </div>
      </div>

      {(tenant.emergency_contact_name || tenant.emergency_contact_phone) && (
        <div className="card">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Emergency Contact</h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div><span className="text-gray-500">Name:</span> <span className="ml-2 font-medium text-gray-900">{tenant.emergency_contact_name || 'N/A'}</span></div>
            <div><span className="text-gray-500">Phone:</span> <span className="ml-2 font-medium text-gray-900">{tenant.emergency_contact_phone || 'N/A'}</span></div>
          </div>
        </div>
      )}

      <div className="card overflow-hidden p-0">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <h2 className="text-base font-semibold text-gray-900">Leases ({leases.length})</h2>
          <Link href="/leases/create" className="rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-700 hover:bg-sky-100">+ New Lease</Link>
        </div>
        {leases.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-gray-500">No leases found for this tenant.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/60 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  <th className="px-4 py-3">Unit</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Term</th>
                  <th className="px-4 py-3 text-right">Rent</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {leases.map((lease: any) => (
                  <tr key={lease.id} className="hover:bg-gray-50/50">
                    <td className="px-4 py-3 font-medium text-gray-900">{lease.unit_number || lease.unit_id || 'N/A'}</td>
                    <td className="px-4 py-3 text-gray-600">{lease.lease_type}</td>
                    <td className="px-4 py-3 text-gray-600">{lease.start_date ? formatDate(lease.start_date) : 'N/A'} - {lease.end_date ? formatDate(lease.end_date) : 'N/A'}</td>
                    <td className="px-4 py-3 text-right font-medium text-gray-900">{lease.monthly_rent ? formatCurrency(Number(lease.monthly_rent)) : 'N/A'}</td>
                    <td className="px-4 py-3"><StatusBadge label={lease.status} variant={getStatusVariant(lease.status)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {tenant.balance !== undefined && (
        <div className="card">
          <h2 className="text-base font-semibold text-gray-900 mb-2">Outstanding Balance</h2>
          <div className={`text-2xl font-bold ${Number(tenant.balance) > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
            {formatCurrency(Number(tenant.balance || 0))}
          </div>
        </div>
      )}
    </div>
  );
}
