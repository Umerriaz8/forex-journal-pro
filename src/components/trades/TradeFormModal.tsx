'use client';

import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { formatCurrency } from '@/lib/utils/currency';
import {
  EmotionState,
  TradingSession,
  Trade,
  TradeDirection,
  TradeStatus,
} from '@/types/trading';
import { cn } from '@/lib/utils';

export type TradeFormInput = Omit<Trade, 'id' | 'created_at' | 'updated_at'>;

interface TradeFormModalProps {
  isOpen: boolean;
  initialTrade?: Trade | null;
  onClose: () => void;
  onSave: (data: TradeFormInput, existingId?: string) => void;
}

const SESSIONS: Array<{ value: TradingSession; label: string }> = [
  { value: 'LONDON', label: 'London' },
  { value: 'NEW_YORK', label: 'New York' },
  { value: 'ASIAN', label: 'Asian' },
];

const EMOTIONS: Array<{ value: EmotionState; label: string }> = [
  { value: 'CALM', label: 'Calm' },
  { value: 'CONFIDENT', label: 'Confident' },
  { value: 'ANXIOUS', label: 'Anxious' },
  { value: 'FOMO', label: 'FOMO' },
  { value: 'REVENGE', label: 'Revenge' },
  { value: 'GREEDY', label: 'Greedy' },
  { value: 'TIRED', label: 'Tired' },
];

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseRequiredNumber(raw: string, fallback = 0): number {
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function TradeFormModal({
  isOpen,
  initialTrade,
  onClose,
  onSave,
}: TradeFormModalProps) {
  if (!isOpen) return null;

  return (
    <TradeFormInner
      key={initialTrade?.id ?? 'new-trade'}
      initialTrade={initialTrade}
      onClose={onClose}
      onSave={onSave}
    />
  );
}

interface TradeFormInnerProps {
  initialTrade?: Trade | null;
  onClose: () => void;
  onSave: (data: TradeFormInput, existingId?: string) => void;
}

function TradeFormInner({
  initialTrade,
  onClose,
  onSave,
}: TradeFormInnerProps) {
  const [pair, setPair] = useState(initialTrade?.pair ?? 'EUR/USD');
  const [direction, setDirection] = useState<TradeDirection>(
    initialTrade?.direction ?? 'BUY'
  );
  const [status, setStatus] = useState<TradeStatus>(
    initialTrade?.status ?? 'CLOSED'
  );
  const [tradeDate, setTradeDate] = useState(
    initialTrade?.trade_date ?? '2026-12-14'
  );
  const [entryTime, setEntryTime] = useState(initialTrade?.entry_time ?? '14:00');
  const [exitTime, setExitTime] = useState(initialTrade?.exit_time ?? '15:30');
  const [entryPrice, setEntryPrice] = useState(
    initialTrade ? String(initialTrade.entry_price) : '1.08500'
  );
  const [exitPrice, setExitPrice] = useState(
    initialTrade?.exit_price !== null && initialTrade?.exit_price !== undefined
      ? String(initialTrade.exit_price)
      : '1.08900'
  );
  const [stopLoss, setStopLoss] = useState(
    initialTrade?.stop_loss !== null && initialTrade?.stop_loss !== undefined
      ? String(initialTrade.stop_loss)
      : '1.08300'
  );
  const [takeProfit, setTakeProfit] = useState(
    initialTrade?.take_profit !== null && initialTrade?.take_profit !== undefined
      ? String(initialTrade.take_profit)
      : '1.09000'
  );
  const [lotSize, setLotSize] = useState(
    initialTrade ? String(initialTrade.lot_size) : '1.00'
  );
  const [grossPnl, setGrossPnl] = useState(
    initialTrade ? String(initialTrade.gross_pnl) : '400'
  );
  const [commission, setCommission] = useState(
    initialTrade ? String(initialTrade.commission) : '-7'
  );
  const [swap, setSwap] = useState(
    initialTrade ? String(initialTrade.swap) : '0'
  );
  const [riskAmount, setRiskAmount] = useState(
    initialTrade?.risk_amount !== null && initialTrade?.risk_amount !== undefined
      ? String(initialTrade.risk_amount)
      : '200'
  );
  const [strategyName, setStrategyName] = useState(
    initialTrade?.strategy_name ?? 'London Breakout'
  );
  const [session, setSession] = useState<TradingSession>(
    initialTrade?.session ?? 'LONDON'
  );
  const [preEmotion, setPreEmotion] = useState<EmotionState>(
    initialTrade?.pre_trade_emotion ?? 'CONFIDENT'
  );
  const [postEmotion, setPostEmotion] = useState<EmotionState>(
    initialTrade?.post_trade_emotion ?? 'CALM'
  );
  const [mistakesText, setMistakesText] = useState(
    initialTrade?.mistakes.join(', ') ?? ''
  );
  const [notes, setNotes] = useState(initialTrade?.notes ?? '');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const computedNetPnl = useMemo(() => {
    const g = parseRequiredNumber(grossPnl, 0);
    const c = parseRequiredNumber(commission, 0);
    const s = parseRequiredNumber(swap, 0);
    return Number((g + c + s).toFixed(2));
  }, [grossPnl, commission, swap]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPair = pair.trim().toUpperCase();
    if (!cleanPair) {
      setErrorMsg('Please enter a currency pair or instrument (e.g. EUR/USD).');
      return;
    }
    if (!tradeDate.trim()) {
      setErrorMsg('Please select a valid trade date.');
      return;
    }

    const parsedEntry = parseRequiredNumber(entryPrice, NaN);
    const parsedLots = parseRequiredNumber(lotSize, NaN);
    if (!Number.isFinite(parsedEntry) || parsedEntry <= 0) {
      setErrorMsg('Entry price must be greater than 0.');
      return;
    }
    if (!Number.isFinite(parsedLots) || parsedLots <= 0) {
      setErrorMsg('Lot size must be greater than 0.');
      return;
    }

    const parsedGross = parseRequiredNumber(grossPnl, 0);
    const parsedComm = parseRequiredNumber(commission, 0);
    const parsedSwap = parseRequiredNumber(swap, 0);
    const parsedNet = Number((parsedGross + parsedComm + parsedSwap).toFixed(2));

    const parsedMistakes = mistakesText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    const payload: TradeFormInput = {
      user_id: initialTrade?.user_id ?? 'local-user',
      pair: cleanPair,
      direction,
      status,
      trade_date: tradeDate.trim(),
      entry_time: entryTime.trim() || null,
      exit_time: exitTime.trim() || null,
      entry_price: parsedEntry,
      exit_price: parseOptionalNumber(exitPrice),
      stop_loss: parseOptionalNumber(stopLoss),
      take_profit: parseOptionalNumber(takeProfit),
      lot_size: parsedLots,
      gross_pnl: parsedGross,
      commission: parsedComm,
      swap: parsedSwap,
      net_pnl: parsedNet,
      risk_amount: parseOptionalNumber(riskAmount),
      strategy_name: strategyName.trim() || null,
      session,
      pre_trade_emotion: preEmotion,
      post_trade_emotion: postEmotion,
      confidence_rating: initialTrade?.confidence_rating ?? 4,
      discipline_rating: initialTrade?.discipline_rating ?? 4,
      mistakes: parsedMistakes,
      notes: notes.trim() || null,
      screenshots: initialTrade?.screenshots ?? [],
    };

    onSave(payload, initialTrade?.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-800 bg-[#0c1220] p-5 text-slate-100 shadow-2xl sm:p-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-base font-bold text-white">
              {initialTrade ? `Edit Trade • ${initialTrade.pair}` : 'Log New Trade'}
            </h2>
            <p className="text-xs text-slate-400">
              Net PnL automatically calculates from Gross PnL + Commission + Swap
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          {errorMsg && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-rose-300">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-slate-400">Pair</label>
              <input
                type="text"
                value={pair}
                onChange={(e) => setPair(e.target.value)}
                placeholder="EUR/USD"
                className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-2.5 font-mono text-white focus:border-emerald-500/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-slate-400">Direction</label>
              <select
                value={direction}
                onChange={(e) => setDirection(e.target.value as TradeDirection)}
                className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-2.5 text-white focus:border-emerald-500/60 focus:outline-none"
              >
                <option value="BUY">BUY</option>
                <option value="SELL">SELL</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-slate-400">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TradeStatus)}
                className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-2.5 text-white focus:border-emerald-500/60 focus:outline-none"
              >
                <option value="CLOSED">CLOSED</option>
                <option value="OPEN">OPEN</option>
                <option value="PENDING">PENDING</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-slate-400">Trade Date</label>
              <input
                type="date"
                value={tradeDate}
                onChange={(e) => setTradeDate(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-2.5 font-mono text-white focus:border-emerald-500/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div>
              <label className="mb-1 block text-slate-400">Entry Price</label>
              <input
                type="number"
                step="any"
                value={entryPrice}
                onChange={(e) => setEntryPrice(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-2.5 font-mono text-white focus:border-emerald-500/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-slate-400">Exit Price</label>
              <input
                type="number"
                step="any"
                value={exitPrice}
                onChange={(e) => setExitPrice(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-2.5 font-mono text-white focus:border-emerald-500/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-slate-400">Stop Loss</label>
              <input
                type="number"
                step="any"
                value={stopLoss}
                onChange={(e) => setStopLoss(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-2.5 font-mono text-white focus:border-emerald-500/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-slate-400">Take Profit</label>
              <input
                type="number"
                step="any"
                value={takeProfit}
                onChange={(e) => setTakeProfit(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-2.5 font-mono text-white focus:border-emerald-500/60 focus:outline-none"
              />
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label className="mb-1 block text-slate-400">Lot Size</label>
              <input
                type="number"
                step="any"
                value={lotSize}
                onChange={(e) => setLotSize(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-2.5 font-mono text-white focus:border-emerald-500/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-800/80 bg-[#090d16] p-3.5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-slate-400">Gross PnL ($)</label>
                <input
                  type="number"
                  step="any"
                  value={grossPnl}
                  onChange={(e) => setGrossPnl(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-800 bg-[#0c1220] px-2.5 font-mono text-white focus:border-emerald-500/60 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-slate-400">Commission ($)</label>
                <input
                  type="number"
                  step="any"
                  value={commission}
                  onChange={(e) => setCommission(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-800 bg-[#0c1220] px-2.5 font-mono text-white focus:border-emerald-500/60 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-slate-400">Swap ($)</label>
                <input
                  type="number"
                  step="any"
                  value={swap}
                  onChange={(e) => setSwap(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-800 bg-[#0c1220] px-2.5 font-mono text-white focus:border-emerald-500/60 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-slate-400">Risk ($)</label>
                <input
                  type="number"
                  step="any"
                  value={riskAmount}
                  onChange={(e) => setRiskAmount(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-800 bg-[#0c1220] px-2.5 font-mono text-white focus:border-emerald-500/60 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-slate-800/80 pt-2.5">
              <span className="text-slate-400">Calculated Net PnL</span>
              <span
                className={cn(
                  'font-mono text-sm font-bold tabular-nums',
                  computedNetPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                )}
              >
                {formatCurrency(computedNetPnl, 'USD', { showSign: true })}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-slate-400">Strategy / Setup</label>
              <input
                type="text"
                value={strategyName}
                onChange={(e) => setStrategyName(e.target.value)}
                placeholder="London Breakout"
                className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-2.5 text-white focus:border-emerald-500/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-slate-400">Session</label>
              <select
                value={session}
                onChange={(e) => setSession(e.target.value as TradingSession)}
                className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-2.5 text-white focus:border-emerald-500/60 focus:outline-none"
              >
                {SESSIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-slate-400">Pre-Trade Mood</label>
              <select
                value={preEmotion}
                onChange={(e) => setPreEmotion(e.target.value as EmotionState)}
                className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-2.5 text-white focus:border-emerald-500/60 focus:outline-none"
              >
                {EMOTIONS.map((em) => (
                  <option key={em.value} value={em.value}>
                    {em.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-slate-400">Post-Trade Mood</label>
              <select
                value={postEmotion}
                onChange={(e) => setPostEmotion(e.target.value as EmotionState)}
                className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-2.5 text-white focus:border-emerald-500/60 focus:outline-none"
              >
                {EMOTIONS.map((em) => (
                  <option key={em.value} value={em.value}>
                    {em.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-slate-400">
                Mistakes (comma-separated)
              </label>
              <input
                type="text"
                value={mistakesText}
                onChange={(e) => setMistakesText(e.target.value)}
                placeholder="Moved SL early, Late entry"
                className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-2.5 text-white placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-slate-400">Entry / Exit Time</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={entryTime}
                  onChange={(e) => setEntryTime(e.target.value)}
                  placeholder="14:00"
                  className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-2.5 font-mono text-white focus:border-emerald-500/60 focus:outline-none"
                />
                <input
                  type="text"
                  value={exitTime}
                  onChange={(e) => setExitTime(e.target.value)}
                  placeholder="15:30"
                  className="h-9 w-full rounded-lg border border-slate-800 bg-[#090d16] px-2.5 font-mono text-white focus:border-emerald-500/60 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-slate-400">Execution Notes</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Document market structure, confirmation candle, invalidation level..."
              className="w-full rounded-lg border border-slate-800 bg-[#090d16] p-2.5 text-white placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
            >
              {initialTrade ? 'Save Changes' : 'Create Trade'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}