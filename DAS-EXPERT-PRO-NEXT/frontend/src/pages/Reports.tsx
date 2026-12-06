import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/Select';
import { apiClient, type Summary } from '../lib/api-client';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { TrendingUp, BarChart3 } from 'lucide-react';

interface AnalysisResponse {
  groups: Array<{
    row: string;
    trades: number;
    net_pnl: number;
    win_rate: number;
    volume?: number;
    avg_r: number | null;
  }>;
  summary: Summary;
}

const DIMENSIONS = {
  symbol: 'Symbol',
  account: 'Account',
  weekday: 'Weekday',
  month: 'Month',
  day: 'Day',
  direction: 'Direction',
  playbook: 'Playbook',
} as const;

type Dimension = keyof typeof DIMENSIONS;

export default function ReportsPage() {
  const [mode, setMode] = useState<'overview' | 'trends' | 'breakdown'>('overview');
  const [primary, setPrimary] = useState<Dimension>('symbol');
  const [secondary, setSecondary] = useState<Dimension | null>(null);
  const [timeRange, setTimeRange] = useState<'all' | 'month' | '3mo' | '6mo' | 'ytd' | 'year'>('all');

  const queryParams = useMemo(() => {
    const params = new URLSearchParams();
    if (timeRange !== 'all') {
      // These would need proper date calculation
    }
    return params.toString();
  }, [timeRange]);

  const { data: summary, isLoading: loadingSummary } = useQuery({
    queryKey: ['stats', 'summary', timeRange],
    queryFn: async () => {
      const response = await apiClient.get<Summary>(`/stats/summary?${queryParams}`);
      return response;
    },
    staleTime: 1000 * 60 * 2,
  });

  const { data: analysis, isLoading: loadingAnalysis } = useQuery({
    queryKey: ['analysis', primary, secondary, timeRange],
    queryFn: async () => {
      const params = secondary ? `primary=${primary}&secondary=${secondary}` : `primary=${primary}`;
      const response = await apiClient.get<AnalysisResponse>(`/analysis?${params}`);
      return response;
    },
    staleTime: 1000 * 60 * 2,
    enabled: mode === 'breakdown',
  });

  const formatCurrency = (value: number | null) => {
    if (value === null) return '-';
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(value);
  };

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Reports
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Analyze your trading performance across different dimensions
        </p>
      </div>

      {/* Mode selector */}
      <div className="flex flex-wrap gap-2 mb-6">
        <Button
          size="sm"
          variant={mode === 'overview' ? 'default' : 'outline'}
          onClick={() => setMode('overview')}
        >
          Overview
        </Button>
        <Button
          size="sm"
          variant={mode === 'trends' ? 'default' : 'outline'}
          onClick={() => setMode('trends')}
        >
          Performance Trends
        </Button>
        <Button
          size="sm"
          variant={mode === 'breakdown' ? 'default' : 'outline'}
          onClick={() => setMode('breakdown')}
        >
          Breakdowns
        </Button>
      </div>

      {/* Time range selector */}
      <div className="mb-6">
        <Select value={timeRange} onValueChange={(v) => setTimeRange(v as any)}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Select time range" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Trades</SelectItem>
            <SelectItem value="month">This Month</SelectItem>
            <SelectItem value="3mo">Last 3 Months</SelectItem>
            <SelectItem value="6mo">Last 6 Months</SelectItem>
            <SelectItem value="ytd">YTD</SelectItem>
            <SelectItem value="year">Last Year</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Overview Mode */}
      {mode === 'overview' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loadingSummary ? (
                <LoadingSpinner />
              ) : summary ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Total Trades</p>
                    <p className="text-2xl font-bold">{summary.trades.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Net P&L</p>
                    <p className={`text-2xl font-bold ${summary.net_pnl >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {formatCurrency(summary.net_pnl)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Win Rate</p>
                    <p className="text-2xl font-bold">{summary.win_rate ? summary.win_rate.toFixed(1) + '%' : '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Profit Factor</p>
                    <p className="text-2xl font-bold">
                      {summary.profit_factor === Infinity ? '∞' : (summary.profit_factor ? summary.profit_factor.toFixed(2) : '-')}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-gray-500">No summary data available</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Trends Mode */}
      {mode === 'trends' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Performance Trends
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 dark:text-gray-400">
              Performance trends visualization coming soon.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Breakdown Mode */}
      {mode === 'breakdown' && (
        <div className="space-y-6">
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Group by</label>
              <Select value={primary} onValueChange={(v) => setPrimary(v as Dimension)}>
                <SelectTrigger className="mt-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(DIMENSIONS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Then by</label>
              <Select
                value={secondary || 'none'}
                onValueChange={(v) => setSecondary(v === 'none' ? null : v as Dimension)}
              >
                <SelectTrigger className="mt-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No secondary</SelectItem>
                  {Object.entries(DIMENSIONS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {loadingAnalysis ? (
            <LoadingSpinner />
          ) : analysis ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-100 dark:bg-gray-900">
                  <tr>
                    <th className="px-4 py-2 text-left">Period</th>
                    <th className="px-4 py-2 text-right">Trades</th>
                    <th className="px-4 py-2 text-right">P&L</th>
                    <th className="px-4 py-2 text-right">Win %</th>
                    <th className="px-4 py-2 text-right">Avg R</th>
                    <th className="px-4 py-2 text-right">Volume</th>
                  </tr>
                </thead>
                <tbody>
                  {analysis.groups.map((group) => (
                    <tr key={group.row} className="border-b border-gray-200 dark:border-gray-800">
                      <td className="px-4 py-2 font-medium">{group.row}</td>
                      <td className="px-4 py-2 text-right">{group.trades}</td>
                      <td className="px-4 py-2 text-right">
                        <span className={group.net_pnl >= 0 ? 'text-green-600' : 'text-red-600'}>
                          {formatCurrency(group.net_pnl)}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-right">{(group.win_rate * 100).toFixed(1)}%</td>
                      <td className="px-4 py-2 text-right">
                        {group.avg_r !== null ? group.avg_r.toFixed(2) + 'R' : '-'}
                      </td>
                      <td className="px-4 py-2 text-right">{group.volume !== undefined ? group.volume.toLocaleString() : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-500">No breakdown data available</p>
          )}
        </div>
      )}
    </div>
  );
}