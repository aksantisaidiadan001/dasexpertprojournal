import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '../components/ui/Card';
import { RefreshCw, Search, ArrowUpDown, AlertCircle } from 'lucide-react';
import { formatCurrency, formatDateTime } from '../lib/utils';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { useAuth } from '../contexts/AuthContext';
import { getTradingData } from '../lib/firestoreTrading';

export default function Trades() {
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'closed'>('all');
  const [descending, setDescending] = useState(true);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['firestore-trading-data', user?.uid],
    queryFn: () => getTradingData(user!.uid),
    enabled: !!user?.uid,
    refetchInterval: 30000,
  });

  const trades = data?.trades ?? [];
  const filteredTrades = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return trades
      .filter(trade => statusFilter === 'all' || trade.status === statusFilter)
      .filter(trade => !term || trade.instrument.toLowerCase().includes(term) || String(trade.position_id ?? '').includes(term))
      .sort((a, b) => {
        const delta = new Date(a.open_time).getTime() - new Date(b.open_time).getTime();
        return descending ? -delta : delta;
      });
  }, [trades, searchTerm, statusFilter, descending]);

  const getSlTpDisplay = (trade: typeof trades[number]) => ({
    sl: trade.status === 'closed' ? trade.final_sl ?? trade.initial_sl : trade.initial_sl,
    tp: trade.status === 'closed' ? trade.final_tp ?? trade.initial_tp : trade.initial_tp,
  });

  if (isLoading) return <LoadingSpinner />;

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Trades MT5</h1>
        <button onClick={() => refetch()} className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg bg-gray-100 dark:bg-gray-800">
          <RefreshCw size={16} /> Actualiser
        </button>
      </div>

      <Card className="mb-4">
        <CardContent className="pt-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input type="text" placeholder="Filtrer par instrument (EURUSD, XAUUSD...)..." value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border rounded-lg bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700" />
            </div>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as typeof statusFilter)}
              className="px-4 py-2 border rounded-lg bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700">
              <option value="all">Tous les trades</option><option value="open">Ouverts</option><option value="closed">Fermés</option>
            </select>
            <button onClick={() => setDescending(value => !value)}
              className="px-4 py-2 border rounded-lg bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 flex items-center gap-2">
              <ArrowUpDown size={16} /> Trier
            </button>
          </div>
        </CardContent>
      </Card>

      {error ? (
        <div className="text-center py-12 text-red-600"><AlertCircle className="inline mr-2" />Erreur de lecture Firestore : {String(error)}</div>
      ) : (
        <>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">{filteredTrades.length} trade(s) affiché(s) • {trades.length} au total</p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead><tr className="border-b border-gray-200 dark:border-gray-800">
                {['Date','Instrument','Direction','Compte','PosId','SL0 / SL final','TP0 / TP final','P&L','R','Statut'].map(label =>
                  <th key={label} className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">{label}</th>)}
              </tr></thead>
              <tbody>
                {filteredTrades.map(trade => {
                  const levels = getSlTpDisplay(trade);
                  return <tr key={`${trade.account_id}-${trade.id}`} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-900">
                    <td className="px-4 py-2 text-sm">{formatDateTime(trade.open_time)}</td>
                    <td className="px-4 py-2 text-sm font-medium"><Link to={`/trades/${trade.id}`} className="hover:text-primary-600">{trade.instrument}</Link></td>
                    <td className="px-4 py-2 text-center text-sm">{trade.direction.toUpperCase()}</td>
                    <td className="px-4 py-2 text-center text-sm">{trade.account?.name || trade.account_id}</td>
                    <td className="px-4 py-2 text-center text-sm">{trade.position_id ?? '—'}</td>
                    <td className="px-4 py-2 text-center text-sm">{levels.sl !== null ? formatCurrency(levels.sl) : '—'}</td>
                    <td className="px-4 py-2 text-center text-sm">{levels.tp !== null ? formatCurrency(levels.tp) : '—'}</td>
                    <td className={`px-4 py-2 text-right text-sm ${trade.net_pnl < 0 ? 'text-red-600' : 'text-green-600'}`}>{formatCurrency(trade.net_pnl)}</td>
                    <td className="px-4 py-2 text-right text-sm">{trade.r_multiple !== null ? `${trade.r_multiple.toFixed(2)}R` : '—'}</td>
                    <td className="px-4 py-2 text-center text-sm">{trade.status === 'closed' ? 'Fermé' : 'Ouvert'}</td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
          {filteredTrades.length === 0 && <div className="text-center py-12 text-gray-500">Aucun trade trouvé.</div>}
        </>
      )}
    </div>
  );
}
