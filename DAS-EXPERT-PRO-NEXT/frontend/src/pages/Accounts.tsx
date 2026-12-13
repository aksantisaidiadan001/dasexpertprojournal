import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { systemApi } from '../lib/api';
import { formatCurrency, formatNumber } from '../lib/utils';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { AlertCircle, CheckCircle, XCircle } from 'lucide-react';

export default function AccountsPage() {
  const { data: status, isLoading, error } = useQuery({
    queryKey: ['status'],
    queryFn: () => systemApi.status(),
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const accounts = status?.accounts ?? [];

  // Calculate account statistics
  const accountStats = useMemo(() => {
    return accounts.map(account => {
      // Profit = Equity - Balance (floating P&L from open positions)
      const profit = account.equity && account.balance
        ? account.equity - account.balance
        : 0;

      // Calculate drawdown percentage (approximate based on balance and equity)
      const drawdown = account.balance && account.equity && account.balance > 0
        ? Math.max(0, (account.balance - account.equity) / account.balance) * 100
        : 0;

      return {
        ...account,
        profit: profit,
        drawdown: drawdown,
        isConnected: account.login !== null,
      };
    });
  }, [accounts]);

  const totalBalance = accountStats.reduce((sum, acc) => sum + (acc.balance ?? 0), 0);
  const totalEquity = accountStats.reduce((sum, acc) => sum + (acc.equity ?? 0), 0);
  const totalProfit = accountStats.reduce((sum, acc) => sum + (acc.profit ?? 0), 0);

  if (isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Trading Accounts
        </h1>
      </div>

      {/* MT5 Status */}
      <div className="mb-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              {status?.mt5_folder_exists ? (
                <CheckCircle className="h-5 w-5 text-green-500" />
              ) : (
                <XCircle className="h-5 w-5 text-yellow-500" />
              )}
              <div>
                <p className="font-medium text-gray-900 dark:text-white">
                  MT5 Status: {status?.mt5_folder_exists ? 'Connecté' : 'Non connecté'}
                </p>
                {status?.mt5_folder && (
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Dossier: <code className="bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded text-xs">
                      {status.mt5_folder}
                    </code>
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Total Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Balance</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-gray-900 dark:text-white">
              {formatCurrency(totalBalance)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Equity</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-gray-900 dark:text-white">
              {formatCurrency(totalEquity)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total P&L</CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-xl font-bold ${totalProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {formatCurrency(totalProfit)}
            </p>
          </CardContent>
        </Card>
      </div>

      {error && (
        <Card className="mb-4 border-red-200">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-red-500" />
              <p className="text-red-600">Erreur lors du chargement des comptes: {String(error)}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {accounts.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <p className="text-gray-500 dark:text-gray-400">
                Aucun compte trouvé. Vérifiez que les comptes sont synchronisés via MT5 EA.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {accountStats.map((account) => (
            <Card key={account.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle>{account.name}</CardTitle>
                    <CardDescription>
                      {account.server || 'No server'} • {account.login || 'No login'}
                    </CardDescription>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    account.trade_mode === 'real'
                      ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                      : 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                  }`}>
                    {account.trade_mode || 'unknown'}
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4 text-sm">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Balance</p>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {account.balance !== null ? formatCurrency(account.balance) : '---'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Equity</p>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {account.equity !== null ? formatCurrency(account.equity) : '---'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Profit</p>
                    <p className={`font-medium ${account.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {account.profit !== null ? formatCurrency(account.profit) : '---'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Drawdown</p>
                    <p className={`font-medium ${account.drawdown > 0 ? 'text-red-600' : 'text-green-600'}`}>
                      {account.drawdown !== null ? formatNumber(account.drawdown, 2) + '%' : '---'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Statut</p>
                    <p className="font-medium">
                      {account.isConnected ? (
                        <span className="text-green-600">Connecté</span>
                      ) : (
                        <span className="text-gray-400">Non connecté</span>
                      )}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {status?.demo && (
        <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg flex items-center gap-2">
          <AlertCircle size={16} className="text-blue-600 dark:text-blue-400" />
          <span className="text-sm text-blue-800 dark:text-blue-200">
            Mode démo - les trades générés aléatoirement
          </span>
        </div>
      )}
    </div>
  );
}