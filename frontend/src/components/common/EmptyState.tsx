'use client';

import { PolarBear } from './PolarBear';

interface EmptyStateProps {
  title: string;
  description: string;
  mood?: 'thinking' | 'sleeping' | 'waving' | 'happy';
  bearMessage?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export function EmptyState({
  title,
  description,
  mood = 'thinking',
  bearMessage,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4">
      <PolarBear
        mood={mood}
        size="xl"
        message={bearMessage}
      />
      <h3 className="mt-6 text-lg font-semibold text-gray-900">{title}</h3>
      <p className="mt-2 max-w-sm text-center text-sm text-gray-500">{description}</p>
      {action && (
        <button onClick={action.onClick} className="btn-primary mt-6">
          {action.label}
        </button>
      )}
    </div>
  );
}
