const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api';

async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || `HTTP ${res.status}`);
  }

  return res.json();
}

export const api = {
  dashboard: {
    overview: (propertyId?: string) =>
      request<{ data: import('@/types').DashboardOverview }>(
        `/dashboard/overview${propertyId ? `?property_id=${propertyId}` : ''}`
      ),
    occupancy: (propertyId?: string) =>
      request<{ data: any[] }>(
        `/dashboard/occupancy${propertyId ? `?property_id=${propertyId}` : ''}`
      ),
    delinquency: (propertyId?: string) =>
      request<{ data: any[] }>(
        `/dashboard/delinquency${propertyId ? `?property_id=${propertyId}` : ''}`
      ),
    revenue: (months = 12, propertyId?: string) =>
      request<{ data: import('@/types').RevenueDataPoint[] }>(
        `/dashboard/revenue?months=${months}${propertyId ? `&property_id=${propertyId}` : ''}`
      ),
  },
  properties: {
    list: (params?: Record<string, string>) => {
      const qs = params ? '?' + new URLSearchParams(params).toString() : '';
      return request<{ data: any[]; pagination: any }>(`/properties${qs}`);
    },
    get: (id: string) => request<{ data: any }>(`/properties/${id}`),
    create: (data: any) => request<{ data: any }>('/properties', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) =>
      request<{ data: any }>(`/properties/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  },
  tenants: {
    list: (params?: Record<string, string>) => {
      const qs = params ? '?' + new URLSearchParams(params).toString() : '';
      return request<{ data: any[]; pagination: any }>(`/tenants${qs}`);
    },
    get: (id: string) => request<{ data: any }>(`/tenants/${id}`),
    create: (data: any) => request<{ data: any }>('/tenants', { method: 'POST', body: JSON.stringify(data) }),
    balance: (id: string) => request<{ data: any }>(`/tenants/${id}/balance`),
  },
  accounting: {
    payments: {
      record: (data: any) =>
        request<{ data: any }>('/accounting/payments', { method: 'POST', body: JSON.stringify(data) }),
      list: (params?: Record<string, string>) => {
        const qs = params ? '?' + new URLSearchParams(params).toString() : '';
        return request<{ data: any[] }>(`/accounting/payments${qs}`);
      },
    },
    rentCharges: {
      generate: (data: { period_start: string; period_end: string }) =>
        request<{ data: any[] }>('/accounting/rent-charges/generate', { method: 'POST', body: JSON.stringify(data) }),
    },
  },
};
