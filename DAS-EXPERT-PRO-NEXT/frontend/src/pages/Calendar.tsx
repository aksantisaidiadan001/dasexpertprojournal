import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { statsApi } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { formatCurrency, getRiskColor } from '../lib/utils';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { Calendar as CalendarIcon, BarChart3 } from 'lucide-react';

export default function Calendar() {
  const [view, setView] = useState<'day' | 'week' | 'month'>('month');

  const { data: stats, isLoading } = useQuery({
    queryKey: ['stats'],
    queryFn: () => statsApi.get_stats(),
  });

  if (isLoading) {
    return <LoadingSpinner />;
  }

  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  // Generate days of current month
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDay = new Date(currentYear, currentMonth, 1).getDay();

  const dayStats = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    return {
      day,
      profit: stats?.net_pnl ? stats.net_pnl / daysInMonth : 0,
      trades: Math.floor((stats?.trades ?? 0) / daysInMonth),
    };
  });

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Calendrier
        </h1>
        <div className="flex gap-2">
          {(['day', 'week', 'month'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-3 py-1 text-sm rounded-lg ${
                view === v
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              {v === 'day' ? 'Jour' : v === 'week' ? 'Semaine' : 'Mois'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar View */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarIcon size={20} />
              {new Date(currentYear, currentMonth, 1).toLocaleString('fr-FR', {
                month: 'long',
                year: 'numeric',
              })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
              {/* Week Days Header */}
              <div className="grid grid-cols-7 bg-gray-50 dark:bg-gray-900">
                {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, index) => (
                  <div key={`weekday-${index}`} className="py-2 text-center text-sm font-medium text-gray-600 dark:text-gray-400">
                    {day}
                  </div>
                ))}
              </div>

              {/* Calendar Days */}
              <div className="grid grid-cols-7">
                {/* Empty cells for days before month start */}
                {Array.from({ length: firstDay }, (_, i) => (
                  <div key={`empty-${i}`} className="border border-gray-100 dark:border-gray-800 h-24"></div>
                ))}

                {/* Month days */}
                {dayStats.map((day) => (
                  <div
                    key={day.day}
                    className={`border border-gray-100 dark:border-gray-800 h-24 p-1 ${
                      day.trades > 0 ? 'bg-white dark:bg-gray-800' : 'bg-gray-50 dark:bg-gray-900'
                    }`}
                  >
                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                      {day.day}
                    </div>
                    {day.profit > 0 ? (
                      <div className="text-xs text-green-600 dark:text-green-400 font-medium">
                        +{formatCurrency(day.profit)}
                      </div>
                    ) : day.profit < 0 ? (
                      <div className="text-xs text-red-600 dark:text-red-400 font-medium">
                        {formatCurrency(day.profit)}
                      </div>
                    ) : (
                      <div className="text-xs text-gray-400">-</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 size={20} />
              Résumé du mois
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Trades</p>
                <p className="text-2xl font-bold">{stats?.trades ?? 0}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">P&L</p>
                <p className={`text-2xl font-bold ${getRiskColor(stats?.total_r ?? 0)}`}>
                  {formatCurrency(stats?.net_pnl ?? 0)}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Distribution quotidienne</p>
              <div className="space-y-2">
                {dayStats.slice(0, 7).map((day) => (
                  <div key={day.day} className="flex items-center gap-2">
                    <span className="text-xs w-6 text-gray-500 dark:text-gray-400">{day.day}</span>
                    <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded">
                      <div
                        className={`h-full rounded ${
                          day.profit > 0 ? 'bg-green-400' : day.profit < 0 ? 'bg-red-400' : 'bg-gray-300 dark:bg-gray-600'
                        }`}
                        style={{ width: `${Math.abs(day.profit) / (stats?.net_pnl ?? 1) * 100 || 0}%` }}
                      ></div>
                    </div>
                    <span className="text-xs font-medium w-12 text-right">
                      {formatCurrency(day.profit)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}