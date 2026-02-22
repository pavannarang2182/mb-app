'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { StatusBadge, getStatusVariant } from '@/components/common/StatusBadge';

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', minimumFractionDigits: 0 }).format(value);
}

function typeLabel(type: string) {
  const labels: Record<string, string> = { residential_multi_family: 'Residential', commercial: 'Commercial', mixed_use: 'Mixed Use' };
  return labels[type] || type;
}

export default function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [property, setProperty] = useState<any>(null);
  const [units, setUnits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const [propRes, unitsRes] = await Promise.all([
          api.properties.get(id),
          api.properties.units.list(id),
        ]);
        setProperty(propRes.data);
        setUnits(unitsRes.data || []);
      } catch (err: any) {
        setError(err.message || 'Failed to load property');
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
          <Link href="/properties" className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50">&larr; Back</Link>
        </div>
        <div className="card flex items-center justify-center py-16">
          <div className="text-gray-400">Loading property...</div>
        </div>
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/properties" className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50">&larr; Back</Link>
        </div>
        <div className="card flex flex-col items-center py-16 text-center">
          <h3 className="text-lg font-semibold text-gray-900">Property not found</h3>
          <p className="mt-1 text-sm text-gray-500">{error || 'The property you are looking for does not exist.'}</p>
        </div>
      </div>
    );
  }

  const address = [property.address_street, property.address_city, property.address_province, property.address_postal_code].filter(Boolean).join(', ');
  const occupiedCount = units.filter((u: any) => u.status === 'occupied').length;
  const vacantCount = units.filter((u: any) => u.status === 'vacant').length;
  const occupancyRate = units.length > 0 ? Math.round((occupiedCount / units.length) * 100) : 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/properties" className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50">&larr; Back</Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{property.name}</h1>
            <p className="text-sm text-gray-500">{address}</p>
          </div>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${property.property_type === 'commercial' ? 'bg-purple-50 text-purple-700' : property.property_type === 'mixed_use' ? 'bg-amber-50 text-amber-700' : 'bg-sky-50 text-sky-700'}`}>
          {typeLabel(property.property_type)}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="card text-center">
          <div className="text-2xl font-bold text-gray-900">{units.length}</div>
          <div className="text-sm text-gray-500">Total Units</div>
        </div>
        <div className="card text-center">
          <div className="text-2xl font-bold text-emerald-600">{occupiedCount}</div>
          <div className="text-sm text-gray-500">Occupied</div>
        </div>
        <div className="card text-center">
          <div className="text-2xl font-bold text-amber-600">{vacantCount}</div>
          <div className="text-sm text-gray-500">Vacant</div>
        </div>
        <div className="card text-center">
          <div className="text-2xl font-bold text-sky-600">{occupancyRate}%</div>
          <div className="text-sm text-gray-500">Occupancy</div>
        </div>
      </div>

      <div className="card">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Property Details</h2>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div><span className="text-gray-500">Year Built:</span> <span className="ml-2 font-medium text-gray-900">{property.year_built || 'N/A'}</span></div>
          <div><span className="text-gray-500">Square Footage:</span> <span className="ml-2 font-medium text-gray-900">{property.square_footage ? `${Number(property.square_footage).toLocaleString()} sq ft` : 'N/A'}</span></div>
          <div><span className="text-gray-500">HST Registered:</span> <span className="ml-2 font-medium text-gray-900">{property.is_hst_registered ? 'Yes' : 'No'}</span></div>
          <div><span className="text-gray-500">HST Number:</span> <span className="ml-2 font-medium text-gray-900">{property.hst_number || 'N/A'}</span></div>
        </div>
      </div>

      <div className="card overflow-hidden p-0">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <h2 className="text-base font-semibold text-gray-900">Units ({units.length})</h2>
        </div>
        {units.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-gray-500">No units added yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/60 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  <th className="px-4 py-3">Unit</th>
                  <th className="px-4 py-3">Floor</th>
                  <th className="px-4 py-3">Beds/Baths</th>
                  <th className="px-4 py-3">Sq Ft</th>
                  <th className="px-4 py-3 text-right">Market Rent</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {units.map((unit: any) => (
                  <tr key={unit.id} className="hover:bg-gray-50/50">
                    <td className="px-4 py-3 font-medium text-gray-900">{unit.unit_number}</td>
                    <td className="px-4 py-3 text-gray-600">{unit.floor || '-'}</td>
                    <td className="px-4 py-3 text-gray-600">{unit.bedrooms ?? '-'} / {unit.bathrooms ?? '-'}</td>
                    <td className="px-4 py-3 text-gray-600">{unit.square_footage ? Number(unit.square_footage).toLocaleString() : '-'}</td>
                    <td className="px-4 py-3 text-right font-medium text-gray-900">{unit.market_rent ? formatCurrency(Number(unit.market_rent)) : '-'}</td>
                    <td className="px-4 py-3">
                      <StatusBadge label={unit.status} variant={getStatusVariant(unit.status === 'occupied' ? 'active' : unit.status === 'vacant' ? 'prospect' : unit.status)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
