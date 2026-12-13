// Types for DAS Expert Pro Next Trading Journal

import { z } from 'zod';

// User roles based on original implementation
export type UserRole = 'ADMIN' | 'trader' | 'portfolio' | 'learner' | 'investor';

// Space data structure matching Firestore structure
export interface SpaceData {
  id: string;
  kind: 'trader' | 'portfolio' | 'learner' | 'investor';
  label: string;
  email?: string;
  active?: boolean;
  traderUid?: string;  // For portfolios: trader managing this portfolio
  investorUid?: string; // For portfolios: investor backing this portfolio
  capital?: number;
  startBal?: number;
  formula?: 'eq' | 'perf';
  clientPct?: number;
  tMin?: number;
  tMax?: number;
  ddMax?: number;
  hwm?: number;
  startDate?: string;
  // For investors
  investorEmail?: string;
}

// Trader info for admin management
export interface TraderInfo {
  id: string;
  email: string | null;
  kind: UserRole;
  label?: string;
  active?: boolean;
}

// Auth context types
export interface UserWithRole {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
  photoURL: string | null;
  role?: UserRole;
  space?: SpaceData;
}

export interface AuthContextType {
  user: UserWithRole | null;
  loading: boolean;
  isAdmin: boolean;
  myRole: UserRole | null;
  mySpace: SpaceData | null;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  sendEmailVerification: () => Promise<void>;
}

// Journal types - for trade journal entries
export const JournalSchema = z.object({
  trade_id: z.number(),
  setup: z.string().nullable(),
  emotions: z.array(z.string()),
  mistakes: z.array(z.string()),
  notes: z.string().nullable(),
  rating: z.number().nullable(),
  followed_plan: z.boolean().nullable(),
  ai_feedback: z.string().nullable(),
  ai_feedback_at: z.string().nullable(),
});

export type Journal = z.infer<typeof JournalSchema>;

// Account types
export const AccountSchema = z.object({
  id: z.number(),
  name: z.string(),
  source: z.string(),
  login: z.string().nullable(),
  server: z.string().nullable(),
  currency: z.string(),
  balance: z.number().nullable(),
  equity: z.number().nullable(),
  leverage: z.number().nullable(),
  margin_mode: z.string().nullable(),
  trade_mode: z.string().nullable(),
  ea_seen_at: z.string().nullable(),
  last_sync_at: z.string().nullable(),
});

export type Account = z.infer<typeof AccountSchema>;

export const AccountNestedSchema = z.object({
  id: z.number(),
  name: z.string(),
  currency: z.string(),
});

export const DealSchema = z.object({
  ticket: z.number(),
  time: z.string(),
  type: z.string(),
  entry: z.string(),
  volume: z.number(),
  price: z.number(),
  sl: z.number().nullable(),
  tp: z.number().nullable(),
  profit: z.number(),
  commission: z.number(),
  swap: z.number(),
  reason: z.string().nullable(),
});

export const ScreenshotSchema = z.object({
  id: z.number(),
  url: z.string(),
  caption: z.string().nullable(),
  created_at: z.string(),
});

// Trade types - matches backend trade_to_dict() output
export const TradeSchema = z.object({
  id: z.number(),
  account_id: z.number(),
  source: z.string(),
  symbol: z.string(),
  instrument: z.string(),
  direction: z.string(),
  status: z.string(),
  volume: z.number(),
  position_id: z.number().nullable(),  // MT5 position identifier
  open_time: z.string(),
  close_time: z.string().nullable(),
  entry_price: z.number(),
  exit_price: z.number().nullable(),
  initial_sl: z.number().nullable(),   // SL0 - initial stop loss price
  initial_tp: z.number().nullable(),   // TP0 - initial take profit price
  final_sl: z.number().nullable(),     // SLfinal - final/adjusted stop loss
  final_tp: z.number().nullable(),     // TPfinal - final/adjusted take profit
  risk_sl: z.number().nullable(),
  sl_source: z.string().nullable(),    // 'entry', 'added', 'be', 'tp'
  sl_delay_seconds: z.number().nullable(),
  close_reason: z.string().nullable(),
  commission: z.number(),
  swap: z.number(),
  gross_pnl: z.number(),
  net_pnl: z.number(),
  floating_pnl: z.number().nullable(),
  r_multiple: z.number().nullable(),   // rr - risk/reward ratio
  points: z.number().nullable(),
  mfe_points: z.number().nullable(),
  mae_points: z.number().nullable(),
  holding_seconds: z.number().nullable(),
  session: z.string().nullable(),
  journal: JournalSchema,
  screenshot_count: z.number(),
  screenshots: z.array(ScreenshotSchema).nullable(),
  account: AccountNestedSchema.nullable(),
  deals: z.array(DealSchema).nullable(),
});

// Computed property for break-even status
export type TradeWithComputed = Trade & {
  is_be: boolean;  // isBE - true when trade hit break even (sl_source === 'be')
  sl_label: 'Initial' | 'Final' | 'Break Even' | 'N/A';  // Display label for SL/TP source
};

export type Trade = z.infer<typeof TradeSchema>;

// Trade list response
export const TradeListResponseSchema = z.object({
  total: z.number(),
  items: z.array(TradeSchema),
});

export type TradeListResponse = z.infer<typeof TradeListResponseSchema>;

