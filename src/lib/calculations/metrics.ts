import { DashboardMetrics, Trade } from '@/types/trading';

export function calculateDashboardMetrics(trades: Trade[]): DashboardMetrics {
  const closedTrades = trades.filter((t) => t.status === 'CLOSED');

  if (closedTrades.length === 0) {
    return {
      netPnl: 0,
      grossProfit: 0,
      grossLoss: 0,
      winRate: 0,
      totalTrades: 0,
      winningTrades: 0,
      losingTrades: 0,
      breakEvenTrades: 0,
      profitFactor: 0,
      averageWin: 0,
      averageLoss: 0,
      averageRR: 0,
      currentStreak: { type: 'NONE', count: 0 },
      maxDrawdown: 0,
      maxDrawdownPercent: 0,
    };
  }

  const sorted = [...closedTrades].sort((a, b) => {
    const dateDiff = (a.trade_date ?? "").localeCompare(b.trade_date ?? "");
    if (dateDiff !== 0) return dateDiff;
    return (a.created_at ?? "").localeCompare(b.created_at ?? "");
  });

  let netPnl = 0;
  let grossProfit = 0;
  let grossLossAbs = 0;
  let winningTrades = 0;
  let losingTrades = 0;
  let breakEvenTrades = 0;
  let rrSum = 0;
  let rrCount = 0;

  let runningEquity = 0;
  let peakEquity = 0;
  let maxDrawdown = 0;

  for (const trade of sorted) {
    netPnl += trade.net_pnl;

    if (trade.net_pnl > 0) {
      winningTrades += 1;
      grossProfit += trade.net_pnl;
    } else if (trade.net_pnl < 0) {
      losingTrades += 1;
      grossLossAbs += Math.abs(trade.net_pnl);
    } else {
      breakEvenTrades += 1;
    }

    if (trade.risk_amount && trade.risk_amount > 0) {
      rrSum += trade.net_pnl / trade.risk_amount;
      rrCount += 1;
    }

    runningEquity += trade.net_pnl;
    if (runningEquity > peakEquity) {
      peakEquity = runningEquity;
    }
    const drawdown = peakEquity - runningEquity;
    if (drawdown > maxDrawdown) {
      maxDrawdown = drawdown;
    }
  }

  const totalClosed = closedTrades.length;
  const winRate = totalClosed > 0 ? (winningTrades / totalClosed) * 100 : 0;
  const profitFactor =
    grossLossAbs > 0
      ? grossProfit / grossLossAbs
      : grossProfit > 0
      ? grossProfit
      : 0;

  const averageWin = winningTrades > 0 ? grossProfit / winningTrades : 0;
  const averageLoss = losingTrades > 0 ? grossLossAbs / losingTrades : 0;
  const averageRR = rrCount > 0 ? rrSum / rrCount : 0;

  let streakType: 'WIN' | 'LOSS' | 'NONE' = 'NONE';
  let streakCount = 0;

  for (let i = sorted.length - 1; i >= 0; i--) {
    const pnl = sorted[i].net_pnl;
    if (pnl === 0) break;
    const currentOutcome: 'WIN' | 'LOSS' = pnl > 0 ? 'WIN' : 'LOSS';
    if (streakType === 'NONE') {
      streakType = currentOutcome;
      streakCount = 1;
    } else if (streakType === currentOutcome) {
      streakCount += 1;
    } else {
      break;
    }
  }

  const maxDrawdownPercent =
    peakEquity > 0 ? (maxDrawdown / peakEquity) * 100 : 0;

  return {
    netPnl,
    grossProfit,
    grossLoss: grossLossAbs,
    winRate,
    totalTrades: totalClosed,
    winningTrades,
    losingTrades,
    breakEvenTrades,
    profitFactor,
    averageWin,
    averageLoss,
    averageRR,
    currentStreak: { type: streakType, count: streakCount },
    maxDrawdown,
    maxDrawdownPercent,
  };
}

export interface EquityPoint {
  date: string;
  dailyPnl: number;
  cumulativePnl: number;
}

export function buildEquityCurve(trades: Trade[]): EquityPoint[] {
  const closed = trades
    .filter((t) => t.status === 'CLOSED')
    .sort((a, b) => (a.trade_date ?? "").localeCompare(b.trade_date ?? ""));

  const groupedByDate = new Map<string, number>();
  for (const trade of closed) {
    groupedByDate.set(
      trade.trade_date,
      (groupedByDate.get(trade.trade_date) ?? 0) + trade.net_pnl
    );
  }

  let cumulative = 0;
  return Array.from(groupedByDate.entries()).map(([date, dailyPnl]) => {
    cumulative += dailyPnl;
    return {
      date,
      dailyPnl,
      cumulativePnl: cumulative,
    };
  });
}
