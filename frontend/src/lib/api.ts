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
    create: (data: any) =>
      request<{ data: any }>('/properties', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) =>
      request<{ data: any }>(`/properties/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: string) =>
      request<{ data: any }>(`/properties/${id}`, { method: 'DELETE' }),
    units: {
      list: (propertyId: string, params?: Record<string, string>) => {
        const qs = params ? '?' + new URLSearchParams(params).toString() : '';
        return request<{ data: any[] }>(`/properties/${propertyId}/units${qs}`);
      },
      create: (propertyId: string, data: any) =>
        request<{ data: any }>(`/properties/${propertyId}/units`, {
          method: 'POST',
          body: JSON.stringify(data),
        }),
      update: (propertyId: string, unitId: string, data: any) =>
        request<{ data: any }>(`/properties/${propertyId}/units/${unitId}`, {
          method: 'PUT',
          body: JSON.stringify(data),
        }),
    },
  },
  tenants: {
    list: (params?: Record<string, string>) => {
      const qs = params ? '?' + new URLSearchParams(params).toString() : '';
      return request<{ data: any[]; pagination: any }>(`/tenants${qs}`);
    },
    get: (id: string) => request<{ data: any }>(`/tenants/${id}`),
    create: (data: any) =>
      request<{ data: any }>('/tenants', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) =>
      request<{ data: any }>(`/tenants/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    leases: (id: string) => request<{ data: any[] }>(`/tenants/${id}/leases`),
    createLease: (tenantId: string, data: any) =>
      request<{ data: any }>(`/tenants/${tenantId}/leases`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    balance: (id: string) => request<{ data: any }>(`/tenants/${id}/balance`),
  },
  accounting: {
    accounts: (params?: Record<string, string>) => {
      const qs = params ? '?' + new URLSearchParams(params).toString() : '';
      return request<{ data: any[] }>(`/accounting/accounts${qs}`);
    },
    journalEntries: {
      list: (params?: Record<string, string>) => {
        const qs = params ? '?' + new URLSearchParams(params).toString() : '';
        return request<{ data: any[]; pagination: any }>(`/accounting/journal-entries${qs}`);
      },
      create: (data: any) =>
        request<{ data: any }>('/accounting/journal-entries', {
          method: 'POST',
          body: JSON.stringify(data),
        }),
      post: (id: string) =>
        request<{ data: any }>(`/accounting/journal-entries/${id}/post`, { method: 'POST' }),
      reverse: (id: string) =>
        request<{ data: any }>(`/accounting/journal-entries/${id}/reverse`, { method: 'POST' }),
    },
    rentCharges: {
      generate: (data: { period_start: string; period_end: string }) =>
        request<{ data: any[] }>('/accounting/rent-charges/generate', {
          method: 'POST',
          body: JSON.stringify(data),
        }),
      list: (params?: Record<string, string>) => {
        const qs = params ? '?' + new URLSearchParams(params).toString() : '';
        return request<{ data: any[] }>(`/accounting/rent-charges${qs}`);
      },
    },
    payments: {
      record: (data: any) =>
        request<{ data: any }>('/accounting/payments', { method: 'POST', body: JSON.stringify(data) }),
      list: (params?: Record<string, string>) => {
        const qs = params ? '?' + new URLSearchParams(params).toString() : '';
        return request<{ data: any[] }>(`/accounting/payments${qs}`);
      },
    },
    disbursements: {
      calculate: (data: any) =>
        request<{ data: any }>('/accounting/disbursements/calculate', {
          method: 'POST',
          body: JSON.stringify(data),
        }),
      list: (params?: Record<string, string>) => {
        const qs = params ? '?' + new URLSearchParams(params).toString() : '';
        return request<{ data: any[] }>(`/accounting/disbursements${qs}`);
      },
    },
    reports: {
      trialBalance: (params?: Record<string, string>) => {
        const qs = params ? '?' + new URLSearchParams(params).toString() : '';
        return request<{ data: any }>(`/accounting/reports/trial-balance${qs}`);
      },
      incomeStatement: (params?: Record<string, string>) => {
        const qs = params ? '?' + new URLSearchParams(params).toString() : '';
        return request<{ data: any }>(`/accounting/reports/income-statement${qs}`);
      },
    },
  },
  maintenance: {
    workOrders: {
      list: (params?: Record<string, string>) => {
        const qs = params ? '?' + new URLSearchParams(params).toString() : '';
        return request<{ data: any[]; pagination: any }>(`/maintenance/work-orders${qs}`);
      },
      get: (id: string) => request<{ data: any }>(`/maintenance/work-orders/${id}`),
      create: (data: any) =>
        request<{ data: any }>('/maintenance/work-orders', {
          method: 'POST',
          body: JSON.stringify(data),
        }),
      update: (id: string, data: any) =>
        request<{ data: any }>(`/maintenance/work-orders/${id}`, {
          method: 'PUT',
          body: JSON.stringify(data),
        }),
      addComment: (id: string, data: any) =>
        request<{ data: any }>(`/maintenance/work-orders/${id}/comments`, {
          method: 'POST',
          body: JSON.stringify(data),
        }),
    },
    vendors: {
      list: () => request<{ data: any[] }>('/maintenance/vendors'),
      create: (data: any) =>
        request<{ data: any }>('/maintenance/vendors', {
          method: 'POST',
          body: JSON.stringify(data),
        }),
    },
  },
  apiKeys: {
    list: (userId?: string) => {
      const qs = userId ? `?user_id=${userId}` : '';
      return request<{ data: any[] }>(`/api-keys${qs}`);
    },
    create: (data: any) =>
      request<{ data: any }>('/api-keys', { method: 'POST', body: JSON.stringify(data) }),
    revoke: (id: string) =>
      request<{ data: any }>(`/api-keys/${id}`, { method: 'DELETE' }),
    usage: (id: string) => request<{ data: any }>(`/api-keys/${id}/usage`),
  },
};