// Manual trade input

// Manual trade input
export const ManualTradeSchema = z.object({
  symbol: z.string(),
  direction: z.string(),
  entry_price: z.number(),
  exit_price: z.number().nullable(),
  volume: z.number().nullable(),
  open_time: z.string().nullable(),
  close_time: z.string().nullable(),
  stop_loss: z.number().nullable(),
  take_profit: z.number().nullable(),
  pnl: z.number().nullable(),
  commission: z.number(),
  setup: z.string().nullable(),
  emotions: z.array(z.string()),
  mistakes: z.array(z.string()),
  notes: z.string().nullable(),
});

export type ManualTrade = z.infer<typeof ManualTradeSchema>;

// Day note types
export const DayNoteSchema = z.object({
  id: z.number(),
  date: z.string(),
  pre_session_plan: z.string().nullable(),
  post_session_review: z.string().nullable(),
  mood: z.string().nullable(),
  rules_followed: z.boolean().nullable(),
  updated_at: z.string(),
});

export type DayNote = z.infer<typeof DayNoteSchema>;

// Status response
export const StatusResponseSchema = z.object({
  mt5_folder: z.string().nullable(),
  mt5_folder_exists: z.boolean(),
  accounts: z.array(AccountSchema),
  last_sync: z.record(z.any()).nullable(),
  demo: z.boolean(),
});

export type StatusResponse = z.infer<typeof StatusResponseSchema>;

// Sync response
export const SyncResponseSchema = z.object({
  status: z.string(),
  accounts: z.array(z.object({ id: z.number(), new_deals: z.number() })),
});

export type SyncResponse = z.infer<typeof SyncResponseSchema>;

// Settings - matches backend DEFAULTS
export const SettingsSchema = z.object({
  display_timezone: z.string(),
  sessions: z.array(z.object({
    name: z.string(),
    start: z.number(),
    end: z.number(),
  })),
  revenge_minutes: z.number(),
  max_trades_per_day: z.number(),
  early_exit_capture: z.number(),
  trading_rules: z.string(),
  broker_time_mode: z.string(),
});

export type Settings = z.infer<typeof SettingsSchema>;

// Dashboard response
export const DashboardResponseSchema = z.object({
  summary: z.object({
    total_trades: z.number(),
    wins: z.number(),
    losses: z.number(),
    win_rate: z.number(),
    net_pnl: z.number(),
    avg_r: z.number(),
  }).nullable(),
  trades: z.array(TradeSchema),
});

export type DashboardResponse = z.infer<typeof DashboardResponseSchema>;

// Summary response - matches backend analytics.summarize() output
export const SummarySchema = z.object({
  trades: z.number(),
  wins: z.number(),
  losses: z.number(),
  breakeven: z.number(),
  win_rate: z.number().nullable(),
  net_pnl: z.number(),
  gross_profit: z.number(),
  gross_loss: z.number(),
  profit_factor: z.number().nullable(),
  expectancy: z.number().nullable(),
  avg_win: z.number().nullable(),
  avg_loss: z.number().nullable(),
  payoff_ratio: z.number().nullable(),
  largest_win: z.number().nullable(),
  largest_loss: z.number().nullable(),
  avg_r: z.number().nullable(),
  total_r: z.number().nullable(),
  trades_with_r: z.number(),
  avg_hold_win_min: z.number().nullable(),
  avg_hold_loss_min: z.number().nullable(),
  max_consecutive_wins: z.number(),
  max_consecutive_losses: z.number(),
  current_consecutive: z.number(),
  max_drawdown: z.number(),
  long_trades: z.number(),
  short_trades: z.number(),
});

export type Summary = z.infer<typeof SummarySchema>;

// Breakdown response per instrument
export const BreakdownItemSchema = z.object({
  instrument: z.string(),
  trades: z.number(),
  wins: z.number(),
  losses: z.number(),
  win_rate: z.number(),
  net_pnl: z.number(),
  avg_r: z.number(),
});

export type BreakdownItem = z.infer<typeof BreakdownItemSchema>;

// Calendar types
export const CalendarResponseSchema = z.object({
  month: z.string(),
  summary: z.object({
    net_pnl: z.number(),
    trades: z.number(),
    win_rate: z.number(),
  }),
  green_days: z.array(z.object({
    date: z.string(),
    net_pnl: z.number(),
    trades: z.number(),
  })),
  red_days: z.array(z.object({
    date: z.string(),
    net_pnl: z.number(),
    trades: z.number(),
  })),
  days: z.array(z.object({
    date: z.string(),
    net_pnl: z.number(),
    trades: z.number(),
    win_rate: z.number(),
    mood: z.string().nullable(),
  })),
  weeks: z.array(z.object({
    week_start: z.string(),
    net_pnl: z.number(),
    trades: z.number(),
  })),
});

export type CalendarResponse = z.infer<typeof CalendarResponseSchema>;

// AI Report types
export const AIReportSchema = z.object({
  id: z.number(),
  created_at: z.string(),
  kind: z.string(),
  symbol: z.string().nullable(),
  period_start: z.string().nullable(),
  period_end: z.string().nullable(),
  title: z.string(),
  summary: z.string(),
  content: z.record(z.any()),
  source: z.string(),
});

export type AIReport = z.infer<typeof AIReportSchema>;