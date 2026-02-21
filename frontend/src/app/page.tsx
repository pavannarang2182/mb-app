'use client';

import { useEffect, useState } from 'react';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { OccupancyChart } from '@/components/dashboard/OccupancyChart';
import { DelinquencyTable } from '@/components/dashboard/DelinquencyTable';
import { MaintenanceSummary } from '@/components/dashboard/MaintenanceSummary';
import { RevenueChart } from '@/components/dashboard/RevenueChart';
import { PolarBear } from '@/components/common/PolarBear';
import type { DashboardOverview, RevenueDataPoint } from '@/types';

// Demo data for initial rendering (before API connection)
const DEMO_OVERVIEW: DashboardOverview = {
  occupancy: {
    total_units: 148,
    occupied: 131,
    vacant: 12,
    in_maintenance: 5,
    occupancy_rate: 88.5,
  },
  delinquency: {
    delinquent_tenants: 8,
    total_outstanding: '14250.00',
  },
  maintenance: {
    total_open: 23,
    emergency: 2,
    high_priority: 5,
    in_progress: 9,
  },
  revenue: {
    current_month: '187450.00',
  },
  leases: {
    expiring_within_60_days: 6,
  },
};

const DEMO_DELINQUENCY = [
  {
    tenant_name: 'James Wilson',
    property_name: 'Bayview Towers',
    unit_number: '1204',
    '1_30_days': 1850,
    '31_60_days': 0,
    '61_90_days': 0,
    over_90_days: 0,
    total_outstanding: 1850,
  },
  {
    tenant_name: 'Sarah Chen',
    property_name: 'Harbour Landing',
    unit_number: '305',
    '1_30_days': 1500,
    '31_60_days': 1500,
    '61_90_days': 0,
    over_90_days: 0,
    total_outstanding: 3000,
  },
  {
    tenant_name: 'Michael Brown',
    property_name: 'King West Lofts',
    unit_number: '712',
    '1_30_days': 2200,
    '31_60_days': 2200,
    '61_90_days': 2200,
    over_90_days: 0,
    total_outstanding: 6600,
  },
];

const DEMO_REVENUE: RevenueDataPoint[] = [
  { month: '2025-03', total_collected: 165000, payment_count: 120 },
  { month: '2025-04', total_collected: 172000, payment_count: 125 },
  { month: '2025-05', total_collected: 168500, payment_count: 122 },
  { month: '2025-06', total_collected: 175000, payment_count: 128 },
  { month: '2025-07', total_collected: 178200, payment_count: 130 },
  { month: '2025-08', total_collected: 171000, payment_count: 126 },
  { month: '2025-09', total_collected: 180000, payment_count: 132 },
  { month: '2025-10', total_collected: 176500, payment_count: 129 },
  { month: '2025-11', total_collected: 182000, payment_count: 133 },
  { month: '2025-12', total_collected: 179000, payment_count: 131 },
  { month: '2026-01', total_collected: 185000, payment_count: 135 },
  { month: '2026-02', total_collected: 187450, payment_count: 137 },
];

export default function DashboardPage() {
  const [overview, setOverview] = useState<DashboardOverview>(DEMO_OVERVIEW);
  const [delinquency, setDelinquency] = useState(DEMO_DELINQUENCY);
  const [revenue, setRevenue] = useState<RevenueDataPoint[]>(DEMO_REVENUE);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // When API is connected, fetch real data:
    // async function fetchData() {
    //   setIsLoading(true);
    //   try {
    //     const [overviewRes, delinquencyRes, revenueRes] = await Promise.all([
    //       api.dashboard.overview(),
    //       api.dashboard.delinquency(),
    //       api.dashboard.revenue(),
    //     ]);
    //     setOverview(overviewRes.data);
    //     setDelinquency(delinquencyRes.data);
    //     setRevenue(revenueRes.data);
    //   } catch (err) {
    //     console.error('Failed to load dashboard:', err);
    //   } finally {
    //     setIsLoading(false);
    //   }
    // }
    // fetchData();
  }, []);

  const formatCurrency = (val: string | number) => {
    const num = typeof val === 'string' ? parseFloat(val) : val;
    return new Intl.NumberFormat('en-CA', {
      style: 'currency',
      currency: 'CAD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(num);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Page Header with Bear greeting */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <PolarBear mood="waving" size="sm" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Welcome back to Tenant<span className="text-sky-600">Peak</span>!
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Your portfolio is looking cool today. Here&apos;s your February 2026 overview.
            </p>
          </div>
        </div>
        <div className="flex gap-3">
          <select className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500">
            <option value="">All Properties</option>
            <option value="1">Bayview Towers</option>
            <option value="2">Harbour Landing</option>
            <option value="3">King West Lofts</option>
          </select>
          <button className="btn-primary">Generate Report</button>
        </div>
      </div>

      {/* Key Metrics Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <MetricCard
          title="Occupancy Rate"
          value={`${overview.occupancy.occupancy_rate}%`}
          subtitle={`${overview.occupancy.occupied} of ${overview.occupancy.total_units} units`}
          icon={<BuildingIcon />}
          color="green"
          trend={{ value: 2.1, isPositive: true }}
        />
        <MetricCard
          title="Monthly Revenue"
          value={formatCurrency(overview.revenue.current_month)}
          subtitle="Collected this month"
          icon={<DollarIcon />}
          color="blue"
          trend={{ value: 3.4, isPositive: true }}
        />
        <MetricCard
          title="Outstanding"
          value={formatCurrency(overview.delinquency.total_outstanding)}
          subtitle={`${overview.delinquency.delinquent_tenants} delinquent`}
          icon={<AlertIcon />}
          color="red"
        />
        <MetricCard
          title="Open Work Orders"
          value={overview.maintenance.total_open}
          subtitle={`${overview.maintenance.emergency} emergency`}
          icon={<WrenchIcon />}
          color="amber"
        />
        <MetricCard
          title="Expiring Leases"
          value={overview.leases.expiring_within_60_days}
          subtitle="Within 60 days"
          icon={<CalendarIcon />}
          color="purple"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RevenueChart data={revenue} />
        </div>
        <OccupancyChart data={overview.occupancy} />
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <DelinquencyTable data={delinquency} />
        </div>
        <MaintenanceSummary data={overview.maintenance} />
      </div>
    </div>
  );
}

// Small inline SVG icons for MetricCards
function BuildingIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
      <rect width="16" height="20" x="4" y="2" rx="2" ry="2" /><path d="M9 22v-4h6v4" /><path d="M8 6h.01" /><path d="M16 6h.01" /><path d="M12 6h.01" /><path d="M12 10h.01" /><path d="M12 14h.01" /><path d="M16 10h.01" /><path d="M16 14h.01" /><path d="M8 10h.01" /><path d="M8 14h.01" />
    </svg>
  );
}

function DollarIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
      <line x1="12" x2="12" y1="2" y2="22" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" /><path d="M12 9v4" /><path d="M12 17h.01" />
    </svg>
  );
}

function WrenchIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
      <path d="M8 2v4" /><path d="M16 2v4" /><rect width="18" height="18" x="3" y="4" rx="2" /><path d="M3 10h18" />
    </svg>
  );
}
