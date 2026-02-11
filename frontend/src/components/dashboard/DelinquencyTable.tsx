'use client';

interface DelinquencyItem {
  tenant_name: string;
  property_name: string;
  unit_number: string;
  '1_30_days': number;
  '31_60_days': number;
  '61_90_days': number;
  over_90_days: number;
  total_outstanding: number;
}

export function DelinquencyTable({ data }: { data: DelinquencyItem[] }) {
  const formatCurrency = (val: number | string) => {
    const num = typeof val === 'string' ? parseFloat(val) : val;
    return new Intl.NumberFormat('en-CA', {
      style: 'currency',
      currency: 'CAD',
    }).format(num);
  };

  return (
    <div className="card">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-base font-semibold text-gray-900">Delinquency Aging</h3>
        <span className="text-sm text-gray-500">{data.length} tenant(s)</span>
      </div>

      {data.length === 0 ? (
        <div className="flex h-32 items-center justify-center text-sm text-gray-500">
          No delinquent accounts
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-gray-500">
                <th className="pb-3 pr-4 font-medium">Tenant</th>
                <th className="pb-3 pr-4 font-medium">Unit</th>
                <th className="pb-3 pr-4 text-right font-medium">1-30 days</th>
                <th className="pb-3 pr-4 text-right font-medium">31-60 days</th>
                <th className="pb-3 pr-4 text-right font-medium">61-90 days</th>
                <th className="pb-3 pr-4 text-right font-medium">90+ days</th>
                <th className="pb-3 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {data.map((item, i) => (
                <tr key={i} className="border-b border-gray-100 last:border-0">
                  <td className="py-3 pr-4">
                    <div className="font-medium text-gray-900">{item.tenant_name}</div>
                    <div className="text-xs text-gray-500">{item.property_name}</div>
                  </td>
                  <td className="py-3 pr-4 text-gray-600">{item.unit_number}</td>
                  <td className="py-3 pr-4 text-right text-gray-600">
                    {formatCurrency(item['1_30_days'])}
                  </td>
                  <td className="py-3 pr-4 text-right text-gray-600">
                    {formatCurrency(item['31_60_days'])}
                  </td>
                  <td className="py-3 pr-4 text-right text-amber-600 font-medium">
                    {formatCurrency(item['61_90_days'])}
                  </td>
                  <td className="py-3 pr-4 text-right text-red-600 font-medium">
                    {formatCurrency(item.over_90_days)}
                  </td>
                  <td className="py-3 text-right font-semibold text-gray-900">
                    {formatCurrency(item.total_outstanding)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
