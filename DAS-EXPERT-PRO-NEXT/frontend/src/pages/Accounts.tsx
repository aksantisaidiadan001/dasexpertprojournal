import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { formatCurrency, formatNumber } from '../lib/utils';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { AlertCircle, CheckCircle, XCircle, RefreshCw } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getTradingData } from '../lib/firestoreTrading';

export default function AccountsPage() {
  const { user } = useAuth();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['firestore-trading-data', user?.uid],
    queryFn: () => getTradingData(user!.uid),
    enabled: !!user?.uid,
    refetchInterval: 30000,
  });

  const accounts = data?.accounts ?? [];
  const accountStats = useMemo(() => accounts.map(account => {
    const profit = account.equity !== null && account.balance !== null ? account.equity - account.balance : 0;
    const drawdown = account.balance && account.equity !== null && account.balance > 0
      ? Math.max(0, (account.balance - account.equity) / account.balance) * 100 : 0;
    return { ...account, profit, drawdown, isConnected: !!account.login };
  }), [accounts]);

  const totalBalance = accountStats.reduce((sum, account) => sum + (account.balance ?? 0), 0);
  const totalEquity = accountStats.reduce((sum, account) => sum + (account.equity ?? 0), 0);
  const totalProfit = accountStats.reduce((sum, account) => sum + account.profit, 0);

  if (isLoading) return <LoadingSpinner />;

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Trading Accounts</h1>
        <button onClick={() => refetch()} className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg bg-gray-100 dark:bg-gray-800">
          <RefreshCw size={16} /> Actualiser
        </button>
      </div>

      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex items-center gap-3">
            {accounts.length ? <CheckCircle className="h-5 w-5 text-green-500" /> : <XCircle className="h-5 w-5 text-yellow-500" />}
            <div>
              <p className="font-medium text-gray-900 dark:text-white">MT5 / Firebase : {accounts.length ? 'Données trouvées' : 'Aucun compte trouvé'}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Lecture directe de users/{'{uid}'}/accounts dans trading-das.</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Total Balance</CardTitle></CardHeader><CardContent><p className="text-xl font-bold">{formatCurrency(totalBalance)}</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Total Equity</CardTitle></CardHeader><CardContent><p className="text-xl font-bold">{formatCurrency(totalEquity)}</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Total P&L flottant</CardTitle></CardHeader><CardContent><p className={`text-xl font-bold ${totalProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(totalProfit)}</p></CardContent></Card>
      </div>

      {error && <Card className="mb-4 border-red-200"><CardContent className="pt-6"><div className="flex items-center gap-2"><AlertCircle className="h-5 w-5 text-red-500" /><p className="text-red-600">Erreur Firestore : {String(error)}</p></div></CardContent></Card>}

      {!error && accounts.length === 0 ? (
        <Card><CardContent className="pt-6"><div className="text-center py-12 text-gray-500">Aucun compte MT5 trouvé pour cet utilisateur Firebase.</div></CardContent></Card>
      ) : (
        <div className="space-y-4">
          {accountStats.map(account => (
            <Card key={account.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div><CardTitle>{account.name}</CardTitle><CardDescription>{account.server || 'Serveur non renseigné'} • {account.login || 'Identifiant non renseigné'}</CardDescription></div>
                  <span className="px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">{account.trade_mode || 'MT5'}</span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4 text-sm">
                  <div><p className="text-xs text-gray-500">Balance</p><p className="font-medium">{account.balance !== null ? formatCurrency(account.balance) : '—'}</p></div>
                  <div><p className="text-xs text-gray-500">Equity</p><p className="font-medium">{account.equity !== null ? formatCurrency(account.equity) : '—'}</p></div>
                  <div><p className="text-xs text-gray-500">Profit flottant</p><p className={`font-medium ${account.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(account.profit)}</p></div>
                  <div><p className="text-xs text-gray-500">Drawdown estimé</p><p className={`font-medium ${account.drawdown > 0 ? 'text-red-600' : 'text-green-600'}`}>{formatNumber(account.drawdown, 2)}%</p></div>
                  <div><p className="text-xs text-gray-500">Connexion EA</p><p className="font-medium">{account.isConnected ? <span className="text-green-600">Compte identifié</span> : <span className="text-gray-400">Non identifié</span>}</p></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
