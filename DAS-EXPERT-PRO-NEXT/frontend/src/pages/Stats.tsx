import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { formatCurrency, formatNumber, getRiskColor } from '../lib/utils';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { BarChart3, PieChart } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart as RePieChart, Pie, Cell, Legend } from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { getTradingData } from '../lib/firestoreTrading';

export default function Stats() {
  const { user } = useAuth();
  const { data, isLoading, error } = useQuery({
    queryKey: ['firestore-trading-data', user?.uid],
    queryFn: () => getTradingData(user!.uid),
    enabled: !!user?.uid,
    refetchInterval: 30000,
  });

  const closedTrades = (data?.trades ?? []).filter(trade => trade.status === 'closed');
  const metrics = useMemo(() => {
    const wins = closedTrades.filter(trade => trade.net_pnl > 0);
    const losses = closedTrades.filter(trade => trade.net_pnl < 0);
    const netPnl = closedTrades.reduce((sum, trade) => sum + trade.net_pnl, 0);
    const grossProfit = wins.reduce((sum, trade) => sum + trade.net_pnl, 0);
    const grossLoss = Math.abs(losses.reduce((sum, trade) => sum + trade.net_pnl, 0));
    const rValues = closedTrades.filter(trade => trade.r_multiple !== null).map(trade => trade.r_multiple ?? 0);
    const chronological = [...closedTrades].sort((a, b) => new Date(a.open_time).getTime() - new Date(b.open_time).getTime());
    let equity = 0;
    let peak = 0;
    let maxDrawdown = 0;
    chronological.forEach(trade => {
      equity += trade.net_pnl;
      peak = Math.max(peak, equity);
      maxDrawdown = Math.max(maxDrawdown, peak - equity);
    });
    const byInstrument = new Map<string, number>();
    closedTrades.forEach(trade => byInstrument.set(trade.instrument, (byInstrument.get(trade.instrument) ?? 0) + trade.net_pnl));
    return {
      wins: wins.length,
      losses: losses.length,
      trades: closedTrades.length,
      netPnl,
      winRate: closedTrades.length ? wins.length / closedTrades.length * 100 : 0,
      totalR: rValues.reduce((sum, value) => sum + value, 0),
      avgR: rValues.length ? rValues.reduce((sum, value) => sum + value, 0) / rValues.length : 0,
      profitFactor: grossLoss > 0 ? grossProfit / grossLoss : null,
      expectancy: closedTrades.length ? netPnl / closedTrades.length : null,
      maxDrawdown,
      byInstrument: Array.from(byInstrument, ([instrument, profit]) => ({ instrument, profit })).sort((a, b) => b.profit - a.profit),
    };
  }, [closedTrades]);

  const pieData = [{ name: 'Gagnants', value: metrics.wins }, { name: 'Perdants', value: metrics.losses }];
  const COLORS = ['#22c55e', '#ef4444'];

  if (isLoading) return <LoadingSpinner />;
  if (error) return <div className="p-6 text-red-600">Erreur Firestore : {String(error)}</div>;

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Statistiques réelles MT5</h1>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card><CardContent className="pt-4"><p className="text-xs text-gray-500">P&L net</p><p className={`text-2xl font-bold ${getRiskColor(metrics.totalR)}`}>{formatCurrency(metrics.netPnl)}</p></CardContent></Card>
        <Card><CardContent className="pt-4"><p className="text-xs text-gray-500">R cumulé</p><p className="text-2xl font-bold">{formatNumber(metrics.totalR)}R</p></CardContent></Card>
        <Card><CardContent className="pt-4"><p className="text-xs text-gray-500">Taux de victoire</p><p className="text-2xl font-bold">{formatNumber(metrics.winRate, 2)}%</p></CardContent></Card>
        <Card><CardContent className="pt-4"><p className="text-xs text-gray-500">Trades fermés</p><p className="text-2xl font-bold">{metrics.trades}</p></CardContent></Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <Card><CardHeader><CardTitle className="flex items-center gap-2"><BarChart3 size={20} /> P&L réel par instrument</CardTitle></CardHeader>
          <CardContent>{metrics.byInstrument.length ? <ResponsiveContainer width="100%" height={240}>
            <BarChart data={metrics.byInstrument}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="instrument" /><YAxis /><Tooltip formatter={(value: number) => formatCurrency(value)} /><Bar dataKey="profit" fill="#3b82f6" /></BarChart>
          </ResponsiveContainer> : <div className="text-center py-8 text-gray-500">Aucun trade fermé importé.</div>}</CardContent>
        </Card>
        <Card><CardHeader><CardTitle className="flex items-center gap-2"><PieChart size={20} /> Gagnants / perdants</CardTitle></CardHeader>
          <CardContent>{metrics.trades ? <ResponsiveContainer width="100%" height={240}>
            <RePieChart><Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={85} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
              {pieData.map((_, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} />)}
            </Pie><Legend /></RePieChart>
          </ResponsiveContainer> : <div className="text-center py-8 text-gray-500">Aucun trade fermé importé.</div>}</CardContent>
        </Card>
      </div>

      <Card><CardHeader><CardTitle>Détails de performance</CardTitle></CardHeader><CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg"><p className="text-xs text-gray-500 mb-1">Facteur de profit</p><p className="text-xl font-bold">{metrics.profitFactor !== null ? formatNumber(metrics.profitFactor) : 'N/A'}</p></div>
          <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg"><p className="text-xs text-gray-500 mb-1">Expectancy / trade</p><p className="text-xl font-bold">{metrics.expectancy !== null ? formatCurrency(metrics.expectancy) : 'N/A'}</p></div>
          <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg"><p className="text-xs text-gray-500 mb-1">Drawdown max calculé</p><p className="text-xl font-bold text-red-600">{formatCurrency(metrics.maxDrawdown)}</p></div>
        </div>
      </CardContent></Card>
    </div>
  );
}
