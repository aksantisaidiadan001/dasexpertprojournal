// API client using fetch for DAS Expert Pro Next

export interface Account {
  id: number;
  name: string;
  currency: string;
  broker: string | null;
  active: boolean;
  leverage: number | null;
  balance: number | null;
  equity: number | null;
  created_at: string;
}

export interface Trade {
  id: number;
  account_id: number;
  source: string;
  symbol: string;
  instrument: string;
  direction: string;
  status: string;
  volume: number;
  open_time: string;
  close_time: string | null;
  entry_price: number;
  exit_price: number | null;
  initial_sl: number | null;
  initial_tp: number | null;
  final_sl: number | null;
  final_tp: number | null;
  gross_pnl: number;
  net_pnl: number;
  r_multiple: number | null;
  session: string | null;
}

export interface DashboardResponse {
  total_pnl: number;
  win_rate: number;
  total_trades: number;
  active_trades: number;
  accounts: Account[];
}

export interface Summary {
  trades: number;
  wins: number;
  losses: number;
  breakeven?: number;
  net_pnl: number;
  gross_profit?: number;
  gross_loss?: number;
  total_r: number | null;
  profit_factor: number | null;
  win_rate: number | null;
  expectancy?: number | null;
  avg_win?: number | null;
  avg_loss?: number | null;
  payoff_ratio?: number | null;
  largest_win?: number | null;
  largest_loss?: number | null;
  avg_r: number | null;
  trades_with_r?: number;
  avg_hold_win_min?: number | null;
  avg_hold_loss_min?: number | null;
  max_consecutive_wins: number;
  max_consecutive_losses: number;
  current_consecutive: number;
  max_drawdown: number;
  long_trades?: number;
  short_trades?: number;
}

class ApiClient {
  private baseUrl = '/api';

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: response.statusText }));
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    return response.json() as Promise<T>;
  }

  async get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint);
  }

  async post<T>(endpoint: string, data?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async put<T>(endpoint: string, data?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async patch<T>(endpoint: string, data?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}

export const apiClient = new ApiClient();