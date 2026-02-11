'use client';

import { clsx } from 'clsx';

interface MaintenanceData {
  total_open: number;
  emergency: number;
  high_priority: number;
  in_progress: number;
}

export function MaintenanceSummary({ data }: { data: MaintenanceData }) {
  const items = [
    {
      label: 'Emergency',
      count: data.emergency,
      color: 'bg-red-100 text-red-700 border-red-200',
      dot: 'bg-red-500',
    },
    {
      label: 'High Priority',
      count: data.high_priority,
      color: 'bg-amber-100 text-amber-700 border-amber-200',
      dot: 'bg-amber-500',
    },
    {
      label: 'In Progress',
      count: data.in_progress,
      color: 'bg-blue-100 text-blue-700 border-blue-200',
      dot: 'bg-blue-500',
    },
    {
      label: 'Total Open',
      count: data.total_open,
      color: 'bg-gray-100 text-gray-700 border-gray-200',
      dot: 'bg-gray-500',
    },
  ];

  return (
    <div className="card">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-base font-semibold text-gray-900">Active Maintenance</h3>
        <button className="text-sm font-medium text-brand-600 hover:text-brand-700">
          View all
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {items.map((item) => (
          <div
            key={item.label}
            className={clsx(
              'flex items-center justify-between rounded-lg border p-3',
              item.color
            )}
          >
            <div className="flex items-center gap-2">
              <div className={clsx('h-2 w-2 rounded-full', item.dot)} />
              <span className="text-sm font-medium">{item.label}</span>
            </div>
            <span className="text-lg font-bold">{item.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
