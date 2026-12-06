// API client for DAS Expert Pro Next Trading Journal
// Uses relative URLs for local development and production

import axios, { type AxiosInstance } from 'axios';
import type {
  Trade,
  TradeListResponse,
  StatusResponse,
  SyncResponse,
  Settings,
  DashboardResponse,
  Summary,
  BreakdownItem,
  CalendarResponse,
  AIReport,
  DayNote,
  ManualTrade,
} from './types';

// Create axios instance with relative base URL
const api: AxiosInstance = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Not authenticated - but this is a local app
      console.error('Authentication required');
    }
    return Promise.reject(error);
  }
);

// Trades API
export const tradesApi = {
  list: (params: { sort?: string; limit?: number; offset?: number; instrument?: string;
    date_from?: string; date_to?: string; source?: string; status?: string; direction?: string }) =>
    api.get<TradeListResponse>('/trades', { params }).then((res) => res.data),

  get: (id: number) =>
    api.get<Trade>(`/trades/${id}`).then((res) => res.data),

  create: (trade: ManualTrade) =>
    api.post<{ trade: Trade; warnings: string[] }>('/trades', trade).then((res) => res.data),

  update: (id: number, partial: Partial<Omit<ManualTrade, 'symbol' | 'direction' | 'entry_price' | 'source'>>) =>
    api.patch<{ trade: Trade; warnings: string[] }>(`/trades/${id}`, partial).then((res) => res.data),

  delete: (id: number) =>
    api.delete<{ deleted: number }>(`/trades/${id}`).then((res) => res.data),
};

// Day notes API
export const dayNotesApi = {
  get: (day: string) =>
    api.get<DayNote>(`/day/${day}`).then((res) => res.data),

  upsert: (day: string, note: Partial<DayNote>) =>
    api.put<DayNote>(`/day-notes/${day}`, note).then((res) => res.data),
};

// Tags API
export const tagsApi = {
  list: () =>
    api.get<{ [key: string]: string[] }>('/tags').then((res) => res.data),

  update: (category: string, names: string[]) =>
    api.put<string[]>(`/tags/${category}`, names).then((res) => res.data),
};

// System API
export const systemApi = {
  status: () =>
    api.get<StatusResponse>('/status').then((res) => res.data),

  sync: (force: boolean = false) =>
    api.post<SyncResponse>('/sync', {}, { params: { force } }).then((res) => res.data),

  settings: () =>
    api.get<Settings>('/settings').then((res) => res.data),

  updateSettings: (changes: Partial<Settings>) =>
    api.patch<Settings>('/settings', changes).then((res) => res.data),

  timezones: () =>
    api.get<string[]>('/timezones').then((res) => res.data),

  mcpConfig: () =>
    api.get<{
      claude_code: string;
      claude_desktop: { mcpServers: Record<string, { command: string; args: string[] }> };
      claude_desktop_config_path: string;
      prompts: string[];
    }>('/mcp-config').then((res) => res.data),
};

// Stats API
export const statsApi = {
  dashboard: (f: Partial<{ instrument: string; date_from: string; date_to: string }>) =>
    api.get<DashboardResponse>('/dashboard', { params: f }).then((res) => res.data),

  summary: (params: Record<string, string>) =>
    api.get<Summary>('/stats/summary', { params }).then((res) => res.data),

  breakdown: (params: Record<string, string>) =>
    api.get<BreakdownItem[]>('/stats/breakdown', { params }).then((res) => res.data),

  insights: (params: Record<string, string>) =>
    api.get<Array<{ type: string; trade_id: number; title: string; description: string; severity: string; cost: number }>>(
      '/insights', { params }
    ).then((res) => res.data),

  calendar: (month?: string, account_id?: number) =>
    api.get<CalendarResponse>('/calendar', { params: { month, account_id } }).then((res) => res.data),

  get_stats: () =>
    api.get<Summary>('/stats/summary').then((res) => res.data),

  get_trade: (id: number) =>
    api.get<Trade>(`/trades/${id}`).then((res) => res.data),
};

// Screenshots API
export const screenshotsApi = {
  upload: (tradeId: number, file: File, caption?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    if (caption) formData.append('caption', caption);
    return api.post<{ id: number; url: string; caption: string | null }>(
      `/trades/${tradeId}/screenshots`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    ).then((res) => res.data);
  },

  delete: (id: number) =>
    api.delete<{ deleted: number }>(`/screenshots/${id}`).then((res) => res.data),
};

// AI Reports API
export const aiReportsApi = {
  list: (symbol?: string) =>
    api.get<AIReport[]>('/ai-reports', { params: symbol ? { symbol } : undefined }).then((res) => res.data),

  get: (id: number) =>
    api.get<AIReport>(`/ai-reports/${id}`).then((res) => res.data),

  delete: (id: number) =>
    api.delete<{ deleted: number }>(`/ai-reports/${id}`).then((res) => res.data),
};

// Export axios instance for direct use if needed
export { api };

// Settings API wrapper
export const settingsApi = {
  get: () => systemApi.settings(),
  update: (changes: Partial<Settings>) => systemApi.updateSettings(changes),
};