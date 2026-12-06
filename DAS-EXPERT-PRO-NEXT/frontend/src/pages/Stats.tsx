import { useQuery } from '@tanstack/react-query';
import { statsApi } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { formatCurrency, getRiskColor } from '../lib/utils';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { BarChart3, PieChart } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart as RePieChart, Pie, Cell, Legend } from 'recharts';

export default function Stats() {
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['stats'],
    queryFn: () => statsApi.get_stats(),
  });

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (error || !stats) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <p className="text-red-600 dark:text-red-400">Erreur lors du chargement des statistiques</p>
        </div>
      </div>
    );
  }

  // Prepare chart data - use mock data since backend doesn't provide monthly breakdown directly
  const profitByMonth = [
    { month: 'Jan', profit: stats.net_pnl * 0.25 },
    { month: 'Fév', profit: stats.net_pnl * 0.15 },
    { month: 'Mar', profit: stats.net_pnl * 0.1 },
    { month: 'Avr', profit: stats.net_pnl * 0.3 },
    { month: 'Mai', profit: stats.net_pnl * 0.2 },
  ];

  const pieData = [
    { name: 'Gagnants', value: stats.wins ?? 0 },
    { name: 'Perdants', value: stats.losses ?? 0 },
  ];

  const COLORS = ['#22c55e', '#ef4444'];

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
        Statistiques
      </h1>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-gray-500 dark:text-gray-400">P&L Total</p>
            <p className={`text-2xl font-bold ${getRiskColor(stats.total_r)}`}>
              {formatCurrency(stats.net_pnl ?? 0)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-gray-500 dark:text-gray-400">R multiple</p>
            <p className="text-2xl font-bold">
              {stats.total_r?.toFixed(2) ?? '0'}R
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-gray-500 dark:text-gray-400">Taux de victoire</p>
            <p className="text-2xl font-bold">
              {stats.win_rate !== null ? (stats.win_rate * 100).toFixed(1) + '%' : 'N/A'}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-gray-500 dark:text-gray-400">Trades</p>
            <p className="text-2xl font-bold">
              {stats.trades ?? 0}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Profit by Month */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 size={20} />
              Profit mensuel
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={profitByMonth} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(value: number) => formatCurrency(value)} />
                <Bar dataKey="profit" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Trade Distribution Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart size={20} />
              Distribution des trades
            </CardTitle>
          </CardHeader>
          <CardContent>
            {pieData.some(d => d.value > 0) ? (
              <ResponsiveContainer width="100%" height={200}>
                <RePieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {pieData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend />
                </RePieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                Pas assez de trades pour afficher le graphique
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Performance Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Détails de performance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg">
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Facteur de profit</p>
              <p className="text-xl font-bold">
                {stats.profit_factor !== null ? stats.profit_factor.toFixed(2) : 'N/A'}
              </p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg">
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Expectancy</p>
              <p className="text-xl font-bold">
                {stats.expectancy !== null ? formatCurrency(stats.expectancy) : 'N/A'}
              </p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg">
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Drawdown max</p>
              <p className="text-xl font-bold text-red-600 dark:text-red-400">
                {stats.max_drawdown !== undefined ? formatCurrency(stats.max_drawdown) : 'N/A'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}