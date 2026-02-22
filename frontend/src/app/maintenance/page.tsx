'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { StatusBadge, getStatusVariant } from '@/components/common/StatusBadge';
import { PolarBear } from '@/components/common/PolarBear';

// -- Data types ---------------------------------------------------------------

interface WorkOrder {
  id: number;
  title: string;
  description: string;
  category: string;
  priority: 'emergency' | 'high' | 'medium' | 'low';
  status: string;
  property: string;
  unit: string | null;
  tenantName: string | null;
  assignedVendor: string | null;
  createdDate: string;
  estimatedCost: number;
}

// -- Demo data ----------------------------------------------------------------

const DEMO_WORK_ORDERS: WorkOrder[] = [
  {
    id: 1,
    title: 'Leaking kitchen faucet',
    description:
      'Tenant reports a steady drip from the kitchen faucet that has worsened over the past week. Water pooling under the sink.',
    category: 'plumbing',
    priority: 'high',
    status: 'in_progress',
    property: 'Bayview Towers',
    unit: 'Unit 305',
    tenantName: 'Sarah Chen',
    assignedVendor: 'QuickFix Plumbing',
    createdDate: '2026-02-10',
    estimatedCost: 350,
  },
  {
    id: 2,
    title: 'HVAC not heating',
    description:
      'Unit temperature dropping below 15\u00b0C. Heating system blowing cold air only. Tenant has portable heater as temporary measure.',
    category: 'HVAC',
    priority: 'emergency',
    status: 'assigned',
    property: 'King West Lofts',
    unit: 'Unit 712',
    tenantName: 'Marcus Johnson',
    assignedVendor: 'ArcticAir HVAC',
    createdDate: '2026-02-13',
    estimatedCost: 800,
  },
  {
    id: 3,
    title: 'Broken window latch',
    description:
      'Bedroom window latch is broken and window cannot be securely closed. Security concern especially at night.',
    category: 'structural',
    priority: 'medium',
    status: 'open',
    property: 'Harbour Landing',
    unit: 'Unit 208',
    tenantName: 'Priya Patel',
    assignedVendor: null,
    createdDate: '2026-02-08',
    estimatedCost: 150,
  },
  {
    id: 4,
    title: 'Parking lot pothole',
    description:
      'Large pothole near parking spot B-12 approximately 30cm wide. Risk of vehicle damage and tripping hazard for pedestrians.',
    category: 'exterior',
    priority: 'low',
    status: 'open',
    property: 'Bayview Towers',
    unit: 'Common Area',
    tenantName: null,
    assignedVendor: null,
    createdDate: '2026-02-05',
    estimatedCost: 2000,
  },
  {
    id: 5,
    title: 'Elevator inspection due',
    description:
      'Annual elevator safety inspection required by TSSA. Certificate expires end of February. Both elevators need inspection.',
    category: 'inspection',
    priority: 'medium',
    status: 'completed',
    property: 'King West Lofts',
    unit: null,
    tenantName: null,
    assignedVendor: 'SafeLift Inspections',
    createdDate: '2026-01-20',
    estimatedCost: 500,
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
    open: 'Open',
    assigned: 'Assigned',
    in_progress: 'In Progress',
    completed: 'Completed',
    cancelled: 'Cancelled',
  };
  return labels[status] || status;
}

function priorityLabel(priority: string) {
  const labels: Record<string, string> = {
    emergency: 'Emergency',
    high: 'High',
    medium: 'Medium',
    low: 'Low',
  };
  return labels[priority] || priority;
}

function priorityBadgeClasses(priority: string) {
  const map: Record<string, string> = {
    emergency: 'bg-red-100 text-red-700 border-red-200',
    high: 'bg-amber-100 text-amber-700 border-amber-200',
    medium: 'bg-blue-100 text-blue-700 border-blue-200',
    low: 'bg-gray-100 text-gray-600 border-gray-200',
  };
  return map[priority] || 'bg-gray-100 text-gray-600 border-gray-200';
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-CA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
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

function WrenchIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-gray-400">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
    </svg>
  );
}

function AlertTriangleIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-gray-400">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  );
}

function ClipboardIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-gray-400">
      <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
    </svg>
  );
}

function SpinnerIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-gray-400">
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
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

function MapPinIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0 text-gray-400">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0 text-gray-400">
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function HardHatIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0 text-gray-400">
      <path d="M2 18a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v2z" />
      <path d="M10 15V6.5a1.5 1.5 0 0 1 3 0V15" />
      <path d="M4 15v-3a6 6 0 0 1 6-6h0" />
      <path d="M14 6a6 6 0 0 1 6 6v3" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0 text-gray-400">
      <path d="M8 2v4" />
      <path d="M16 2v4" />
      <rect width="18" height="18" x="3" y="4" rx="2" />
      <path d="M3 10h18" />
    </svg>
  );
}

function DollarIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0 text-gray-400">
      <line x1="12" x2="12" y1="2" y2="22" />
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  );
}

// -- Empty State --------------------------------------------------------------

function EmptyState() {
  return (
    <div className="card flex flex-col items-center justify-center py-16 text-center">
      <PolarBear
        mood="celebrating"
        size="lg"
        message="No broken igloos! Everything is purrr-fect... I mean bear-fect!"
      />
      <div className="mt-6">
        <h3 className="text-lg font-semibold text-gray-900">No work orders found</h3>
        <p className="mt-1 text-sm text-gray-500">
          All caught up! Create a new work order when something needs attention.
        </p>
      </div>
      <Link href="/maintenance/create" className="btn-primary mt-6 gap-2">
        <PlusIcon />
        New Work Order
      </Link>
    </div>
  );
}

// -- Work Order Card ----------------------------------------------------------

