'use client';

import { useState } from 'react';
import { PolarBear } from '@/components/common/PolarBear';
import { StatusBadge } from '@/components/common/StatusBadge';

const DEMO_KEYS = [
  { id: '1', name: 'My Website', key_prefix: 'tp_live_a3f8', scopes: ['read', 'write'], is_active: true, last_used_at: '2026-02-11T18:30:00Z', rate_limit: 1000, created_at: '2026-01-15T10:00:00Z' },
  { id: '2', name: 'Mobile App', key_prefix: 'tp_live_9e2b', scopes: ['read'], is_active: true, last_used_at: '2026-02-10T14:22:00Z', rate_limit: 500, created_at: '2026-02-01T09:00:00Z' },
  { id: '3', name: 'Old Integration', key_prefix: 'tp_live_1d4c', scopes: ['read'], is_active: false, last_used_at: '2025-11-03T08:00:00Z', rate_limit: 1000, created_at: '2025-08-20T11:00:00Z' },
];

const WEBHOOK_EVENTS = [
  'payment.received', 'payment.failed', 'lease.created', 'lease.expired',
  'tenant.created', 'work_order.created', 'work_order.completed',
];

const CODE_EXAMPLE = `// Connect to TenantPeak from your website
const response = await fetch('https://api.tenantpeak.com/api/v1/properties', {
  headers: {
    'x-api-key': 'tp_live_your_key_here',
    'Content-Type': 'application/json',
  },
});

const { data } = await response.json();
// data = [{ id, name, occupancy_rate, ... }]`;

