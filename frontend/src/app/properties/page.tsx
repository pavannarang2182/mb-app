'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { StatusBadge, getStatusVariant } from '@/components/common/StatusBadge';
import { PolarBear } from '@/components/common/PolarBear';

// ── Demo data ────────────────────────────────────────────────────────────────

interface Property {
  id: number;
  name: string;
  address: string;
  type: string;
  totalUnits: number;
  occupiedUnits: number;
  vacantUnits: number;
  maintenanceUnits: number;
  monthlyRent: number;
}

const DEMO_PROPERTIES: Property[] = [
  {
    id: 1,
    name: 'Bayview Towers',
    address: '88 Bayview Ave, Toronto ON M4G 3A9',
    type: 'residential',
    totalUnits: 64,
    occupiedUnits: 58,
    vacantUnits: 4,
    maintenanceUnits: 2,
    monthlyRent: 82400,
  },
  {
    id: 2,
    name: 'Harbour Landing',
    address: '220 Queens Quay W, Toronto ON M5J 2P1',
    type: 'mixed_use',
    totalUnits: 48,
    occupiedUnits: 42,
    vacantUnits: 5,
    maintenanceUnits: 1,
    monthlyRent: 63750,
  },
  {
    id: 3,
    name: 'King West Lofts',
    address: '455 King St W, Toronto ON M5V 1K4',
    type: 'commercial',
    totalUnits: 36,
    occupiedUnits: 31,
    vacantUnits: 3,
    maintenanceUnits: 2,
    monthlyRent: 41300,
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

function typeLabel(type: string) {
  const labels: Record<string, string> = {
    residential: 'Residential',
    commercial: 'Commercial',
    mixed_use: 'Mixed Use',
  };
  return labels[type] || type;
}

function typeBadgeVariant(type: string) {
  const map: Record<string, string> = {
    residential: 'active',
    commercial: 'medium',
    mixed_use: 'applicant',
  };
  return map[type] || 'draft';
}

// ── Inline SVG icons ─────────────────────────────────────────────────────────

function BuildingIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
      <rect width="16" height="20" x="4" y="2" rx="2" ry="2" />
      <path d="M9 22v-4h6v4" />
      <path d="M8 6h.01" /><path d="M16 6h.01" /><path d="M12 6h.01" />
      <path d="M12 10h.01" /><path d="M12 14h.01" />
      <path d="M16 10h.01" /><path d="M16 14h.01" />
      <path d="M8 10h.01" /><path d="M8 14h.01" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="M12 5v14" />
      <path d="M5 12h14" />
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

function DoorOpenIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-gray-400">
      <path d="M13 4h3a2 2 0 0 1 2 2v14" />
      <path d="M2 20h3" />
      <path d="M13 20h9" />
      <path d="M10 12v.01" />
      <path d="M13 4.562v16.157a1 1 0 0 1-1.242.97L5 20V5.562a2 2 0 0 1 1.515-1.94l4-1A2 2 0 0 1 13 4.561Z" />
    </svg>
  );
}

function WrenchIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-gray-400">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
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

function MapPinIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0 text-gray-400">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

// ── Property Card ────────────────────────────────────────────────────────────

