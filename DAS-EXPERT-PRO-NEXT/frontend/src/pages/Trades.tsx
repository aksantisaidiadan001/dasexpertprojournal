import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { tradesApi, systemApi } from '../lib/api';
import { Card, CardContent } from '../components/ui/Card';
import { AlertCircle, RefreshCw, Search, ArrowUpDown } from 'lucide-react';
import { formatCurrency, formatDateTime } from '../lib/utils';
import LoadingSpinner from '../components/ui/LoadingSpinner';

export default function Trades() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'closed'>('all');
  const [sortBy, setSortBy] = useState('-time');

  const { data: status } = useQuery({
    queryKey: ['status'],
    queryFn: () => systemApi.status(),
  });

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['trades', { search: searchTerm, sort: sortBy }],
    queryFn: async () => {
      const params: Record<string, string> = { sort: sortBy };
      if (searchTerm) params.instrument = searchTerm;
      if (statusFilter !== 'all') params.status = statusFilter;
      return tradesApi.list(params);
    },
    placeholderData: (previousData) => previousData,
  });

  const trades = data?.items ?? [];
  const total = data?.total ?? 0;

  // Filter trades by search term if not used as API param
  const filteredTrades = useMemo(() => {
    return searchTerm
      ? trades.filter(t => t.instrument.toLowerCase().includes(searchTerm.toLowerCase()))
      : trades;
  }, [trades, searchTerm]);

  // Get SL/TP display values - for closed trades show final, for open trades show initial
  const getSlTpDisplay = (trade: typeof trades[0]) => {
    const isClosed = trade.status === 'closed';
    if (isClosed) {
      // For closed trades, show final SL/TP (recorded values)
      return {
        sl: trade.final_sl ?? trade.initial_sl,
        tp: trade.final_tp ?? trade.initial_tp,
      };
    }
    // For open trades, show initial SL/TP
    return {
      sl: trade.initial_sl,
      tp: trade.initial_tp,
    };
  };

  // Get SL/TP labels
  const getSlStatus = (trade: typeof trades[0]) => {
    const hasInitial = trade.initial_sl !== null || trade.initial_tp !== null;
    const hasFinal = trade.final_sl !== null || trade.final_tp !== null;
    if (!hasInitial && !hasFinal) return 'N/A';
    if (trade.sl_source === 'be') return 'Break Even';
    if (trade.sl_source === 'tp') return 'TP Move';
    return 'Initial';
  };

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Trades
        </h1>
        <button
          onClick={() => refetch()}
          className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700"
        >
          <RefreshCw size={16} />
          Actualiser
        </button>
      </div>

      {/* Status indicator */}
      {status?.demo && (
        <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg flex items-center gap-2">
          <AlertCircle size={16} className="text-blue-600 dark:text-blue-400" />
          <span className="text-sm text-blue-800 dark:text-blue-200">
            Mode démo - les trades générés aléatoirement
          </span>
        </div>
      )}

      {/* Filters */}
      <Card className="mb-4">
        <CardContent className="pt-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Filtrer par instrument (EURUSD, XAUUSD...)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border rounded-lg bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="px-4 py-2 border rounded-lg bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="all">Tous les trades</option>
              <option value="open">Ouverts</option>
              <option value="closed">Fermés</option>
            </select>
            <button
              onClick={() => setSortBy('-' + sortBy.replace('-', ''))}
              className="px-4 py-2 border rounded-lg bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2"
            >
              <ArrowUpDown size={16} />
              Trier
            </button>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <LoadingSpinner />
      ) : error ? (
        <div className="text-center py-12">
          <p className="text-red-600 dark:text-red-400">Erreur lors du chargement des trades</p>
        </div>
      ) : (
        <>
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {total} trades au total
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-800">
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Date</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Instrument</th>
                  <th className="px-4 py-2 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Direction</th>
                  <th className="px-4 py-2 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Compte</th>
                  <th className="px-4 py-2 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">PosId</th>
                  <th className="px-4 py-2 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">SL0</th>
                  <th className="px-4 py-2 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">TP0</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">P&L</th>
                  <th className="px-4 py-2 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">SL Source</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">R</th>
                  <th className="px-4 py-2 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Session</th>
                  <th className="px-4 py-2 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Statut</th>
                </tr>
              </thead>
              <tbody>
                {filteredTrades.map((trade) => (
                  <tr
                    key={trade.id}
                    className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-900"
                  >
                    <td className="px-4 py-2 text-sm">
                      {formatDateTime(trade.open_time)}
                    </td>
                    <td className="px-4 py-2 text-sm font-medium text-gray-900 dark:text-white">
                      <Link to={`/trades/${trade.id}`} className="hover:text-primary-600 dark:hover:text-primary-400">
                        {trade.instrument}
                      </Link>
                    </td>
                    <td className="px-4 py-2 text-center">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                        trade.direction === 'long'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                          : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                      }`}>
                        {trade.direction.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-center text-sm text-gray-600 dark:text-gray-400">
                      {trade.account?.name || trade.account_id || 'N/A'}
                    </td>
                    <td className="px-4 py-2 text-center text-sm text-gray-500 dark:text-gray-400">
                      {trade.position_id ?? '—'}
                    </td>
                    <td className="px-4 py-2 text-center text-sm">
                      {(() => { const slTp = getSlTpDisplay(trade); return slTp.sl !== null ? formatCurrency(slTp.sl!) : '—'; })()}
                    </td>
                    <td className="px-4 py-2 text-center text-sm">
                      {(() => { const slTp = getSlTpDisplay(trade); return slTp.tp !== null ? formatCurrency(slTp.tp!) : '—'; })()}
                    </td>
                    <td className="px-4 py-2 text-right text-sm">
                      <span className={trade.net_pnl !== null && trade.net_pnl < 0 ? 'text-red-600' : 'text-green-600'}>
                        {formatCurrency(trade.net_pnl ?? 0)}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-center text-sm text-gray-500 dark:text-gray-400">
                      {getSlStatus(trade)}
                    </td>
                    <td className="px-4 py-2 text-right text-sm">
                      {trade.r_multiple !== null ? trade.r_multiple.toFixed(2) + 'R' : '—'}
                    </td>
                    <td className="px-4 py-2 text-center text-sm text-gray-500 dark:text-gray-400">
                      {trade.session || '—'}
                    </td>
                    <td className="px-4 py-2 text-center">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                        trade.status === 'closed'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                          : 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                      }`}>
                        {trade.status === 'closed' ? 'Fermé' : 'Ouvert'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredTrades.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500 dark:text-gray-400">
                Aucun trade trouvé{searchTerm ? ` pour "${searchTerm}"` : ''}.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}