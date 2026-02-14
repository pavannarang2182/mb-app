import { clsx } from 'clsx';

type Variant = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'purple';

const variants: Record<Variant, string> = {
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-red-50 text-red-700 border-red-200',
  info: 'bg-blue-50 text-blue-700 border-blue-200',
  neutral: 'bg-gray-50 text-gray-600 border-gray-200',
  purple: 'bg-purple-50 text-purple-700 border-purple-200',
};

const dotColors: Record<Variant, string> = {
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger: 'bg-red-500',
  info: 'bg-blue-500',
  neutral: 'bg-gray-400',
  purple: 'bg-purple-500',
};

interface StatusBadgeProps {
  label: string;
  variant?: Variant;
  dot?: boolean;
}

export function StatusBadge({ label, variant = 'neutral', dot = true }: StatusBadgeProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        variants[variant]
      )}
    >
      {dot && <span className={clsx('h-1.5 w-1.5 rounded-full', dotColors[variant])} />}
      {label}
    </span>
  );
}

/** Map common statuses to badge variants */
export function getStatusVariant(status: string): Variant {
  const map: Record<string, Variant> = {
    active: 'success',
    occupied: 'success',
    completed: 'success',
    posted: 'success',
    approved: 'success',
    processed: 'success',
    vacant: 'warning',
    draft: 'neutral',
    pending: 'warning',
    open: 'info',
    assigned: 'info',
    in_progress: 'info',
    expired: 'neutral',
    terminated: 'danger',
    cancelled: 'neutral',
    evicted: 'danger',
    failed: 'danger',
    nsf: 'danger',
    emergency: 'danger',
    high: 'warning',
    medium: 'info',
    low: 'neutral',
    maintenance: 'purple',
    notice_given: 'warning',
    moved_out: 'neutral',
    prospect: 'info',
    applicant: 'purple',
    reversed: 'danger',
  };
  return map[status] || 'neutral';
}
