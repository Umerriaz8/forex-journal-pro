import { Trade } from '@/types/trading';

export interface CalendarDaySummary {
  date: string; // YYYY-MM-DD
  netPnl: number;
  tradeCount: number;
  winningTrades: number;
  losingTrades: number;
  breakEvenTrades: number;
  trades: Trade[];
}

export interface MonthlyCalendarSummary {
  monthKey: string; // YYYY-MM
  netPnl: number;
  activeTradingDays: number;
  greenDays: number;
  redDays: number;
  totalTrades: number;
  bestDayPnl: number | null;
  worstDayPnl: number | null;
}

export function formatMonthKey(year: number, monthZeroIndexed: number): string {
  const month = String(monthZeroIndexed + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function buildDailyCalendarMap(
  trades: Trade[]
): Record<string, CalendarDaySummary> {
  const map: Record<string, CalendarDaySummary> = {};

  const closedTrades = trades
    .filter((t) => t.status === 'CLOSED')
    .sort((a, b) => {
      const dateCmp = (a.trade_date ?? "").localeCompare(b.trade_date ?? "");
      if (dateCmp !== 0) return dateCmp;
      return (a.created_at ?? "").localeCompare(b.created_at ?? "");
    });

  for (const trade of closedTrades) {
    const key = trade.trade_date;
    if (!map[key]) {
      map[key] = {
        date: key,
        netPnl: 0,
        tradeCount: 0,
        winningTrades: 0,
        losingTrades: 0,
        breakEvenTrades: 0,
        trades: [],
      };
    }

    const entry = map[key];
    entry.netPnl += trade.net_pnl;
    entry.tradeCount += 1;
    entry.trades.push(trade);

    if (trade.net_pnl > 0) {
      entry.winningTrades += 1;
    } else if (trade.net_pnl < 0) {
      entry.losingTrades += 1;
    } else {
      entry.breakEvenTrades += 1;
    }
  }

  return map;
}

export function calculateMonthlySummary(
  dailyMap: Record<string, CalendarDaySummary>,
  year: number,
  monthZeroIndexed: number
): MonthlyCalendarSummary {
  const monthKey = formatMonthKey(year, monthZeroIndexed);

  const daysInMonth = Object.values(dailyMap ?? {}).filter((day) =>
    day?.date?.startsWith(`${monthKey}-`)
  );

  let netPnl = 0;
  let greenDays = 0;
  let redDays = 0;
  let totalTrades = 0;
  let bestDayPnl: number | null = null;
  let worstDayPnl: number | null = null;

  for (const day of daysInMonth) {
    netPnl += day.netPnl;
    totalTrades += day.tradeCount;

    if (day.netPnl > 0) greenDays += 1;
    else if (day.netPnl < 0) redDays += 1;

    if (bestDayPnl === null || day.netPnl > bestDayPnl) {
      bestDayPnl = day.netPnl;
    }
    if (worstDayPnl === null || day.netPnl < worstDayPnl) {
      worstDayPnl = day.netPnl;
    }
  }

  return {
    monthKey,
    netPnl,
    activeTradingDays: daysInMonth.length,
    greenDays,
    redDays,
    totalTrades,
    bestDayPnl,
    worstDayPnl,
  };
}