const CURL_EXAMPLE = `# List your properties
curl -H "x-api-key: tp_live_your_key_here" \\
  https://api.tenantpeak.com/api/v1/properties

# Record a payment
curl -X POST -H "x-api-key: tp_live_your_key_here" \\
  -H "Content-Type: application/json" \\
  -d '{"tenant_id":"...","amount":1850,"payment_method":"e_transfer","payment_date":"2026-02-01"}' \\
  https://api.tenantpeak.com/api/v1/accounting/payments`;

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<'keys' | 'webhooks' | 'docs'>('keys');
  const [showNewKeyForm, setShowNewKeyForm] = useState(false);

  const fmtDate = (d: string) => new Date(d).toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' });
  const fmtTime = (d: string) => new Date(d).toLocaleString('en-CA', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <PolarBear mood="working" size="sm" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">API & Integrations</h1>
            <p className="mt-1 text-sm text-gray-500">
              One API to connect Tenant<span className="text-sky-600">Peak</span> to any website - even igloos with WiFi
            </p>
          </div>
        </div>
      </div>

      {/* API Base URL Banner */}
      <div className="card bg-gradient-to-r from-gray-900 to-gray-800 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">API Base URL</p>
            <code className="mt-1 block text-lg font-mono font-semibold text-sky-400">https://api.tenantpeak.com/api/v1</code>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-400">Authentication</p>
            <code className="text-sm font-mono text-gray-300">x-api-key: tp_live_...</code>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200">
        {[
          { id: 'keys' as const, label: 'API Keys' },
          { id: 'webhooks' as const, label: 'Webhooks' },
          { id: 'docs' as const, label: 'Quick Start' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-[1px] ${
              activeTab === tab.id
                ? 'border-sky-500 text-sky-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* API Keys Tab */}
      {activeTab === 'keys' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Manage API keys for external integrations. Each key gives access to your TenantPeak data.</p>
            <button onClick={() => setShowNewKeyForm(!showNewKeyForm)} className="btn-primary">+ Create API Key</button>
          </div>

          {showNewKeyForm && (
            <div className="card border-sky-200 bg-sky-50/50">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Create New API Key</h3>
              <div className="flex gap-3">
                <input placeholder="Key name (e.g., My Website)" className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500" />
                <select className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500">
                  <option>Read Only</option>
                  <option>Read & Write</option>
                  <option>Full Access</option>
                </select>
                <button className="btn-primary">Generate Key</button>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {DEMO_KEYS.map(key => (
              <div key={key.id} className={`card flex items-center justify-between ${!key.is_active ? 'opacity-60' : ''}`}>
                <div className="flex items-center gap-4">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${key.is_active ? 'bg-sky-100' : 'bg-gray-100'}`}>
                    <KeyIcon className={`h-5 w-5 ${key.is_active ? 'text-sky-600' : 'text-gray-400'}`} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900">{key.name}</span>
                      <StatusBadge label={key.is_active ? 'active' : 'revoked'} variant={key.is_active ? 'success' : 'neutral'} />
                    </div>
                    <div className="mt-0.5 flex items-center gap-3 text-xs text-gray-500">
                      <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-gray-600">{key.key_prefix}...****</code>
                      <span>Scopes: {key.scopes.join(', ')}</span>
                      <span>Rate: {key.rate_limit}/hr</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs text-gray-500">
                  <div className="text-right">
                    <p>Last used: {key.last_used_at ? fmtTime(key.last_used_at) : 'Never'}</p>
                    <p>Created: {fmtDate(key.created_at)}</p>
                  </div>
                  {key.is_active && (
                    <button className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50">
                      Revoke
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Webhooks Tab */}
      {activeTab === 'webhooks' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Get notified in real-time when events happen in TenantPeak.</p>
            <button className="btn-primary">+ Add Webhook</button>
          </div>

          <div className="card">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Available Events</h3>
            <div className="flex flex-wrap gap-2">
              {WEBHOOK_EVENTS.map(e => (
                <span key={e} className="rounded-full bg-gray-100 border border-gray-200 px-3 py-1 text-xs font-mono text-gray-700">{e}</span>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-center py-12">
            <PolarBear mood="happy" size="lg" message="No webhooks yet. I'll be your messenger bear!" />
            <button className="btn-primary mt-6">Set Up Your First Webhook</button>
          </div>
        </div>
      )}

      {/* Quick Start / Docs Tab */}
      {activeTab === 'docs' && (
        <div className="space-y-6">
          <div className="card">
            <h3 className="text-sm font-semibold text-gray-900 mb-1">JavaScript / Node.js</h3>
            <p className="text-xs text-gray-500 mb-3">Fetch your portfolio data from any website or server</p>
            <pre className="overflow-x-auto rounded-lg bg-gray-900 p-4 text-sm text-gray-100 font-mono leading-relaxed">
              {CODE_EXAMPLE}
            </pre>
          </div>

          <div className="card">
            <h3 className="text-sm font-semibold text-gray-900 mb-1">cURL Examples</h3>
            <p className="text-xs text-gray-500 mb-3">Test your integration from the command line</p>
            <pre className="overflow-x-auto rounded-lg bg-gray-900 p-4 text-sm text-gray-100 font-mono leading-relaxed">
              {CURL_EXAMPLE}
            </pre>
          </div>

          <div className="card">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Available Endpoints</h3>
            <div className="space-y-2 text-sm">
              {[
                { method: 'GET', path: '/api/v1/properties', desc: 'List all properties' },
                { method: 'GET', path: '/api/v1/tenants', desc: 'List all tenants' },
                { method: 'GET', path: '/api/v1/dashboard/overview', desc: 'Portfolio metrics' },
                { method: 'POST', path: '/api/v1/accounting/payments', desc: 'Record a payment' },
                { method: 'GET', path: '/api/v1/accounting/rent-charges', desc: 'List rent charges' },
                { method: 'POST', path: '/api/v1/maintenance/work-orders', desc: 'Create work order' },
                { method: 'GET', path: '/api/v1/maintenance/work-orders', desc: 'List work orders' },
              ].map((ep, i) => (
                <div key={i} className="flex items-center gap-3 rounded-lg bg-gray-50 px-3 py-2">
                  <span className={`rounded px-2 py-0.5 text-xs font-bold font-mono ${
                    ep.method === 'GET' ? 'bg-emerald-100 text-emerald-700' : 'bg-sky-100 text-sky-700'
                  }`}>{ep.method}</span>
                  <code className="font-mono text-gray-700">{ep.path}</code>
                  <span className="ml-auto text-gray-500">{ep.desc}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-xl bg-gradient-to-r from-sky-50 to-blue-50 border border-sky-100 px-5 py-4">
            <PolarBear mood="happy" size="sm" />
            <div>
              <p className="text-sm font-medium text-sky-900">One API, unlimited websites</p>
              <p className="text-xs text-sky-700">Every TenantPeak account gets API access. Connect your property website, tenant portal, or mobile app - all through a single, secure API key. This bear guards your data like it guards its fish stash.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function KeyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m21 2-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4" />
    </svg>
  );
}
