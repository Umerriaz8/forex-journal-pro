import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MetricCardProps {
  label: string;
  value: string;
  subValue?: string;
  icon: LucideIcon;
  tone?: 'neutral' | 'positive' | 'negative';
}

export function MetricCard({
  label,
  value,
  subValue,
  icon: Icon,
  tone = 'neutral',
}: MetricCardProps) {
  return (
    <div className="rounded-xl border border-slate-800/80 bg-[#0c1220] p-4 shadow-sm transition hover:border-slate-700/80">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-400">{label}</span>
        <div
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-lg border',
            tone === 'positive' &&
              'border-emerald-500/25 bg-emerald-500/10 text-emerald-400',
            tone === 'negative' &&
              'border-rose-500/25 bg-rose-500/10 text-rose-400',
            tone === 'neutral' &&
              'border-slate-800 bg-slate-900/80 text-slate-300'
          )}
        >
          <Icon className="h-4 w-4" />
        </div>
      </div>

      <div
        className={cn(
          'mt-3 font-mono text-2xl font-bold tracking-tight tabular-nums',
          tone === 'positive' && 'text-emerald-400',
          tone === 'negative' && 'text-rose-400',
          tone === 'neutral' && 'text-white'
        )}
      >
        {value}
      </div>

      {subValue && (
        <p className="mt-1 text-xs text-slate-400 tabular-nums">{subValue}</p>
      )}
    </div>
  );
}