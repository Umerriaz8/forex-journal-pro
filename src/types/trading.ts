export type TradeDirection = 'BUY' | 'SELL';

export type TradeStatus = 'OPEN' | 'CLOSED' | 'PENDING';

export type TradingSession =
  | 'ASIAN'
  | 'LONDON'
  | 'NEW_YORK'
  | 'LONDON_NY_OVERLAP'
  | 'OFF_SESSION';

export type EmotionState =
  | 'CALM'
  | 'CONFIDENT'
  | 'ANXIOUS'
  | 'FOMO'
  | 'GREEDY'
  | 'FRUSTRATED'
  | 'REVENGE'
  | 'TIRED';

export interface Trade {
  id: string;
  user_id: string;
  trade_date: string;
  entry_time?: string | null;
  exit_time?: string | null;
  pair: string;
  direction: TradeDirection;
  status: TradeStatus;
  entry_price: number;
  exit_price?: number | null;
  stop_loss?: number | null;
  take_profit?: number | null;
  lot_size: number;
  risk_amount?: number | null;
  gross_pnl: number;
  commission: number;
  swap: number;
  net_pnl: number;
  session?: TradingSession | null;
  strategy_name?: string | null;
  pre_trade_emotion?: EmotionState | null;
  post_trade_emotion?: EmotionState | null;
  confidence_rating?: number | null;
  discipline_rating?: number | null;
  mistakes: string[];
  notes?: string | null;
  screenshots: string[];
  created_at: string;
  updated_at: string;
}

export interface StreakInfo {
  type: 'WIN' | 'LOSS' | 'NONE';
  count: number;
}

export interface DashboardMetrics {
  netPnl: number;
  grossProfit: number;
  grossLoss: number;
  winRate: number;
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  breakEvenTrades: number;
  profitFactor: number;
  averageWin: number;
  averageLoss: number;
  averageRR: number;
  currentStreak: StreakInfo;
  maxDrawdown: number;
  maxDrawdownPercent: number;
}