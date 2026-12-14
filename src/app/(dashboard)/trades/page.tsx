'use client';

import React, { useMemo, useState } from 'react';
import { Activity, Percent, Scale, TrendingUp } from 'lucide-react';
import { MetricCard } from '@/components/dashboard/MetricCard';
import {
  TradeFormInput,
  TradeFormModal,
} from '@/components/trades/TradeFormModal';
import { TradeLogTable } from '@/components/trades/TradeLogTable';
import { SAMPLE_TRADES } from '@/lib/mock-trades';
import { formatCurrency, formatNumber } from '@/lib/utils/currency';
import { Trade } from '@/types/trading';

export default function TradesPage() {
  const [trades, setTrades] = useState<Trade[]>(SAMPLE_TRADES);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTrade, setEditingTrade] = useState<Trade | null>(null);

  const summary = useMemo(() => {
    const closed = trades.filter((t) => t.status === 'CLOSED');
    const netPnl = closed.reduce((acc, t) => acc + t.net_pnl, 0);
    const grossProfit = closed
      .filter((t) => t.net_pnl > 0)
      .reduce((acc, t) => acc + t.net_pnl, 0);
    const grossLossAbs = Math.abs(
      closed.filter((t) => t.net_pnl < 0).reduce((acc, t) => acc + t.net_pnl, 0)
    );
    const wins = closed.filter((t) => t.net_pnl > 0).length;
    const losses = closed.filter((t) => t.net_pnl < 0).length;
    const winRate = closed.length > 0 ? (wins / closed.length) * 100 : 0;
    const profitFactor =
      grossLossAbs > 0 ? grossProfit / grossLossAbs : grossProfit > 0 ? null : 0;

    return {
      closedCount: closed.length,
      netPnl,
      wins,
      losses,
      winRate,
      profitFactor,
    };
  }, [trades]);

  const handleOpenAdd = () => {
    setEditingTrade(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (trade: Trade) => {
    setEditingTrade(trade);
    setIsModalOpen(true);
  };

  const handleSaveTrade = (data: TradeFormInput, existingId?: string) => {
    const nowIso = new Date().toISOString();

    if (existingId) {
      setTrades((prev) =>
        prev.map((item) =>
          item.id === existingId
            ? {
                ...item,
                ...data,
                updated_at: nowIso,
              }
            : item
        )
      );
      return;
    }

    const newTrade: Trade = {
      ...data,
      id: `trade-${Date.now()}`,
      created_at: nowIso,
      updated_at: nowIso,
    };

    setTrades((prev) => [newTrade, ...prev]);
  };

  const handleDeleteTrade = (tradeId: string) => {
    setTrades((prev) => prev.filter((item) => item.id !== tradeId));
  };

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total Logged Trades"
          value={String(trades.length)}
          subValue={`${summary.closedCount} closed • ${
            trades.length - summary.closedCount
          } open/pending`}
          icon={Activity}
          tone="neutral"
        />
        <MetricCard
          label="Net PnL"
          value={formatCurrency(summary.netPnl, 'USD', { showSign: true })}
          subValue="Across all closed positions"
          icon={TrendingUp}
          tone={summary.netPnl >= 0 ? 'positive' : 'negative'}
        />
        <MetricCard
          label="Win Rate"
          value={`${formatNumber(summary.winRate, 1)}%`}
          subValue={`${summary.wins}W / ${summary.losses}L`}
          icon={Percent}
          tone={summary.winRate >= 50 ? 'positive' : 'negative'}
        />
        <MetricCard
          label="Profit Factor"
          value={
            summary.profitFactor === null
              ? '∞'
              : formatNumber(summary.profitFactor, 2)
          }
          subValue="Gross profit vs gross loss"
          icon={Scale}
          tone={
            summary.profitFactor === null || summary.profitFactor >= 1.5
              ? 'positive'
              : 'neutral'
          }
        />
      </section>

      <TradeLogTable
        trades={trades}
        onAddTrade={handleOpenAdd}
        onEditTrade={handleOpenEdit}
        onDeleteTrade={handleDeleteTrade}
      />

      <TradeFormModal
        isOpen={isModalOpen}
        initialTrade={editingTrade}
        onClose={() => {
          setIsModalOpen(false);
          setEditingTrade(null);
        }}
        onSave={handleSaveTrade}
      />
    </div>
  );
}