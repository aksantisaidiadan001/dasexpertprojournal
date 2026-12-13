import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/Select';
import { statsApi } from '../lib/api';
import { type Summary } from '../lib/types';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { TrendingUp, BarChart3 } from 'lucide-react';
import { formatCurrency, formatNumber } from '../lib/utils';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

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
  weekday: 'Jour de la semaine',
  month: 'Mois',
  day: 'Jour',
  direction: 'Direction',
  playbook: 'Playbook',
} as const;

type Dimension = keyof typeof DIMENSIONS;

export default function ReportsPage() {
  const [mode, setMode] = useState<'overview' | 'trends' | 'breakdown'>('overview');
  const [primary, setPrimary] = useState<Dimension>('symbol');
  const [secondary, setSecondary] = useState<Dimension | null>(null);
  const [timeRange, setTimeRange] = useState<'all' | 'month' | '3mo' | '6mo' | 'ytd' | 'year'>('all');

  const { data: summary, isLoading: loadingSummary } = useQuery({
    queryKey: ['stats', 'summary', timeRange],
    queryFn: async () => {
      const response = await statsApi.get_stats();
      return response;
    },
    staleTime: 1000 * 60 * 2,
  });

  const { data: trades, isLoading: loadingTrades } = useQuery({
    queryKey: ['trades'],
    queryFn: () => statsApi.dashboard({}),
    staleTime: 1000 * 60 * 2,
  });

  // Calculate breakdown analysis
  const analysis = useMemo((): AnalysisResponse | null => {
    if (!trades?.trades || trades.trades.length === 0) return null;

    const breakdown = trades.trades.reduce<Record<string, {
      trades: number;
      net_pnl: number;
      wins: number;
      losses: number;
      r_total: number;
      volume: number;
    }>>((acc, trade) => {
      const key = trade.symbol || trade.instrument;
      if (!acc[key]) {
        acc[key] = { trades: 0, net_pnl: 0, wins: 0, losses: 0, r_total: 0, volume: 0 };
      }
      acc[key].trades += 1;
      acc[key].net_pnl += trade.net_pnl;
      if (trade.net_pnl > 0) acc[key].wins += 1;
      else acc[key].losses += 1;
      acc[key].r_total += trade.r_multiple ?? 0;
      acc[key].volume += trade.volume;
      return acc;
    }, {});

    const groups = Object.entries(breakdown).map(([row, data]) => ({
      row,
      trades: data.trades,
      net_pnl: data.net_pnl,
      win_rate: data.trades > 0 ? data.wins / data.trades : 0,
      avg_r: data.trades > 0 ? data.r_total / data.trades : null,
      volume: data.volume,
    }));

    const sortedGroups = groups.sort((a, b) => b.net_pnl - a.net_pnl);

    return {
      groups: sortedGroups,
      summary: summary || {
        trades: 0, wins: 0, losses: 0, breakeven: 0,
        net_pnl: 0, gross_profit: 0, gross_loss: 0,
        profit_factor: 0, expectancy: 0, avg_win: 0, avg_loss: 0,
        payoff_ratio: 0, largest_win: 0, largest_loss: 0,
        avg_r: 0, total_r: 0, trades_with_r: 0,
        avg_hold_win_min: 0, avg_hold_loss_min: 0,
        max_consecutive_wins: 0, max_consecutive_losses: 0,
        current_consecutive: 0, max_drawdown: 0,
        long_trades: 0, short_trades: 0, win_rate: null
      },
    };
  }, [trades, summary]);

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Reports
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Analyse de performance des trades selon différentes dimensions
        </p>
      </div>

      {/* Mode selector */}
      <div className="flex flex-wrap gap-2 mb-6">
        <Button
          size="sm"
          variant={mode === 'overview' ? 'default' : 'outline'}
          onClick={() => setMode('overview')}
        >
          Vue d'ensemble
        </Button>
        <Button
          size="sm"
          variant={mode === 'trends' ? 'default' : 'outline'}
          onClick={() => setMode('trends')}
        >
          Tendances
        </Button>
        <Button
          size="sm"
          variant={mode === 'breakdown' ? 'default' : 'outline'}
          onClick={() => setMode('breakdown')}
        >
          Analyses détaillées
        </Button>
      </div>

      {/* Time range selector */}
      <div className="mb-6">
        <Select value={timeRange} onValueChange={(v) => setTimeRange(v as any)}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Sélectionner la période" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les trades</SelectItem>
            <SelectItem value="month">Ce mois</SelectItem>
            <SelectItem value="3mo">3 derniers mois</SelectItem>
            <SelectItem value="6mo">6 derniers mois</SelectItem>
            <SelectItem value="ytd">YTD (année en cours)</SelectItem>
            <SelectItem value="year">Dernière année</SelectItem>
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
                Résumé
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loadingSummary ? (
                <LoadingSpinner />
              ) : summary ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Total trades</p>
                    <p className="text-2xl font-bold">{summary.trades.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">P&L net</p>
                    <p className={`text-2xl font-bold ${summary.net_pnl >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {formatCurrency(summary.net_pnl)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Taux de victoire</p>
                    <p className="text-2xl font-bold">
                      {summary.win_rate ? (summary.win_rate * 100).toFixed(1) + '%' : '-'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Facteur de profit</p>
                    <p className="text-2xl font-bold">
                      {summary.profit_factor === Infinity ? '∞' : (summary.profit_factor ? summary.profit_factor.toFixed(2) : '-')}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-gray-500">Aucune donnée de résumé disponible</p>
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
              Analyse par instrument
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loadingTrades ? (
              <LoadingSpinner />
            ) : analysis?.groups ? (
              <div className="space-y-4">
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analysis.groups}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="row" />
                      <YAxis />
                      <Tooltip formatter={(value: number, name: string) => [formatCurrency(value), name]} />
                      <Bar dataKey="net_pnl" fill="#3b82f6" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-100 dark:bg-gray-900">
                      <tr>
                        <th className="px-4 py-2 text-left">Instrument</th>
                        <th className="px-4 py-2 text-right">Trades</th>
                        <th className="px-4 py-2 text-right">P&L</th>
                        <th className="px-4 py-2 text-right">Taux V%</th>
                        <th className="px-4 py-2 text-right">Avg R</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analysis.groups.slice(0, 10).map((group) => (
                        <tr key={group.row} className="border-b border-gray-200 dark:border-gray-800">
                          <td className="px-4 py-2 font-medium">{group.row}</td>
                          <td className="px-4 py-2 text-right">{group.trades}</td>
                          <td className="px-4 py-2 text-right">
                            <span className={group.net_pnl >= 0 ? 'text-green-600' : 'text-red-600'}>
                              {formatCurrency(group.net_pnl)}
                            </span>
                          </td>
                          <td className="px-4 py-2 text-right">
                            {group.win_rate > 0 ? (group.win_rate * 100).toFixed(1) + '%' : '-'}
                          </td>
                          <td className="px-4 py-2 text-right">
                            {group.avg_r !== null ? group.avg_r.toFixed(2) + 'R' : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <p className="text-gray-500">Aucune donnée d'analyse disponible</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Breakdown Mode */}
      {mode === 'breakdown' && (
        <div className="space-y-6">
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Grouper par</label>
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
              <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Puis par</label>
              <Select
                value={secondary || 'none'}
                onValueChange={(v) => setSecondary(v === 'none' ? null : v as Dimension)}
              >
                <SelectTrigger className="mt-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Aucun</SelectItem>
                  {Object.entries(DIMENSIONS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {analysis ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead className="bg-gray-100 dark:bg-gray-900">
                  <tr>
                    <th className="px-4 py-2 text-left border-b border-gray-200 dark:border-gray-800">Période</th>
                    <th className="px-4 py-2 text-right border-b border-gray-200 dark:border-gray-800">Trades</th>
                    <th className="px-4 py-2 text-right border-b border-gray-200 dark:border-gray-800">P&L</th>
                    <th className="px-4 py-2 text-right border-b border-gray-200 dark:border-gray-800">Taux V%</th>
                    <th className="px-4 py-2 text-right border-b border-gray-200 dark:border-gray-800">Avg R</th>
                    <th className="px-4 py-2 text-right border-b border-gray-200 dark:border-gray-800">Volume</th>
                  </tr>
                </thead>
                <tbody>
                  {analysis.groups.slice(0, 20).map((group) => (
                    <tr key={group.row} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-900">
                      <td className="px-4 py-2 font-medium border-b border-gray-100 dark:border-gray-800">{group.row}</td>
                      <td className="px-4 py-2 text-right border-b border-gray-100 dark:border-gray-800">{group.trades}</td>
                      <td className="px-4 py-2 text-right border-b border-gray-100 dark:border-gray-800">
                        <span className={group.net_pnl >= 0 ? 'text-green-600' : 'text-red-600'}>
                          {formatCurrency(group.net_pnl)}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-right border-b border-gray-100 dark:border-gray-800">
                        {group.win_rate > 0 ? (group.win_rate * 100).toFixed(1) + '%' : '-'}
                      </td>
                      <td className="px-4 py-2 text-right border-b border-gray-100 dark:border-gray-800">
                        {group.avg_r !== null ? group.avg_r.toFixed(2) + 'R' : '-'}
                      </td>
                      <td className="px-4 py-2 text-right border-b border-gray-100 dark:border-gray-800">
                        {group.volume !== undefined ? formatNumber(group.volume) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-500">Aucune donnée d'analyse disponible</p>
          )}
        </div>
      )}
    </div>
  );
}