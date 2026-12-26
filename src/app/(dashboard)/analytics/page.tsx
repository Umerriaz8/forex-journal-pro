'use client';


import React, { useMemo } from 'react';
import {
  Activity,
  Brain,
  Clock,
  Layers,
  Target,
  TrendingUp,
} from 'lucide-react';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { useTrades } from '@/hooks/useTrades';
import { cn } from '@/lib/utils';
import { formatCurrency, formatNumber } from '@/lib/utils/currency';
import { Trade } from '@/types/trading';

interface BucketStat {
  key: string;
  label: string;
  tradesCount: number;
  wins: number;
  netPnl: number;
  winRate: number;
}

function buildStats(
  trades: Trade[],
  extractor: (trade: Trade) => string | null | undefined
): BucketStat[] {
  const map = new Map<
    string,
    { tradesCount: number; wins: number; netPnl: number }
  >();

  for (const trade of trades) {
    const rawKey = extractor(trade);
    const k = rawKey && rawKey.trim().length > 0 ? rawKey.trim() : 'UNASSIGNED';
    const current = map.get(k) ?? { tradesCount: 0, wins: 0, netPnl: 0 };
    current.tradesCount += 1;
    if (trade.net_pnl > 0) current.wins += 1;
    current.netPnl = Number((current.netPnl + trade.net_pnl).toFixed(2));
    map.set(k, current);
  }

  return Array.from(map.entries())
    .map(([key, val]) => ({
      key,
      label: key.replaceAll('_', ' '),
      tradesCount: val.tradesCount,
      wins: val.wins,
      netPnl: val.netPnl,
      winRate: val.tradesCount > 0 ? (val.wins / val.tradesCount) * 100 : 0,
    }))
    .sort((a, b) => b.netPnl - a.netPnl);
}

export default function AnalyticsPage() {
  const { trades } = useTrades();
  const closedTrades = useMemo(
    () => trades.filter((t) => t.status === 'CLOSED'),
    []
  );

  const overview = useMemo(() => {
    const netPnl = closedTrades.reduce((sum, t) => sum + t.net_pnl, 0);
    const winners = closedTrades.filter((t) => t.net_pnl > 0);
    const losers = closedTrades.filter((t) => t.net_pnl < 0);

    const avgWin =
      winners.length > 0
        ? winners.reduce((s, t) => s + t.net_pnl, 0) / winners.length
        : 0;
    const avgLoss =
      losers.length > 0
        ? Math.abs(losers.reduce((s, t) => s + t.net_pnl, 0) / losers.length)
        : 0;

    const expectancy =
      closedTrades.length > 0 ? netPnl / closedTrades.length : 0;
    const avgRR = avgLoss > 0 ? avgWin / avgLoss : 0;

    return {
      netPnl,
      avgWin,
      avgLoss,
      expectancy,
      avgRR,
    };
  }, [closedTrades]);

  const bySession = useMemo(
    () => buildStats(closedTrades, (t) => t.session),
    [closedTrades]
  );

  const byStrategy = useMemo(
    () => buildStats(closedTrades, (t) => t.strategy_name),
    [closedTrades]
  );

  const byPair = useMemo(
    () => buildStats(closedTrades, (t) => t.pair),
    [closedTrades]
  );

  const byEmotion = useMemo(
    () => buildStats(closedTrades, (t) => t.pre_trade_emotion),
    [closedTrades]
  );

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Trade Expectancy"
          value={formatCurrency(overview.expectancy, 'USD', { showSign: true })}
          subValue={`Across ${closedTrades.length} closed trades`}
          icon={Target}
          tone={overview.expectancy >= 0 ? 'positive' : 'negative'}
        />
        <MetricCard
          label="Avg Winner"
          value={formatCurrency(overview.avgWin, 'USD', { showSign: true })}
          subValue="Average winning trade"
          icon={TrendingUp}
          tone="positive"
        />
        <MetricCard
          label="Avg Loser"
          value={formatCurrency(-overview.avgLoss, 'USD', { showSign: true })}
          subValue="Average losing trade"
          icon={Activity}
          tone="negative"
        />
        <MetricCard
          label="Realized R : R Ratio"
          value={
            overview.avgRR > 0 ? `${formatNumber(overview.avgRR, 2)}R` : '0.00R'
          }
          subValue="Avg win vs avg loss magnitude"
          icon={Layers}
          tone={overview.avgRR >= 1.5 ? 'positive' : 'neutral'}
        />
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <BreakdownCard
          title="Session Performance"
          subtitle="Net PnL & win rate across trading sessions"
          icon={<Clock className="h-4 w-4 text-emerald-400" />}
          items={bySession}
        />

        <BreakdownCard
          title="Strategy / Setup Breakdown"
          subtitle="Edge comparison by execution model"
          icon={<Target className="h-4 w-4 text-emerald-400" />}
          items={byStrategy}
        />

        <BreakdownCard
          title="Currency Pair Breakdown"
          subtitle="Instrument-level profitability & consistency"
          icon={<TrendingUp className="h-4 w-4 text-emerald-400" />}
          items={byPair}
        />

        <BreakdownCard
          title="Pre-Trade Psychology"
          subtitle="How mindset & emotions correlate with outcomes"
          icon={<Brain className="h-4 w-4 text-emerald-400" />}
          items={byEmotion}
        />
      </section>
    </div>
  );
}

interface BreakdownCardProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  items: BucketStat[];
}

function BreakdownCard({
  title,
  subtitle,
  icon,
  items,
}: BreakdownCardProps) {
  const maxAbsPnl = useMemo(() => {
    const highest = Math.max(...items.map((i) => Math.abs(i.netPnl)), 0);
    return highest > 0 ? highest : 1;
  }, [items]);

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-[#0c1220] p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-white">{title}</h2>
          <p className="text-xs text-slate-400">{subtitle}</p>
        </div>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-[#090d16]">
          {icon}
        </div>
      </div>

      {items.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-500">
          No closed trade data available yet.
        </p>
      ) : (
        <div className="space-y-3.5">
          {items.map((item) => {
            const widthPct = Math.min(
              100,
              Math.max(6, (Math.abs(item.netPnl) / maxAbsPnl) * 100)
            );
            const isPositive = item.netPnl >= 0;

            return (
              <div
                key={item.key}
                className="rounded-xl border border-slate-800/70 bg-[#090d16] p-3"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-100">
                      {item.label}
                    </span>
                    <span className="rounded bg-slate-800/90 px-1.5 py-0.5 font-mono text-[11px] text-slate-400">
                      {item.tradesCount} {item.tradesCount === 1 ? 'trade' : 'trades'} •{' '}
                      {formatNumber(item.winRate, 0)}% WR
                    </span>
                  </div>

                  <span
                    className={cn(
                      'font-mono font-bold tabular-nums',
                      isPositive ? 'text-emerald-400' : 'text-rose-400'
                    )}
                  >
                    {formatCurrency(item.netPnl, 'USD', { showSign: true })}
                  </span>
                </div>

                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all',
                      isPositive ? 'bg-emerald-500' : 'bg-rose-500'
                    )}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}