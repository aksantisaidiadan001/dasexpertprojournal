import { useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { tradesApi, systemApi } from '../lib/api';
import { formatCurrency, formatNumber, formatDateTime, formatPips } from '../lib/utils';
import { Trade } from '../lib/types';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { AlertCircle, ArrowLeft, RefreshCw, BookOpen, Share2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const TradeDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: status } = useQuery({
    queryKey: ['status'],
    queryFn: () => systemApi.status(),
  });

  const { data: trade, isLoading, error, refetch } = useQuery<Trade>({
    queryKey: ['trade', Number(id)],
    queryFn: () => tradesApi.get(Number(id)),
    enabled: !!id,
  });

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (error || !trade) {
    return (
      <div className="p-4 lg:p-6 max-w-7xl mx-auto">
        <button
          onClick={() => navigate('/trades')}
          className="flex items-center gap-2 mb-4 text-primary-600 hover:text-primary-700"
        >
          <ArrowLeft size={16} />
          Retour aux trades
        </button>
        <div className="text-center py-12">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            Trade non trouvé
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            Le trade demandé n'existe pas ou a été supprimé.
          </p>
        </div>
      </div>
    );
  }

  const pnl = trade.net_pnl ?? 0;
  const isProfit = pnl >= 0;

  // Calculate R/R ratio
  const calculateRR = () => {
    if (!trade.initial_sl || !trade.initial_tp) return null;
    const entry = trade.entry_price;
    const direction = trade.direction;

    if (direction === 'long') {
      const risk = entry - (trade.initial_sl as number);
      const reward = (trade.initial_tp as number) - entry;
      return reward / risk;
    } else {
      const risk = (trade.initial_sl as number) - entry;
      const reward = entry - (trade.initial_tp as number);
      return reward / risk;
    }
  };

  // Get SL/TP info
  const slInfo = useMemo(() => {
    const hasInitial = trade.initial_sl !== null || trade.initial_tp !== null;
    const hasFinal = trade.final_sl !== null || trade.final_tp !== null;

    if (!hasInitial && !hasFinal) return { type: 'N/A', initial: null, final: null };
    const slSource = trade.sl_source ?? '';
    if (slSource === 'be') return { type: 'Break Even', initial: null, final: { sl: trade.final_sl, tp: trade.final_tp } };

    return {
      type: 'Initial',
      initial: { sl: trade.initial_sl, tp: trade.initial_tp },
      final: hasFinal ? { sl: trade.final_sl, tp: trade.final_tp } : null
    };
  }, [trade]);

  // Prepare chart data - map deals to chart format
  const chartData = useMemo(() => {
    const deals = trade.deals;
    if (!deals || deals.length === 0) return [];

    const data = deals.map((deal, i: number) => ({
      time: i % 4 === 0 ? formatNumber(i + 1, 0) : '',
      price: deal.price,
    }));

    return data;
  }, [trade.deals]);

  // Get account name
  const getAccountName = () => {
    if (!trade.account) return trade.account_id ?? 'N/A';
    if (typeof trade.account === 'object') return trade.account.name;
    return trade.account;
  };

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <button
            onClick={() => navigate('/trades')}
            className="flex items-center gap-2 mb-2 text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
          >
            <ArrowLeft size={16} />
            Retour aux trades
          </button>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Trade #{trade.id} - {trade.instrument}
          </h1>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => refetch()}
            className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700"
          >
            <RefreshCw size={16} />
            Actualiser
          </button>
          <button className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200 hover:bg-blue-200 dark:hover:bg-blue-800">
            <Share2 size={16} />
            Partager
          </button>
        </div>
      </div>

      {/* Status indicator */}
      {status?.demo && (
        <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg flex items-center gap-2">
          <AlertCircle size={16} className="text-blue-600 dark:text-blue-400" />
          <span className="text-sm text-blue-800 dark:text-blue-200">
            Mode démo - données générées
          </span>
        </div>
      )}

      {/* Header Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Direction</p>
            <Badge className={`w-fit ${
              trade.direction === 'long'
                ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
            }`}>
              {trade.direction.toUpperCase()}
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Statut</p>
            <Badge className={`w-fit ${
              trade.status === 'closed'
                ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                : 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
            }`}>
              {trade.status === 'closed' ? 'Fermé' : 'Ouvert'}
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Compte</p>
            <p className="font-medium text-gray-900 dark:text-white">
              {getAccountName()}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">P&L</p>
            <p className={`font-bold text-lg ${isProfit ? 'text-green-600' : 'text-red-600'}`}>
              {formatCurrency(pnl)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Trade Details */}
        <Card>
          <CardHeader>
            <CardTitle>Détails du Trade</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Instrument</p>
                <p className="font-medium text-gray-900 dark:text-white">{trade.instrument}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Volume</p>
                <p className="font-medium text-gray-900 dark:text-white">{formatNumber(trade.volume)}</p>
              </div>

              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Heure d'ouverture</p>
                <p className="font-medium text-gray-900 dark:text-white">
                  {formatDateTime(trade.open_time)}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Heure de fermeture</p>
                <p className="font-medium text-gray-900 dark:text-white">
                  {trade.close_time ? formatDateTime(trade.close_time) : 'En cours'}
                </p>
              </div>

              <div className="col-span-2">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Prix d'entrée</p>
                <p className="font-medium text-gray-900 dark:text-white">
                  {formatCurrency(trade.entry_price)}
                </p>
              </div>

              {trade.exit_price !== null && (
                <>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Prix de fermeture</p>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {formatCurrency(trade.exit_price!)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Points</p>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {formatPips(trade.points)}
                    </p>
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Price Levels */}
        <Card>
          <CardHeader>
            <CardTitle>Niveaux de Prix</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600 dark:text-gray-400">Source SL/TP</span>
                <span className="text-xs px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                  {slInfo.type}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Stop Loss Initial</p>
                  <p className="font-medium text-red-600">
                    {slInfo.initial?.sl != null ? formatCurrency(slInfo.initial.sl!) : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Take Profit Initial</p>
                  <p className="font-medium text-green-600">
                    {slInfo.initial?.tp != null ? formatCurrency(slInfo.initial.tp!) : '—'}
                  </p>
                </div>
              </div>

              {slInfo.final && (
                <>
                  <div className="border-t pt-3">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Stop Loss Final</p>
                    <p className="font-medium text-red-600">
                      {slInfo.final.sl != null ? formatCurrency(slInfo.final.sl!) : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Take Profit Final</p>
                    <p className="font-medium text-green-600">
                      {slInfo.final.tp != null ? formatCurrency(slInfo.final.tp!) : '—'}
                    </p>
                  </div>
                </>
              )}

              {trade.r_multiple && (
                <div className="border-t pt-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600 dark:text-gray-400">R multiple</span>
                    <span className={`font-bold text-lg ${isProfit ? 'text-green-600' : 'text-red-600'}`}>
                      {trade.r_multiple.toFixed(2)}R
                    </span>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Profit Details */}
        <Card>
          <CardHeader>
            <CardTitle>Répartition P&L</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600 dark:text-gray-400">P&L Brut</span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {formatCurrency(trade.gross_pnl ?? 0)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600 dark:text-gray-400">Commission</span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {trade.commission !== null ? formatCurrency(trade.commission) : '0.00'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600 dark:text-gray-400">Swap/Rollover</span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {trade.swap !== null ? formatCurrency(trade.swap) : '0.00'}
                </span>
              </div>
              <div className="border-t pt-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600 dark:text-gray-400">P&L Net</span>
                  <span className={`font-bold text-lg ${isProfit ? 'text-green-600' : 'text-red-600'}`}>
                    {formatCurrency(pnl)}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Courbe de Prix</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <XAxis dataKey="time" />
                    <YAxis domain={['dataMin', 'dataMax']} />
                    <CartesianGrid strokeDasharray="3 3" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--background)',
                        border: '1px solid var(--border)',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="price"
                      stroke={isProfit ? '#22c55e' : '#ef4444'}
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center">
                  <p className="text-gray-500 dark:text-gray-400">
                    Pas de données de prix disponibles
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Notes / Analysis */}
        <Card>
          <CardHeader>
            <CardTitle>Notes d'Analyse</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <textarea
                defaultValue={`Trade ${trade.instrument} ${trade.direction.toUpperCase()}
Entry: ${formatCurrency(trade.entry_price)}
SL: ${trade.initial_sl ? formatCurrency(trade.initial_sl) : '—'}
TP: ${trade.initial_tp ? formatCurrency(trade.initial_tp) : '—'}
R/R: ${calculateRR() ? calculateRR()!.toFixed(2) : '—'}

P&L: ${formatCurrency(pnl)}
Points: ${trade.points ? formatPips(trade.points) : '—'}

Session: ${trade.session || 'N/A'}`}
                className="w-full h-32 p-3 border rounded-lg bg-gray-50 dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-sm font-mono"
                readOnly
              />
              <button className="flex items-center gap-2 w-full px-3 py-2 text-sm rounded-lg bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 hover:bg-primary-100 dark:hover:bg-primary-900/30">
                <BookOpen size={16} />
                Ajouter une note
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default TradeDetail;