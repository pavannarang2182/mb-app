'use client';

import { RevenueDataPoint } from '@/types';

export function RevenueChart({ data }: { data: RevenueDataPoint[] }) {
  const maxValue = Math.max(...data.map((d) => d.total_collected), 1);

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat('en-CA', {
      style: 'currency',
      currency: 'CAD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(val);

  const formatMonth = (monthStr: string) => {
    const [year, month] = monthStr.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleDateString('en-CA', { month: 'short' });
  };

  return (
    <div className="card">
      <div className="mb-6 flex items-center justify-between">
        <h3 className="text-base font-semibold text-gray-900">Revenue Collected</h3>
        <div className="flex gap-2">
          <button className="rounded-md bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
            12M
          </button>
          <button className="rounded-md px-3 py-1 text-xs font-medium text-gray-500 hover:bg-gray-100">
            6M
          </button>
          <button className="rounded-md px-3 py-1 text-xs font-medium text-gray-500 hover:bg-gray-100">
            3M
          </button>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="flex h-48 items-center justify-center text-sm text-gray-500">
          No revenue data available
        </div>
      ) : (
        <div className="flex items-end gap-2" style={{ height: '200px' }}>
          {data.map((point, i) => {
            const height = (point.total_collected / maxValue) * 100;
            return (
              <div
                key={i}
                className="group relative flex flex-1 flex-col items-center"
              >
                {/* Tooltip */}
                <div className="pointer-events-none absolute -top-12 z-10 hidden rounded-lg bg-gray-900 px-3 py-1.5 text-xs text-white shadow-lg group-hover:block">
                  {formatCurrency(point.total_collected)}
                  <div className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-gray-900" />
                </div>

                {/* Bar */}
                <div className="w-full flex-1 flex items-end">
                  <div
                    className="w-full rounded-t-md bg-brand-500 transition-all duration-300 hover:bg-brand-600"
                    style={{ height: `${Math.max(height, 2)}%` }}
                  />
                </div>

                {/* Label */}
                <span className="mt-2 text-[10px] font-medium text-gray-500">
                  {formatMonth(point.month)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
