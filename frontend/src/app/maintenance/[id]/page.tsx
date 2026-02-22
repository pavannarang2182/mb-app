'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { StatusBadge, getStatusVariant } from '@/components/common/StatusBadge';

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', minimumFractionDigits: 0 }).format(value);
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric' });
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

export default function WorkOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await api.maintenance.workOrders.get(id);
        setOrder(res.data);
      } catch (err: any) {
        setError(err.message || 'Failed to load work order');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  async function updateStatus(newStatus: string) {
    setUpdating(true);
    try {
      const res = await api.maintenance.workOrders.update(id, { status: newStatus });
      setOrder(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to update status');
    } finally {
      setUpdating(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/maintenance" className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50">&larr; Back</Link>
        </div>
        <div className="card flex items-center justify-center py-16"><div className="text-gray-400">Loading work order...</div></div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/maintenance" className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50">&larr; Back</Link>
        </div>
        <div className="card flex flex-col items-center py-16 text-center">
          <h3 className="text-lg font-semibold text-gray-900">Work order not found</h3>
          <p className="mt-1 text-sm text-gray-500">{error || 'This work order does not exist.'}</p>
        </div>
      </div>
    );
  }

  const statusActions: Record<string, { label: string; next: string }[]> = {
    open: [{ label: 'Assign', next: 'assigned' }],
    assigned: [{ label: 'Start Work', next: 'in_progress' }],
    in_progress: [{ label: 'Complete', next: 'completed' }],
    completed: [],
    cancelled: [],
  };

  const actions = statusActions[order.status] || [];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/maintenance" className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50">&larr; Back</Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{order.title}</h1>
            <div className="mt-1 flex items-center gap-2">
              <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${priorityBadgeClasses(order.priority)}`}>
                {order.priority}
              </span>
              <StatusBadge label={order.status} variant={getStatusVariant(order.status)} />
              <span className="text-xs text-gray-400 uppercase">{order.category}</span>
            </div>
          </div>
        </div>
        {actions.length > 0 && (
          <div className="flex gap-2">
            {actions.map((action) => (
              <button key={action.next} onClick={() => updateStatus(action.next)} disabled={updating}
                className="btn-primary text-sm">
                {updating ? 'Updating...' : action.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <h2 className="text-base font-semibold text-gray-900 mb-2">Description</h2>
        <p className="text-sm text-gray-600 leading-relaxed">{order.description}</p>
      </div>

      <div className="card">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Details</h2>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div><span className="text-gray-500">Property:</span> <span className="ml-2 font-medium text-gray-900">{order.property_name || order.property_id || 'N/A'}</span></div>
          <div><span className="text-gray-500">Unit:</span> <span className="ml-2 font-medium text-gray-900">{order.unit_number || order.unit_id || 'N/A'}</span></div>
          <div><span className="text-gray-500">Tenant:</span> <span className="ml-2 font-medium text-gray-900">{order.tenant_name || 'N/A'}</span></div>
          <div><span className="text-gray-500">Vendor:</span> <span className="ml-2 font-medium text-gray-900">{order.vendor_name || 'Unassigned'}</span></div>
          <div><span className="text-gray-500">Requested:</span> <span className="ml-2 font-medium text-gray-900">{order.requested_date || order.created_at ? formatDate(order.requested_date || order.created_at) : 'N/A'}</span></div>
          <div><span className="text-gray-500">Scheduled:</span> <span className="ml-2 font-medium text-gray-900">{order.scheduled_date ? formatDate(order.scheduled_date) : 'Not scheduled'}</span></div>
        </div>
      </div>

      <div className="card">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Cost</h2>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div><span className="text-gray-500">Estimated:</span> <span className="ml-2 font-medium text-gray-900">{order.estimated_cost ? formatCurrency(Number(order.estimated_cost)) : 'N/A'}</span></div>
          <div><span className="text-gray-500">Actual:</span> <span className="ml-2 font-medium text-gray-900">{order.actual_cost ? formatCurrency(Number(order.actual_cost)) : 'Pending'}</span></div>
        </div>
      </div>

      {order.comments && order.comments.length > 0 && (
        <div className="card">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Comments ({order.comments.length})</h2>
          <div className="space-y-3">
            {order.comments.map((comment: any) => (
              <div key={comment.id} className="rounded-lg bg-gray-50 p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium text-gray-700">{comment.user_name || 'Staff'}</span>
                  <span className="text-xs text-gray-400">{comment.created_at ? formatDate(comment.created_at) : ''}</span>
                </div>
                <p className="text-sm text-gray-600">{comment.comment}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {order.notes && (
        <div className="card">
          <h2 className="text-base font-semibold text-gray-900 mb-2">Notes</h2>
          <p className="text-sm text-gray-600">{order.notes}</p>
        </div>
      )}
    </div>
  );
}
