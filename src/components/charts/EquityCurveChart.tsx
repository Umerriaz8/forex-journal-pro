'use client';

import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EquityPoint } from '@/lib/calculations/metrics';
import { formatCurrency } from '@/lib/utils/currency';

interface EquityCurveChartProps {
  data: EquityPoint[];
}

export function EquityCurveChart({ data }: EquityCurveChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-72 items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#0c1220] text-sm text-slate-400">
        No closed trade data available for equity curve.
      </div>
    );
  }

  const latestCumulative = data[data.length - 1]?.cumulativePnl ?? 0;
  const strokeColor = latestCumulative >= 0 ? '#10b981' : '#f43f5e';
  const gradientId = latestCumulative >= 0 ? 'pnlEmeraldGrad' : 'pnlRoseGrad';

  return (
    <div className="rounded-xl border border-slate-800/80 bg-[#0c1220] p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-white sm:text-base">
            Cumulative Net PnL Curve
          </h2>
          <p className="text-xs text-slate-400">
            Progression across closed trading sessions
          </p>
        </div>

        <span
          className={`font-mono text-sm font-semibold tabular-nums ${
            latestCumulative >= 0 ? 'text-emerald-400' : 'text-rose-400'
          }`}
        >
          {formatCurrency(latestCumulative, 'USD', { showSign: true })}
        </span>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 10, right: 12, left: 4, bottom: 0 }}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={strokeColor} stopOpacity={0.32} />
                <stop offset="95%" stopColor={strokeColor} stopOpacity={0.0} />
              </linearGradient>
            </defs>

            <CartesianGrid
              stroke="#1e293b"
              strokeDasharray="3 3"
              vertical={false}
            />

            <XAxis
              dataKey="date"
              stroke="#64748b"
              fontSize={11}
              tickLine={false}
              axisLine={false}
            />

            <YAxis
              stroke="#64748b"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              tickFormatter={(val) =>
                formatCurrency(Number(val), 'USD', { compact: true })
              }
            />

            <Tooltip
              contentStyle={{
                backgroundColor: '#090d16',
                borderColor: '#1e293b',
                borderRadius: '0.5rem',
                color: '#f8fafc',
                fontSize: '12px',
              }}
              formatter={(value) => [
                formatCurrency(Number(value ?? 0), 'USD', { showSign: true }),
                'Cumulative PnL',
              ]}
            />

            <Area
              type="monotone"
              dataKey="cumulativePnl"
              stroke={strokeColor}
              strokeWidth={2.2}
              fill={`url(#${gradientId})`}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
