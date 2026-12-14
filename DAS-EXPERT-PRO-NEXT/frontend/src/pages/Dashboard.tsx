import { useQuery } from '@tanstack/react-query';
import { BarChart3, CheckCircle, AlertCircle, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { formatCurrency, formatNumber } from '../lib/utils';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { useAuth } from '../contexts/AuthContext';
import { getTradingData, summarizeTrades } from '../lib/firestoreTrading';

type IconComponent = React.ElementType;

function SummaryCard({ title, value, format, unit, icon: Icon }: {
  title: string;
  value: number;
  format?: (n: number) => string;
  unit?: string;
  icon: IconComponent;
}) {
  const displayValue = format ? format(value) : value.toLocaleString();
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-gray-900 dark:text-white">
          {displayValue}{unit ? ` ${unit}` : ''}
        </div>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['firestore-trading-data', user?.uid],
    queryFn: () => getTradingData(user!.uid),
    enabled: !!user?.uid,
    refetchInterval: 30000,
  });

  const accounts = data?.accounts ?? [];
  const closedTrades = (data?.trades ?? []).filter(trade => trade.status === 'closed');
  const summary = summarizeTrades(data?.trades ?? []);

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Trading Journal Dashboard</h1>
        <button onClick={() => refetch()} className="text-sm px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-800">Actualiser</button>
      </div>

      {isLoading ? <LoadingSpinner /> : error ? (
        <Card><CardContent className="pt-6">
          <div className="flex items-center gap-2 text-red-600">
            <AlertCircle className="h-5 w-5" />
            <span>Impossible de lire les données DASTRADE dans Firebase : {String(error)}</span>
          </div>
        </CardContent></Card>
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {accounts.length ? <CheckCircle className="h-5 w-5 text-green-500" /> : <AlertCircle className="h-5 w-5 text-yellow-500" />}
                MT5 / Firebase
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {accounts.length
                  ? `${accounts.length} compte(s) MT5 trouvé(s) dans Firebase. ${closedTrades.length} trade(s) fermé(s) chargé(s).`
                  : 'Aucun compte MT5 trouvé dans users/{uid}/accounts. Vérifie que tu es connecté avec le même utilisateur Firebase que ton EA.'}
              </p>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <SummaryCard title="Total Trades" value={summary.total_trades} icon={TrendingUp} />
            <SummaryCard title="Win Rate" value={summary.win_rate} format={n => formatNumber(n, 2)} unit="%" icon={CheckCircle} />
            <SummaryCard title="Net P&L" value={summary.net_pnl} format={formatCurrency} icon={TrendingUp} />
            <SummaryCard title="Avg R" value={summary.avg_r} format={formatNumber} unit="R" icon={BarChart3} />
          </div>

          {accounts.length > 0 && (
            <Card>
              <CardHeader><CardTitle>Accounts</CardTitle></CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2">
                  {accounts.map(account => (
                    <div key={account.id} className="border rounded-lg p-4 dark:border-gray-800">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="font-medium text-gray-900 dark:text-white">{account.name}</h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400">{account.server || 'Serveur non renseigné'} • {account.login || '—'}</p>
                        </div>
                        <span className="px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">{account.trade_mode || 'MT5'}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div><p className="text-gray-500 dark:text-gray-400">Balance</p><p className="font-medium">{account.balance !== null ? formatCurrency(account.balance) : '—'}</p></div>
                        <div><p className="text-gray-500 dark:text-gray-400">Equity</p><p className="font-medium">{account.equity !== null ? formatCurrency(account.equity) : '—'}</p></div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
