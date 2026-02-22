'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

export default function CreateLeasePage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [tenants, setTenants] = useState<any[]>([]);
  const [properties, setProperties] = useState<any[]>([]);
  const [form, setForm] = useState({
    tenant_id: '',
    property_id: '',
    unit_id: '',
    lease_type: 'residential',
    start_date: '',
    end_date: '',
    monthly_rent: '',
    rent_due_day: '1',
    last_month_rent_deposit: '',
    tax_type: 'exempt',
  });

  useEffect(() => {
    async function loadData() {
      try {
        const [tRes, pRes] = await Promise.all([
          api.tenants.list(),
          api.properties.list(),
        ]);
        setTenants(tRes.data || []);
        setProperties(pRes.data || []);
      } catch { /* dropdowns will be empty */ }
    }
    loadData();
  }, []);

  function updateField(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.tenant_id) {
      setError('Please select a tenant');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const { tenant_id, ...leaseData } = form;
      await api.tenants.createLease(tenant_id, {
        ...leaseData,
        monthly_rent: parseFloat(leaseData.monthly_rent),
        rent_due_day: parseInt(leaseData.rent_due_day),
        last_month_rent_deposit: leaseData.last_month_rent_deposit ? parseFloat(leaseData.last_month_rent_deposit) : undefined,
      });
      router.push('/leases');
    } catch (err: any) {
      setError(err.message || 'Failed to create lease');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/leases" className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50">&larr; Back</Link>
        <h1 className="text-2xl font-bold text-gray-900">New Lease</h1>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="card space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Tenant *</label>
          <select value={form.tenant_id} onChange={(e) => updateField('tenant_id', e.target.value)} required
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-sky-300 focus:ring-2 focus:ring-sky-100">
            <option value="">Select tenant...</option>
            {tenants.map((t: any) => (
              <option key={t.id} value={t.id}>{t.first_name} {t.last_name}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Property *</label>
            <select value={form.property_id} onChange={(e) => updateField('property_id', e.target.value)} required
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-sky-300 focus:ring-2 focus:ring-sky-100">
              <option value="">Select property...</option>
              {properties.map((p: any) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Unit ID *</label>
            <input type="text" required value={form.unit_id} onChange={(e) => updateField('unit_id', e.target.value)}
              placeholder="Enter unit ID"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-sky-300 focus:ring-2 focus:ring-sky-100" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Lease Type *</label>
          <select value={form.lease_type} onChange={(e) => updateField('lease_type', e.target.value)}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-sky-300 focus:ring-2 focus:ring-sky-100">
            <option value="residential">Residential</option>
            <option value="commercial">Commercial</option>
          </select>
        </div>

        <div className="border-t border-gray-100 pt-4">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">Term</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Date *</label>
              <input type="date" required value={form.start_date} onChange={(e) => updateField('start_date', e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-sky-300 focus:ring-2 focus:ring-sky-100" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End Date *</label>
              <input type="date" required value={form.end_date} onChange={(e) => updateField('end_date', e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-sky-300 focus:ring-2 focus:ring-sky-100" />
            </div>
          </div>
        </div>

        <div className="border-t border-gray-100 pt-4">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">Financial</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Rent *</label>
              <input type="number" required step="0.01" value={form.monthly_rent} onChange={(e) => updateField('monthly_rent', e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-sky-300 focus:ring-2 focus:ring-sky-100" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Rent Due Day (1-28)</label>
              <input type="number" min="1" max="28" value={form.rent_due_day} onChange={(e) => updateField('rent_due_day', e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-sky-300 focus:ring-2 focus:ring-sky-100" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Last Month Rent Deposit</label>
              <input type="number" step="0.01" value={form.last_month_rent_deposit} onChange={(e) => updateField('last_month_rent_deposit', e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-sky-300 focus:ring-2 focus:ring-sky-100" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tax Type</label>
              <select value={form.tax_type} onChange={(e) => updateField('tax_type', e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-sky-300 focus:ring-2 focus:ring-sky-100">
                <option value="exempt">Exempt</option>
                <option value="hst">HST (13%)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
          <Link href="/leases" className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</Link>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Creating...' : 'Create Lease'}
          </button>
        </div>
      </form>
    </div>
  );
}
