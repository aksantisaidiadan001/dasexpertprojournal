import { useQuery } from '@tanstack/react-query';
import { systemApi } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { formatDateTime } from '../lib/utils';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { AlertCircle, CheckCircle2, Database, Clock, FolderDown, RefreshCw } from 'lucide-react';

export default function StatusPage() {
  const { data: status, isLoading } = useQuery({
    queryKey: ['status'],
    queryFn: () => systemApi.status(),
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  if (isLoading) {
    return <LoadingSpinner />;
  }

  const lastSync = status?.last_sync?.time ? new Date(status.last_sync.time) : null;
  const syncDiff = lastSync ? Math.floor((Date.now() - lastSync.getTime()) / 1000) : null;

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
        État du système
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {/* Database Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database size={20} />
              Base de données
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <CheckCircle2 className="text-green-500" size={24} />
              <div>
                <p className="font-medium text-gray-900 dark:text-white">Connectée</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {status?.mt5_folder ?? 'Non configurée'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Sync Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <RefreshCw size={20} />
              Synchronisation MT5
            </CardTitle>
          </CardHeader>
          <CardContent>
            {syncDiff !== null ? (
              <div className="flex items-center gap-3">
                {syncDiff > 300 ? ( // More than 5 minutes
                  <AlertCircle className="text-yellow-500" size={24} />
                ) : (
                  <CheckCircle2 className="text-green-500" size={24} />
                )}
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {syncDiff > 300 ? 'En retard' : 'À jour'}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Dernière sync: {formatDateTime(lastSync!)}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <AlertCircle className="text-gray-400" size={24} />
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">Jamais synchronisé</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Le fichier MT5 n'a pas été exporté
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </ Card>

        {/* Accounts Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FolderDown size={20} />
              Comptes MT5
            </CardTitle>
          </CardHeader>
          <CardContent>
            {status?.accounts && status.accounts.length > 0 ? (
              <div className="space-y-3">
                {status.accounts.map((account) => (
                  <div key={account.id} className="border-b border-gray-100 dark:border-gray-800 pb-2 last:border-b-0 last:pb-0">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{account.name || account.login}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {account.server} • #{account.login}
                        </p>
                      </div>
                      <span className="px-2 py-0.5 text-xs rounded bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                        Actif
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-4 text-gray-500 dark:text-gray-400">
                Aucun compte MT5 détecté
              </div>
            )}
          </CardContent>
        </Card>

        {/* System Health */}
        <Card className="md:col-span-2 lg:col-span-3">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock size={20} />
              Santé du système
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Backend</p>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="text-green-500" size={16} />
                  <p className="font-medium text-gray-900 dark:text-white">Opérationnel</p>
                </div>
              </div>
              <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Base de données</p>
                <div className="flex items-center gap-2">
                  {status?.mt5_folder ? (
                    <>
                      <CheckCircle2 className="text-green-500" size={16} />
                      <p className="font-medium text-gray-900 dark:text-white">Accessible</p>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="text-yellow-500" size={16} />
                      <p className="font-medium text-gray-900 dark:text-white">Non configurée</p>
                    </>
                  )}
                </div>
              </div>
              <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Portail</p>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="text-green-500" size={16} />
                  <p className="font-medium text-gray-900 dark:text-white">API disponible</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Actions rapides</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => window.location.href = '/trades'}
              className="px-4 py-2 rounded-lg bg-primary-600 text-white hover:bg-primary-700 flex items-center gap-2"
            >
              Voir les trades
            </button>
            <button
              onClick={() => window.location.href = '/stats'}
              className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center gap-2"
            >
              Voir les statistiques
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}