function PropertyCard({ property }: { property: Property }) {
  const occupancyRate = Math.round((property.occupiedUnits / property.totalUnits) * 100);

  return (
    <Link href={`/properties/${property.id}`} className="card-hover flex flex-col gap-4 cursor-pointer">
      {/* Header row: name + type badge */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
            <BuildingIcon />
          </div>
          <h3 className="text-base font-semibold text-gray-900">{property.name}</h3>
        </div>
        <StatusBadge
          label={typeLabel(property.type)}
          variant={getStatusVariant(typeBadgeVariant(property.type))}
          dot={false}
        />
      </div>

      {/* Address */}
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <MapPinIcon />
        <span>{property.address}</span>
      </div>

      {/* Occupancy bar */}
      <div>
        <div className="mb-1.5 flex items-center justify-between text-sm">
          <span className="font-medium text-gray-700">Occupancy</span>
          <span className="font-semibold text-gray-900">{occupancyRate}%</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-500"
            style={{ width: `${occupancyRate}%` }}
          />
        </div>
      </div>

      {/* Divider */}
      <div className="border-t border-gray-100" />

      {/* Unit counts */}
      <div className="grid grid-cols-3 gap-3 text-sm">
        <div className="flex items-center gap-1.5">
          <UsersIcon />
          <div>
            <span className="font-semibold text-gray-900">{property.occupiedUnits}</span>
            <span className="ml-1 text-gray-500">occupied</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <DoorOpenIcon />
          <div>
            <span className="font-semibold text-gray-900">{property.vacantUnits}</span>
            <span className="ml-1 text-gray-500">vacant</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <WrenchIcon />
          <div>
            <span className="font-semibold text-gray-900">{property.maintenanceUnits}</span>
            <span className="ml-1 text-gray-500">maint.</span>
          </div>
        </div>
      </div>

      {/* Total monthly rent */}
      <div className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-3">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <DollarIcon />
          <span>Monthly Rent</span>
        </div>
        <span className="text-base font-bold text-gray-900">
          {formatCurrency(property.monthlyRent)}
        </span>
      </div>
    </Link>
  );
}

// ── Empty State ──────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div className="card flex flex-col items-center justify-center py-16 text-center">
      <PolarBear mood="thinking" size="lg" message="No dens... I mean properties yet!" />
      <div className="mt-6">
        <h3 className="text-lg font-semibold text-gray-900">No properties found</h3>
        <p className="mt-1 text-sm text-gray-500">
          Add your first property to start managing your portfolio.
        </p>
      </div>
      <Link href="/properties/create" className="btn-primary mt-6 gap-2">
        <PlusIcon />
        Add Your First Property
      </Link>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function PropertiesPage() {
  const [properties, setProperties] = useState<Property[]>(DEMO_PROPERTIES);

  useEffect(() => {
    async function fetchProperties() {
      try {
        const res = await api.properties.list();
        if (res.data && res.data.length > 0) {
          setProperties(res.data.map((p: any) => ({
            id: p.id,
            name: p.name,
            address: [p.address_street, p.address_city, p.address_province, p.address_postal_code].filter(Boolean).join(', '),
            type: p.property_type,
            totalUnits: p.total_units || 0,
            occupiedUnits: p.occupied_units || 0,
            vacantUnits: p.vacant_units || 0,
            maintenanceUnits: p.maintenance_units || 0,
            monthlyRent: p.monthly_rent || 0,
          })));
        }
      } catch { /* keep demo data on API failure */ }
    }
    fetchProperties();
  }, []);

  const totalUnits = properties.reduce((sum, p) => sum + p.totalUnits, 0);
  const totalRent = properties.reduce((sum, p) => sum + p.monthlyRent, 0);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Properties</h1>
          <p className="mt-1 text-sm text-gray-500">
            Your portfolio at a glance - the bear necessities!
          </p>
        </div>
        <Link href="/properties/create" className="btn-primary gap-2">
          <PlusIcon />
          Add Property
        </Link>
      </div>

      {/* Summary bar */}
      {properties.length > 0 && (
        <div className="card flex flex-wrap items-center gap-6 text-sm">
          <div>
            <span className="text-gray-500">Properties</span>
            <span className="ml-2 font-semibold text-gray-900">{properties.length}</span>
          </div>
          <div className="h-4 w-px bg-gray-200" />
          <div>
            <span className="text-gray-500">Total Units</span>
            <span className="ml-2 font-semibold text-gray-900">{totalUnits}</span>
          </div>
          <div className="h-4 w-px bg-gray-200" />
          <div>
            <span className="text-gray-500">Portfolio Rent</span>
            <span className="ml-2 font-semibold text-gray-900">{formatCurrency(totalRent)}</span>
          </div>
        </div>
      )}

      {/* Property Grid or Empty State */}
      {properties.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {properties.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>
      )}
    </div>
  );
}
