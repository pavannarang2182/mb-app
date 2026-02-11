'use client';

interface OccupancyData {
  occupied: number;
  vacant: number;
  in_maintenance: number;
  total_units: number;
  occupancy_rate: number;
}

export function OccupancyChart({ data }: { data: OccupancyData }) {
  const segments = [
    { label: 'Occupied', value: data.occupied, color: 'bg-emerald-500', textColor: 'text-emerald-600' },
    { label: 'Vacant', value: data.vacant, color: 'bg-amber-500', textColor: 'text-amber-600' },
    { label: 'Maintenance', value: data.in_maintenance, color: 'bg-gray-400', textColor: 'text-gray-500' },
  ];

  const total = data.total_units || 1;

  return (
    <div className="card">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-base font-semibold text-gray-900">Occupancy Overview</h3>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">
          {data.occupancy_rate}%
        </span>
      </div>

      {/* Stacked bar */}
      <div className="mb-4 flex h-4 overflow-hidden rounded-full bg-gray-100">
        {segments.map((seg) => (
          <div
            key={seg.label}
            className={`${seg.color} transition-all duration-500`}
            style={{ width: `${(seg.value / total) * 100}%` }}
          />
        ))}
      </div>

      {/* Legend */}
      <div className="flex gap-6">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center gap-2">
            <div className={`h-3 w-3 rounded-full ${seg.color}`} />
            <span className="text-sm text-gray-600">
              {seg.label}: <span className={`font-semibold ${seg.textColor}`}>{seg.value}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
