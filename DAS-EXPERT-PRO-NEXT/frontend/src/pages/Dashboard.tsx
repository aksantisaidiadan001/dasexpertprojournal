import { useQuery } from '@tanstack/react-query';
import { BarChart3, CheckCircle, AlertCircle, TrendingUp } from 'lucide-react';
import { systemApi, statsApi } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { formatCurrency, formatNumber } from '../lib/utils';
import LoadingSpinner from '../components/ui/LoadingSpinner';

async function dashboardApi() {
  const [summaryRes, dashboardRes] = await Promise.all([
    systemApi.status(),
    statsApi.dashboard({}),
  ]);
  return { ...summaryRes, summary: (dashboardRes as any)?.summary };
}

type IconComponent = React.ElementType;

function SummaryCard({
  title,
  value,
  format,
  unit,
  icon: Icon,
}: {
  title: string;
  value: number;
  format?: (n: number) => string;
  unit?: string;
  icon: IconComponent;
}) {
  const displayValue = format ? format(value) : (unit ? value.toFixed(2) : value.toLocaleString());

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium">
          {title}
        </CardTitle>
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
  const { data: status, isLoading: statusLoading } = useQuery({
    queryKey: ['status'],
    queryFn: () => systemApi.status(),
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const { data: dashboard, isLoading: dashboardLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => dashboardApi(),
  });

  const isLoading = statusLoading || dashboardLoading;

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
        Trading Journal Dashboard
      </h1>

      {isLoading ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-6">
          {/* MT5 Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {status?.mt5_folder_exists ? (
                  <CheckCircle className="h-5 w-5 text-green-500" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-yellow-500" />
                )}
                MT5 Connection
              </CardTitle>
            </CardHeader>
            <CardContent>
              {status?.mt5_folder_exists ? (
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Connected to: <code className="bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded text-xs">
                    {status.mt5_folder}
                  </code>
                </p>
              ) : (
                <p className="text-sm text-yellow-600 dark:text-yellow-400">
                  MT5 not connected. Import trades manually or configure MT5 EA.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <SummaryCard
              title="Total Trades"
              value={dashboard?.summary?.total_trades ?? 0}
              icon={TrendingUp}
            />
            <SummaryCard
              title="Win Rate"
              value={dashboard?.summary?.win_rate ?? 0}
              unit="%"
              icon={CheckCircle}
            />
            <SummaryCard
              title="Net P&L"
              value={dashboard?.summary?.net_pnl ?? 0}
              format={formatCurrency}
              icon={TrendingUp}
            />
            <SummaryCard
              title="Avg R"
              value={dashboard?.summary?.avg_r ?? 0}
              format={formatNumber}
              unit="R"
              icon={BarChart3}
            />
          </div>

          {/* Account Summary */}
          {status?.accounts && status.accounts.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Accounts</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2">
                  {status.accounts.map((account) => (
                    <div
                      key={account.id}
                      className="border rounded-lg p-4 dark:border-gray-800"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="font-medium text-gray-900 dark:text-white">
                            {account.name}
                          </h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {account.server}
                          </p>
                        </div>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          account.trade_mode === 'real'
                            ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                            : 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                        }`}>
                          {account.trade_mode}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-gray-500 dark:text-gray-400">Balance</p>
                          <p className="font-medium text-gray-900 dark:text-white">
                            {account.balance ? formatCurrency(account.balance) : '---'}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-500 dark:text-gray-400">Equity</p>
                          <p className="font-medium text-gray-900 dark:text-white">
                            {account.equity ? formatCurrency(account.equity) : '---'}
                          </p>
                        </div>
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