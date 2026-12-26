'use client';

import React from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Award,
  Flame,
  Gauge,
  Percent,
  Scale,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { EquityCurveChart } from '@/components/charts/EquityCurveChart';
import { MetricCard } from '@/components/dashboard/MetricCard';
import {
  buildEquityCurve,
  calculateDashboardMetrics,
} from '@/lib/calculations/metrics';
import { useTrades } from '@/hooks/useTrades';
import { formatCurrency, formatNumber, formatPercent } from '@/lib/utils/currency';

export default function DashboardPage() {
  const { trades } = useTrades();
  const metrics = calculateDashboardMetrics(trades);
  const equityData = buildEquityCurve(trades);

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Net PnL"
          value={formatCurrency(metrics.netPnl, 'USD', { showSign: true })}
          subValue={`Gross Profit ${formatCurrency(metrics.grossProfit, 'USD')} • Fees & Swap applied`}
          icon={metrics.netPnl >= 0 ? TrendingUp : TrendingDown}
          tone={metrics.netPnl >= 0 ? 'positive' : 'negative'}
        />

        <MetricCard
          label="Win Rate"
          value={formatPercent(metrics.winRate)}
          subValue={`${metrics.winningTrades}W / ${metrics.losingTrades}L (${metrics.totalTrades} closed trades)`}
          icon={Percent}
          tone={metrics.winRate >= 50 ? 'positive' : 'neutral'}
        />

        <MetricCard
          label="Profit Factor"
          value={formatNumber(metrics.profitFactor, 2)}
          subValue={
            metrics.profitFactor >= 1.5
              ? 'Strong positive expectancy'
              : 'Monitor risk-to-reward ratio'
          }
          icon={Scale}
          tone={metrics.profitFactor >= 1 ? 'positive' : 'negative'}
        />

        <MetricCard
          label="Max Drawdown"
          value={formatCurrency(metrics.maxDrawdown, 'USD')}
          subValue={`${formatPercent(metrics.maxDrawdownPercent)} from peak equity`}
          icon={Gauge}
          tone={metrics.maxDrawdown > 0 ? 'negative' : 'neutral'}
        />
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Average Win"
          value={formatCurrency(metrics.averageWin, 'USD', { showSign: true })}
          subValue={`Gross Wins: ${formatCurrency(metrics.grossProfit, 'USD')}`}
          icon={ArrowUpRight}
          tone="positive"
        />

        <MetricCard
          label="Average Loss"
          value={formatCurrency(metrics.averageLoss, 'USD')}
          subValue={`Gross Loss: ${formatCurrency(metrics.grossLoss, 'USD')}`}
          icon={ArrowDownRight}
          tone="negative"
        />

        <MetricCard
          label="Average R:R"
          value={`${formatNumber(metrics.averageRR, 2)}R`}
          subValue="Realized net PnL vs initial risk"
          icon={Award}
          tone={metrics.averageRR >= 0 ? 'positive' : 'negative'}
        />

        <MetricCard
          label="Current Streak"
          value={
            metrics.currentStreak.type === 'NONE'
              ? '0'
              : `${metrics.currentStreak.count} ${metrics.currentStreak.type === 'WIN' ? 'Wins' : 'Losses'}`
          }
          subValue={`Total Closed Trades: ${metrics.totalTrades}`}
          icon={metrics.currentStreak.type === 'WIN' ? Flame : Activity}
          tone={
            metrics.currentStreak.type === 'WIN'
              ? 'positive'
              : metrics.currentStreak.type === 'LOSS'
              ? 'negative'
              : 'neutral'
          }
        />
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <EquityCurveChart data={equityData} />
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#0c1220] p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white sm:text-base">
                Recent Executions
              </h2>
              <p className="text-xs text-slate-400">Latest logged positions</p>
            </div>
            <span className="rounded-md bg-slate-800/80 px-2 py-1 font-mono text-xs text-slate-300">
              {trades.length}
            </span>
          </div>

          <div className="space-y-2.5">
            {trades.slice(0, 5).map((trade) => {
              const isWin = trade.net_pnl >= 0;
              return (
                <div
                  key={trade.id}
                  className="flex items-center justify-between rounded-lg border border-slate-800/70 bg-[#090d16] px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-white">
                        {trade.pair}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          trade.direction === 'BUY'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-rose-500/15 text-rose-400'
                        }`}
                      >
                        {trade.direction}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-slate-400">
                      {trade.trade_date} • {trade.strategy_name ?? 'Uncategorized'}
                    </p>
                  </div>

                  <span
                    className={`font-mono text-xs font-bold tabular-nums ${
                      isWin ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {formatCurrency(trade.net_pnl, 'USD', { showSign: true })}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}