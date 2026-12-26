'use client';


import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Download,
  FileSpreadsheet,
  FileText,
  Flame,
} from 'lucide-react';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { useTrades } from '@/hooks/useTrades';
import { cn } from '@/lib/utils';
import { formatCurrency, formatNumber } from '@/lib/utils/currency';
import { Trade } from '@/types/trading';

function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function toCsvValue(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  const escaped = str.replaceAll('"', '""');
  return `"${escaped}"`;
}

export default function ReportsPage() {
  const { trades } = useTrades();
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const closedTrades = useMemo(() => {
    return [...trades]
      .filter((t) => t.status === 'CLOSED')
      .sort((a, b) => (a.trade_date ?? "").localeCompare(b.trade_date ?? ""));
  }, []);

  const stats = useMemo(() => {
    let currentWinStreak = 0;
    let maxWinStreak = 0;
    let currentLossStreak = 0;
    let maxLossStreak = 0;

    let bestTrade: Trade | null = null;
    let worstTrade: Trade | null = null;

    const mistakeCounts = new Map<string, number>();

    for (const trade of closedTrades) {
      if (trade.net_pnl > 0) {
        currentWinStreak += 1;
        currentLossStreak = 0;
        if (currentWinStreak > maxWinStreak) {
          maxWinStreak = currentWinStreak;
        }
      } else if (trade.net_pnl < 0) {
        currentLossStreak += 1;
        currentWinStreak = 0;
        if (currentLossStreak > maxLossStreak) {
          maxLossStreak = currentLossStreak;
        }
      } else {
        currentWinStreak = 0;
        currentLossStreak = 0;
      }

      if (!bestTrade || trade.net_pnl > bestTrade.net_pnl) {
        bestTrade = trade;
      }
      if (!worstTrade || trade.net_pnl < worstTrade.net_pnl) {
        worstTrade = trade;
      }

      for (const mistake of trade.mistakes ?? []) {
        const clean = mistake.trim();
        if (!clean) continue;
        mistakeCounts.set(clean, (mistakeCounts.get(clean) ?? 0) + 1);
      }
    }

    const totalNetPnl = closedTrades.reduce((s, t) => s + t.net_pnl, 0);
    const totalFees = closedTrades.reduce(
      (s, t) => s + (t.commission ?? 0) + (t.swap ?? 0),
      0
    );
    const avgDiscipline =
      closedTrades.length > 0
        ? closedTrades.reduce((s, t) => s + (t.discipline_rating ?? 0), 0) /
          closedTrades.length
        : 0;

    const topMistakes = Array.from(mistakeCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    return {
      totalNetPnl,
      totalFees,
      maxWinStreak,
      maxLossStreak,
      bestTrade,
      worstTrade,
      avgDiscipline,
      topMistakes,
    };
  }, [closedTrades]);

  const handleExportCsv = () => {
    const headers = [
      'id',
      'pair',
      'direction',
      'status',
      'trade_date',
      'session',
      'strategy_name',
      'entry_price',
      'exit_price',
      'lot_size',
      'gross_pnl',
      'commission',
      'swap',
      'net_pnl',
      'pre_trade_emotion',
      'discipline_rating',
      'mistakes',
    ];

    const rows = trades.map((t) =>
      [
        toCsvValue(t.id),
        toCsvValue(t.pair),
        toCsvValue(t.direction),
        toCsvValue(t.status),
        toCsvValue(t.trade_date),
        toCsvValue(t.session),
        toCsvValue(t.strategy_name ?? ''),
        toCsvValue(t.entry_price),
        toCsvValue(t.exit_price ?? ''),
        toCsvValue(t.lot_size),
        toCsvValue(t.gross_pnl),
        toCsvValue(t.commission),
        toCsvValue(t.swap),
        toCsvValue(t.net_pnl),
        toCsvValue(t.pre_trade_emotion),
        toCsvValue(t.discipline_rating),
        toCsvValue((t.mistakes ?? []).join(' | ')),
      ].join(',')
    );

    const csvContent = [headers.join(','), ...rows].join('\n');
    triggerFileDownload(
      csvContent,
      'forex-journal-pro-report.csv',
      'text/csv;charset=utf-8;'
    );
    setExportNotice('Exported CSV report (forex-journal-pro-report.csv).');
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      totalTrades: trades.length,
      closedTradesCount: closedTrades.length,
      netPnl: stats.totalNetPnl,
      trades: trades,
    };
    triggerFileDownload(
      JSON.stringify(payload, null, 2),
      'forex-journal-pro-report.json',
      'application/json'
    );
    setExportNotice('Exported JSON report (forex-journal-pro-report.json).');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/90 bg-[#0c1220] p-4">
        <div>
          <h1 className="text-sm font-bold text-white">
            Performance & Audit Reports
          </h1>
          <p className="text-xs text-slate-400">
            Streaks, execution extremes, friction costs, and downloadable
            exports
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#090d16] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-emerald-500/50 hover:text-white"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
        </div>
      </div>

      {exportNotice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
          {exportNotice}
        </div>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Max Win Streak"
          value={`${stats.maxWinStreak} trades`}
          subValue="Consecutive closed winners"
          icon={Flame}
          tone="positive"
        />
        <MetricCard
          label="Max Loss Streak"
          value={`${stats.maxLossStreak} trades`}
          subValue="Consecutive closed losers"
          icon={AlertTriangle}
          tone={stats.maxLossStreak >= 3 ? 'negative' : 'neutral'}
        />
        <MetricCard
          label="Avg Discipline Score"
          value={`${formatNumber(stats.avgDiscipline, 1)} / 5`}
          subValue="Plan adherence rating"
          icon={Award}
          tone={stats.avgDiscipline >= 4 ? 'positive' : 'neutral'}
        />
        <MetricCard
          label="Commission + Swap"
          value={formatCurrency(stats.totalFees, 'USD', { showSign: true })}
          subValue="Total trading friction"
          icon={FileText}
          tone="neutral"
        />
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800/90 bg-[#0c1220] p-5">
          <h2 className="text-sm font-bold text-white">Extreme Trade Highlights</h2>
          <p className="mb-4 text-xs text-slate-400">
            Single largest winning and losing closed positions
          </p>

          <div className="space-y-3">
            <div className="rounded-xl border border-emerald-500/25 bg-[#090d16] p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-emerald-400">
                  Best Trade
                </span>
                <span className="font-mono font-bold text-emerald-400">
                  {stats.bestTrade
                    ? formatCurrency(stats.bestTrade.net_pnl, 'USD', {
                        showSign: true,
                      })
                    : '$0.00'}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-300">
                {stats.bestTrade
                  ? `${stats.bestTrade.pair} (${stats.bestTrade.direction}) • ${stats.bestTrade.trade_date}`
                  : 'No closed trades'}
              </p>
            </div>

            <div className="rounded-xl border border-rose-500/25 bg-[#090d16] p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-rose-400">Worst Trade</span>
                <span className="font-mono font-bold text-rose-400">
                  {stats.worstTrade
                    ? formatCurrency(stats.worstTrade.net_pnl, 'USD', {
                        showSign: true,
                      })
                    : '$0.00'}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-300">
                {stats.worstTrade
                  ? `${stats.worstTrade.pair} (${stats.worstTrade.direction}) • ${stats.worstTrade.trade_date}`
                  : 'No closed trades'}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800/90 bg-[#0c1220] p-5">
          <h2 className="text-sm font-bold text-white">Logged Mistakes Log</h2>
          <p className="mb-4 text-xs text-slate-400">
            Recurring execution errors to eliminate
          </p>

          {stats.topMistakes.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No mistakes tagged across closed trades.
            </p>
          ) : (
            <div className="space-y-2.5">
              {stats.topMistakes.map((m) => (
                <div
                  key={m.name}
                  className={cn(
                    'flex items-center justify-between rounded-xl border border-slate-800/80 bg-[#090d16] px-3.5 py-2.5 text-xs'
                  )}
                >
                  <span className="font-medium text-slate-200">{m.name}</span>
                  <span className="rounded-md bg-rose-500/15 px-2 py-0.5 font-mono font-semibold text-rose-300">
                    {m.count}x
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