function WorkOrderCard({ order }: { order: WorkOrder }) {
  const location = order.unit
    ? `${order.property} ${order.unit}`
    : order.property;

  return (
    <Link href={`/maintenance/${order.id}`} className="card-hover flex flex-col gap-4 cursor-pointer">
      {/* Header: priority badge + category */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${priorityBadgeClasses(order.priority)}`}
          >
            {priorityLabel(order.priority)}
          </span>
          <span className="text-xs text-gray-400 uppercase tracking-wide">
            {order.category}
          </span>
        </div>
        <StatusBadge
          label={statusLabel(order.status)}
          variant={getStatusVariant(order.status)}
        />
      </div>

      {/* Title */}
      <h3 className="text-base font-semibold text-gray-900 leading-snug">
        {order.title}
      </h3>

      {/* Description */}
      <p className="text-sm text-gray-500 leading-relaxed line-clamp-2">
        {order.description}
      </p>

      {/* Divider */}
      <div className="border-t border-gray-100" />

      {/* Details grid */}
      <div className="grid grid-cols-2 gap-3 text-sm">
        {/* Property + Unit */}
        <div className="flex items-center gap-1.5">
          <MapPinIcon />
          <span className="text-gray-700 truncate">{location}</span>
        </div>

        {/* Tenant */}
        <div className="flex items-center gap-1.5">
          <UserIcon />
          <span className="text-gray-700 truncate">
            {order.tenantName || 'No tenant'}
          </span>
        </div>

        {/* Vendor */}
        <div className="flex items-center gap-1.5">
          <HardHatIcon />
          <span className={`truncate ${order.assignedVendor ? 'text-gray-700' : 'text-gray-400 italic'}`}>
            {order.assignedVendor || 'Unassigned'}
          </span>
        </div>

        {/* Created date */}
        <div className="flex items-center gap-1.5">
          <CalendarIcon />
          <span className="text-gray-700">{formatDate(order.createdDate)}</span>
        </div>
      </div>

      {/* Estimated cost footer */}
      <div className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-3">
        <div className="flex items-center gap-1.5 text-sm text-gray-500">
          <DollarIcon />
          <span>Estimated Cost</span>
        </div>
        <span className="text-sm font-bold text-gray-900">
          {formatCurrency(order.estimatedCost)}
        </span>
      </div>
    </Link>
  );
}

// -- Page ---------------------------------------------------------------------

export default function MaintenancePage() {
  const [workOrders] = useState<WorkOrder[]>(DEMO_WORK_ORDERS);
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Filtered work orders
  const filtered = useMemo(() => {
    return workOrders.filter((wo) => {
      const matchesSearch =
        search.trim() === '' ||
        wo.title.toLowerCase().includes(search.toLowerCase()) ||
        wo.description.toLowerCase().includes(search.toLowerCase()) ||
        wo.property.toLowerCase().includes(search.toLowerCase()) ||
        (wo.tenantName && wo.tenantName.toLowerCase().includes(search.toLowerCase())) ||
        (wo.assignedVendor && wo.assignedVendor.toLowerCase().includes(search.toLowerCase()));

      const matchesPriority = priorityFilter === 'all' || wo.priority === priorityFilter;
      const matchesStatus = statusFilter === 'all' || wo.status === statusFilter;

      return matchesSearch && matchesPriority && matchesStatus;
    });
  }, [workOrders, search, priorityFilter, statusFilter]);

  // Summary stats
  const totalOpen = workOrders.filter(
    (wo) => wo.status === 'open' || wo.status === 'assigned' || wo.status === 'in_progress'
  ).length;
  const emergencyCount = workOrders.filter((wo) => wo.priority === 'emergency').length;
  const inProgressCount = workOrders.filter((wo) => wo.status === 'in_progress').length;
  const completedCount = workOrders.filter((wo) => wo.status === 'completed').length;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Maintenance</h1>
          <p className="mt-1 text-sm text-gray-500">
            Fixing things faster than a polar bear catches fish
          </p>
        </div>
        <Link href="/maintenance/create" className="btn-primary gap-2">
          <PlusIcon />
          New Work Order
        </Link>
      </div>

      {/* Summary Stats */}
      <div className="card flex flex-wrap items-center gap-6 text-sm">
        <div className="flex items-center gap-2">
          <ClipboardIcon />
          <div>
            <span className="text-gray-500">Total Open</span>
            <span className="ml-2 font-semibold text-gray-900">{totalOpen}</span>
          </div>
        </div>
        <div className="h-4 w-px bg-gray-200" />
        <div className="flex items-center gap-2">
          <AlertTriangleIcon />
          <div>
            <span className="text-gray-500">Emergency</span>
            <span className="ml-2 font-semibold text-red-600">{emergencyCount}</span>
          </div>
        </div>
        <div className="h-4 w-px bg-gray-200" />
        <div className="flex items-center gap-2">
          <SpinnerIcon />
          <div>
            <span className="text-gray-500">In Progress</span>
            <span className="ml-2 font-semibold text-gray-900">{inProgressCount}</span>
          </div>
        </div>
        <div className="h-4 w-px bg-gray-200" />
        <div className="flex items-center gap-2">
          <CheckCircleIcon />
          <div>
            <span className="text-gray-500">Completed</span>
            <span className="ml-2 font-semibold text-gray-900">{completedCount}</span>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
        <div className="relative flex-1">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
            <SearchIcon />
          </div>
          <input
            type="text"
            placeholder="Search work orders..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-10 pr-4 text-sm text-gray-900 placeholder-gray-400 outline-none transition-colors focus:border-sky-300 focus:ring-2 focus:ring-sky-100"
          />
        </div>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none transition-colors focus:border-sky-300 focus:ring-2 focus:ring-sky-100"
        >
          <option value="all">All Priorities</option>
          <option value="emergency">Emergency</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none transition-colors focus:border-sky-300 focus:ring-2 focus:ring-sky-100"
        >
          <option value="all">All Statuses</option>
          <option value="open">Open</option>
          <option value="assigned">Assigned</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {/* Work Order Grid or Empty State */}
      {filtered.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {filtered.map((order) => (
            <WorkOrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}
