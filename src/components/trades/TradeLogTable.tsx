'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Edit3,
  Filter,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { formatCurrency, formatNumber } from '@/lib/utils/currency';
import { Trade, TradeDirection, TradeStatus } from '@/types/trading';
import { cn } from '@/lib/utils';

interface TradeLogTableProps {
  trades: Trade[];
  onAddTrade: () => void;
  onEditTrade: (trade: Trade) => void;
  onDeleteTrade: (tradeId: string) => void;
}

const SESSION_LABELS: Record<string, string> = {
  ASIAN: 'Asian',
  LONDON: 'London',
  NEW_YORK: 'New York',
  LONDON_NY_OVERLAP: 'London/NY Overlap',
  OFF_SESSION: 'Off Session',
};

export function TradeLogTable({
  trades,
  onAddTrade,
  onEditTrade,
  onDeleteTrade,
}: TradeLogTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [directionFilter, setDirectionFilter] = useState<'ALL' | TradeDirection>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | TradeStatus>('ALL');
  const [outcomeFilter, setOutcomeFilter] = useState<'ALL' | 'WIN' | 'LOSS'>('ALL');
  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null);

  const filteredTrades = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return [...trades]
      .sort((a, b) => {
        const dateCmp = (b.trade_date ?? "").localeCompare(a.trade_date ?? "");
        if (dateCmp !== 0) return dateCmp;
        return (b.created_at ?? "").localeCompare(a.created_at ?? "");
      })
      .filter((trade) => {
        if (directionFilter !== 'ALL' && trade.direction !== directionFilter) {
          return false;
        }
        if (statusFilter !== 'ALL' && trade.status !== statusFilter) {
          return false;
        }
        if (outcomeFilter === 'WIN' && trade.net_pnl <= 0) {
          return false;
        }
        if (outcomeFilter === 'LOSS' && trade.net_pnl >= 0) {
          return false;
        }
        if (!q) return true;

        const haystack = [
          trade.pair,
          trade.strategy_name ?? '',
          trade.notes ?? '',
          trade.trade_date,
          ...(trade.mistakes ?? []),
        ]
          .join(' ')
          .toLowerCase();

        return haystack.includes(q);
      });
  }, [trades, searchQuery, directionFilter, statusFilter, outcomeFilter]);

  const filteredNetPnl = useMemo(
    () => filteredTrades.reduce((acc, t) => acc + t.net_pnl, 0),
    [filteredTrades]
  );

  return (
    <div className="space-y-5">
      {/* Top Action & Filter Bar */}
      <div className="rounded-xl border border-slate-800/80 bg-[#0c1220] p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">
              Execution Ledger
            </h2>
            <p className="text-xs text-slate-400">
              Showing {filteredTrades.length} of {trades.length} logged positions • Filtered Net PnL:{' '}
              <span
                className={cn(
                  'font-mono font-semibold',
                  filteredNetPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                )}
              >
                {formatCurrency(filteredNetPnl, 'USD', { showSign: true })}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={onAddTrade}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>New Trade Entry</span>
          </button>
        </div>

        {/* Search + Filter Controls */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search pair, setup, notes..."
              className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500/60 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <select
              value={directionFilter}
              onChange={(e) =>
                setDirectionFilter(e.target.value as 'ALL' | TradeDirection)
              }
              aria-label="Filter by direction"
              className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-2.5 text-xs text-slate-200 focus:border-emerald-500/60 focus:outline-none"
            >
              <option value="ALL">All Directions</option>
              <option value="BUY">BUY Only</option>
              <option value="SELL">SELL Only</option>
            </select>
          </div>

          <select
            value={outcomeFilter}
            onChange={(e) =>
              setOutcomeFilter(e.target.value as 'ALL' | 'WIN' | 'LOSS')
            }
            aria-label="Filter by outcome"
            className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-2.5 text-xs text-slate-200 focus:border-emerald-500/60 focus:outline-none"
          >
            <option value="ALL">All Outcomes</option>
            <option value="WIN">Winners (+PnL)</option>
            <option value="LOSS">Losers (-PnL)</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'ALL' | TradeStatus)
            }
            aria-label="Filter by status"
            className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-2.5 text-xs text-slate-200 focus:border-emerald-500/60 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="CLOSED">Closed</option>
            <option value="OPEN">Open</option>
            <option value="PENDING">Pending</option>
          </select>
        </div>
      </div>

      {/* Responsive Table */}
      <div className="overflow-hidden rounded-xl border border-slate-800/80 bg-[#0c1220]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800/80 bg-[#090d16]/80 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Pair</th>
                <th className="px-4 py-3">Side</th>
                <th className="px-4 py-3">Setup / Session</th>
                <th className="px-4 py-3 text-right">Entry → Exit</th>
                <th className="px-4 py-3 text-right">Lots</th>
                <th className="px-4 py-3 text-right">R:R</th>
                <th className="px-4 py-3 text-right">Net PnL</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredTrades.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-4 py-10 text-center text-xs text-slate-400"
                  >
                    No trades match your current filter criteria.
                  </td>
                </tr>
              ) : (
                filteredTrades.map((trade) => {
                  const isWin = trade.net_pnl >= 0;
                  const realizedRR =
                    trade.risk_amount && trade.risk_amount > 0
                      ? trade.net_pnl / trade.risk_amount
                      : null;

                  return (
                    <tr
                      key={trade.id}
                      onClick={() => setSelectedTrade(trade)}
                      className="cursor-pointer transition-colors hover:bg-slate-800/35"
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-300">
                        <div>{trade.trade_date}</div>
                        {trade.entry_time && (
                          <div className="text-[10px] text-slate-500">
                            {trade.entry_time}
                            {trade.exit_time ? ` - ${trade.exit_time}` : ''}
                          </div>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 font-mono font-semibold text-white">
                        {trade.pair}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={cn(
                            'rounded px-2 py-0.5 text-[10px] font-bold',
                            trade.direction === 'BUY'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-rose-500/15 text-rose-400'
                          )}
                        >
                          {trade.direction}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-200">
                          {trade.strategy_name ?? 'Uncategorized'}
                        </div>
                        {trade.session && (
                          <div className="text-[10px] text-slate-400">
                            {SESSION_LABELS[trade.session] ?? trade.session}
                          </div>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-slate-300">
                        <span>{trade.entry_price}</span>
                        <span className="mx-1 text-slate-600">→</span>
                        <span>{trade.exit_price ?? '—'}</span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-slate-300">
                        {formatNumber(trade.lot_size, 2)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono">
                        {realizedRR !== null ? (
                          <span
                            className={
                              realizedRR >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }
                          >
                            {realizedRR >= 0 ? '+' : ''}
                            {formatNumber(realizedRR, 2)}R
                          </span>
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-bold tabular-nums">
                        <span
                          className={
                            isWin ? 'text-emerald-400' : 'text-rose-400'
                          }
                        >
                          {formatCurrency(trade.net_pnl, 'USD', { showSign: true })}
                        </span>
                      </td>

                      <td
                        className="whitespace-nowrap px-4 py-3 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditTrade(trade)}
                            title="Edit trade"
                            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTrade(trade.id)}
                            title="Delete trade"
                            className="rounded-md p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400 transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Slide-over Trade Detail Inspector */}
      {selectedTrade && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setSelectedTrade(null)}
          />
          <div className="relative z-10 flex h-full w-full max-w-md flex-col justify-between overflow-y-auto border-l border-slate-800 bg-[#0c1220] p-5 text-slate-100 shadow-2xl">
            <div>
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-mono text-base font-bold text-white">
                      {selectedTrade.pair}
                    </h3>
                    <span
                      className={cn(
                        'rounded px-2 py-0.5 text-[10px] font-bold',
                        selectedTrade.direction === 'BUY'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-rose-500/15 text-rose-400'
                      )}
                    >
                      {selectedTrade.direction}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {selectedTrade.trade_date} • {selectedTrade.strategy_name ?? 'Uncategorized'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedTrade(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* PnL Banner */}
              <div className="mt-4 rounded-xl border border-slate-800 bg-[#090d16] p-4">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">
                  Realized Net PnL
                </p>
                <p
                  className={cn(
                    'mt-1 font-mono text-2xl font-bold tabular-nums',
                    selectedTrade.net_pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  )}
                >
                  {formatCurrency(selectedTrade.net_pnl, 'USD', { showSign: true })}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Gross: {formatCurrency(selectedTrade.gross_pnl, 'USD', { showSign: true })} •
                  Comm: {formatCurrency(selectedTrade.commission, 'USD')} •
                  Swap: {formatCurrency(selectedTrade.swap, 'USD')}
                </p>
              </div>

              {/* Execution Specs */}
              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-slate-800/80 bg-[#090d16] p-3">
                  <span className="text-slate-400">Entry Price</span>
                  <p className="mt-0.5 font-mono font-semibold text-white">
                    {selectedTrade.entry_price}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800/80 bg-[#090d16] p-3">
                  <span className="text-slate-400">Exit Price</span>
                  <p className="mt-0.5 font-mono font-semibold text-white">
                    {selectedTrade.exit_price ?? '—'}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800/80 bg-[#090d16] p-3">
                  <span className="text-slate-400">Stop Loss / TP</span>
                  <p className="mt-0.5 font-mono font-semibold text-white">
                    {selectedTrade.stop_loss ?? '—'} / {selectedTrade.take_profit ?? '—'}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800/80 bg-[#090d16] p-3">
                  <span className="text-slate-400">Position Size</span>
                  <p className="mt-0.5 font-mono font-semibold text-white">
                    {selectedTrade.lot_size} lots
                  </p>
                </div>
              </div>

              {/* Psychology & Discipline */}
              <div className="mt-4 rounded-xl border border-slate-800/80 bg-[#090d16] p-3.5 text-xs space-y-2">
                <p className="font-semibold text-slate-200">Psychology & Discipline</p>
                <div className="flex justify-between text-slate-400">
                  <span>Pre-Trade Emotion:</span>
                  <span className="font-medium text-slate-200">
                    {selectedTrade.pre_trade_emotion ?? '—'}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Post-Trade Emotion:</span>
                  <span className="font-medium text-slate-200">
                    {selectedTrade.post_trade_emotion ?? '—'}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Confidence / Discipline:</span>
                  <span className="font-mono text-slate-200">
                    {selectedTrade.confidence_rating ?? '—'}/5 •{' '}
                    {selectedTrade.discipline_rating ?? '—'}/5
                  </span>
                </div>
              </div>

              {/* Mistakes */}
              {selectedTrade.mistakes.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-semibold text-rose-400 mb-1.5">
                    Logged Mistakes
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedTrade.mistakes.map((mistake) => (
                      <span
                        key={mistake}
                        className="rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[11px] text-rose-300"
                      >
                        {mistake}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Notes */}
              {selectedTrade.notes && (
                <div className="mt-4">
                  <p className="text-xs font-semibold text-slate-300 mb-1">
                    Execution Notes
                  </p>
                  <p className="rounded-lg border border-slate-800/80 bg-[#090d16] p-3 text-xs leading-relaxed text-slate-300">
                    {selectedTrade.notes}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center gap-2 border-t border-slate-800 pt-4">
              <button
                type="button"
                onClick={() => {
                  const target = selectedTrade;
                  setSelectedTrade(null);
                  onEditTrade(target);
                }}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit Position</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedTrade(null)}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                <span>Close</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
