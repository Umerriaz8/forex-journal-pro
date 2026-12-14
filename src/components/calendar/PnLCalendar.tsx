'use client';

import React, { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  buildDailyCalendarMap,
  calculateMonthlySummary,
  formatMonthKey,
} from '@/lib/calculations/calendar';
import { formatCurrency } from '@/lib/utils/currency';
import { Trade } from '@/types/trading';
import { cn } from '@/lib/utils';

interface PnLCalendarProps {
  trades: Trade[];
  initialYear?: number;
  initialMonthZeroIndexed?: number;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function toDateKey(year: number, monthZeroIndexed: number, day: number): string {
  const m = String(monthZeroIndexed + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function PnLCalendar({
  trades,
  initialYear = 2026,
  initialMonthZeroIndexed = 11, // December
}: PnLCalendarProps) {
  const [year, setYear] = useState(initialYear);
  const [month, setMonth] = useState(initialMonthZeroIndexed);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const dailyMap = useMemo(() => buildDailyCalendarMap(trades), [trades]);
  const summary = useMemo(
    () => calculateMonthlySummary(dailyMap, year, month),
    [dailyMap, year, month]
  );

  const monthKey = formatMonthKey(year, month);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ day: number | null; dateKey: string | null }> = [];

    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ day: null, dateKey: null });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({
        day,
        dateKey: toDateKey(year, month, day),
      });
    }

    while (cells.length % 7 !== 0) {
      cells.push({ day: null, dateKey: null });
    }

    return cells;
  }, [year, month]);

  const activeSelectedDate = useMemo(() => {
    if (selectedDate && selectedDate.startsWith(`${monthKey}-`)) {
      return selectedDate;
    }
    const firstTradeDayInMonth = Object.keys(dailyMap)
      .filter((d) => d.startsWith(`${monthKey}-`))
      .sort()[0];
    return firstTradeDayInMonth ?? toDateKey(year, month, 1);
  }, [selectedDate, monthKey, dailyMap, year, month]);

  const selectedDayData = dailyMap[activeSelectedDate] ?? null;

  const handlePrevMonth = () => {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else {
      setMonth((m) => m + 1);
    }
  };

  return (
    <div className="space-y-6">
      {/* Monthly Summary Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-800/80 bg-[#0c1220] p-4">
          <p className="text-xs font-medium text-slate-400">Monthly Net PnL</p>
          <p
            className={cn(
              'mt-1.5 font-mono text-xl font-bold tabular-nums',
              summary.netPnl > 0
                ? 'text-emerald-400'
                : summary.netPnl < 0
                ? 'text-rose-400'
                : 'text-slate-200'
            )}
          >
            {formatCurrency(summary.netPnl, 'USD', { showSign: true })}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {MONTH_NAMES[month]} {year} • {summary.totalTrades} closed trades
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#0c1220] p-4">
          <p className="text-xs font-medium text-slate-400">Green vs Red Days</p>
          <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-white">
            <span className="text-emerald-400">{summary.greenDays}G</span>
            <span className="mx-1.5 text-slate-600">/</span>
            <span className="text-rose-400">{summary.redDays}R</span>
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {summary.activeTradingDays} active trading days
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#0c1220] p-4">
          <p className="text-xs font-medium text-slate-400">Best Session Day</p>
          <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-emerald-400">
            {summary.bestDayPnl !== null && summary.bestDayPnl > 0
              ? formatCurrency(summary.bestDayPnl, 'USD', { showSign: true })
              : '$0.00'}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">Highest daily net profit</p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#0c1220] p-4">
          <p className="text-xs font-medium text-slate-400">Worst Session Day</p>
          <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-rose-400">
            {summary.worstDayPnl !== null && summary.worstDayPnl < 0
              ? formatCurrency(summary.worstDayPnl, 'USD')
              : '$0.00'}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">Largest daily net drawdown</p>
        </div>
      </section>

      {/* Main Calendar + Selected Day Breakdown */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2 rounded-xl border border-slate-800/80 bg-[#0c1220] p-4 sm:p-5">
          {/* Header & Month Controls */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-[#090d16] text-emerald-400">
                <CalendarIcon className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white sm:text-base">
                  {MONTH_NAMES[month]} {year}
                </h2>
                <p className="text-xs text-slate-400">
                  Click any trading day to inspect executions
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Previous month"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-[#090d16] text-slate-300 hover:border-slate-700 hover:text-white transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setYear(initialYear);
                  setMonth(initialMonthZeroIndexed);
                }}
                className="h-8 rounded-lg border border-slate-800 bg-[#090d16] px-3 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white transition-colors"
              >
                Dec 2026
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Next month"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-[#090d16] text-slate-300 hover:border-slate-700 hover:text-white transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-medium text-slate-400 mb-2">
            {WEEKDAYS.map((label) => (
              <div key={label} className="py-1">
                {label}
              </div>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-2">
            {calendarCells.map((cell, idx) => {
              if (!cell.day || !cell.dateKey) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="min-h-[82px] rounded-lg border border-slate-900/60 bg-[#090d16]/40"
                  />
                );
              }

              const daySummary = dailyMap[cell.dateKey];
              const hasTrades = Boolean(daySummary && daySummary.tradeCount > 0);
              const isPositive = (daySummary?.netPnl ?? 0) > 0;
              const isNegative = (daySummary?.netPnl ?? 0) < 0;
              const isSelected = activeSelectedDate === cell.dateKey;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateKey)}
                  className={cn(
                    'flex min-h-[82px] flex-col justify-between rounded-lg border p-2 text-left transition-all',
                    !hasTrades &&
                      'border-slate-800/60 bg-[#090d16]/70 text-slate-400 hover:border-slate-700',
                    hasTrades &&
                      isPositive &&
                      'border-emerald-500/35 bg-emerald-500/10 hover:border-emerald-400/60',
                    hasTrades &&
                      isNegative &&
                      'border-rose-500/35 bg-rose-500/10 hover:border-rose-400/60',
                    hasTrades &&
                      !isPositive &&
                      !isNegative &&
                      'border-slate-700 bg-slate-800/40',
                    isSelected && 'ring-2 ring-emerald-400/80 border-emerald-400'
                  )}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-slate-200">
                      {cell.day}
                    </span>
                    {hasTrades && (
                      <span className="rounded bg-slate-900/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                        {daySummary.tradeCount}T
                      </span>
                    )}
                  </div>

                  {hasTrades ? (
                    <div className="mt-1">
                      <div
                        className={cn(
                          'font-mono text-xs font-bold tabular-nums truncate',
                          isPositive
                            ? 'text-emerald-400'
                            : isNegative
                            ? 'text-rose-400'
                            : 'text-slate-300'
                        )}
                      >
                        {formatCurrency(daySummary.netPnl, 'USD', { showSign: true })}
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-400">
                        {daySummary.winningTrades}W / {daySummary.losingTrades}L
                      </div>
                    </div>
                  ) : (
                    <span className="text-[10px] text-slate-600">No trades</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Trade Breakdown */}
        <div className="rounded-xl border border-slate-800/80 bg-[#0c1220] p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3.5">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-400">
                  Selected Day
                </p>
                <h3 className="mt-0.5 font-mono text-sm font-semibold text-white">
                  {activeSelectedDate}
                </h3>
              </div>

              {selectedDayData ? (
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-xs font-bold tabular-nums',
                    selectedDayData.netPnl >= 0
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-rose-500/15 text-rose-400'
                  )}
                >
                  {selectedDayData.netPnl >= 0 ? (
                    <TrendingUp className="h-3.5 w-3.5" />
                  ) : (
                    <TrendingDown className="h-3.5 w-3.5" />
                  )}
                  {formatCurrency(selectedDayData.netPnl, 'USD', { showSign: true })}
                </span>
              ) : (
                <span className="rounded-md bg-slate-800/80 px-2 py-1 font-mono text-xs text-slate-400">
                  $0.00
                </span>
              )}
            </div>

            {selectedDayData && selectedDayData.trades.length > 0 ? (
              <div className="mt-4 space-y-3">
                {selectedDayData.trades.map((trade) => {
                  const isWin = trade.net_pnl >= 0;
                  return (
                    <div
                      key={trade.id}
                      className="rounded-lg border border-slate-800/80 bg-[#090d16] p-3"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-white">
                            {trade.pair}
                          </span>
                          <span
                            className={cn(
                              'rounded px-1.5 py-0.5 text-[10px] font-semibold',
                              trade.direction === 'BUY'
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : 'bg-rose-500/15 text-rose-400'
                            )}
                          >
                            {trade.direction}
                          </span>
                        </div>
                        <span
                          className={cn(
                            'font-mono text-xs font-bold tabular-nums',
                            isWin ? 'text-emerald-400' : 'text-rose-400'
                          )}
                        >
                          {formatCurrency(trade.net_pnl, 'USD', { showSign: true })}
                        </span>
                      </div>

                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                        <span>{trade.strategy_name ?? 'Uncategorized'}</span>
                        <span className="font-mono">{trade.lot_size} lots</span>
                      </div>

                      {trade.notes && (
                        <p className="mt-2 border-t border-slate-800/70 pt-2 text-[11px] leading-relaxed text-slate-400">
                          {trade.notes}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="mt-8 rounded-lg border border-dashed border-slate-800 bg-[#090d16]/60 p-6 text-center">
                <p className="text-xs font-medium text-slate-300">
                  No closed trades logged on {activeSelectedDate}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Select a highlighted green or red day to view executions.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}