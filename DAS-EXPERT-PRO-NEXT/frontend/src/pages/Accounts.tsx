import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Plus, Edit, Trash2, Loader2 } from 'lucide-react';
import { apiClient } from '../lib/api-client';
import LoadingSpinner from '../components/ui/LoadingSpinner';

interface Account {
  id: number;
  name: string;
  currency: string;
  broker: string | null;
  active: boolean;
  leverage: number | null;
  balance: number | null;
  equity: number | null;
  created_at: string;
}

export default function AccountsPage() {
  const [showForm, setShowForm] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [broker, setBroker] = useState('');

  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['accounts'],
    queryFn: async () => {
      const response = await apiClient.get<{ accounts: Account[] }>('/accounts');
      return response.accounts;
    },
    staleTime: 1000 * 60 * 5,
  });

  const accounts = data || [];

  const createMutation = useMutation({
    mutationFn: async (newAccount: { name: string; currency: string; broker: string | null }) => {
      const response = await apiClient.post<{ account: Account }>('/accounts', newAccount);
      return response.account;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      setShowForm(false);
      setName('');
      setCurrency('USD');
      setBroker('');
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (updatedAccount: { id: number; name: string; currency: string; broker: string | null }) => {
      const response = await apiClient.put<{ account: Account }>(`/accounts/${updatedAccount.id}`, {
        name: updatedAccount.name,
        currency: updatedAccount.currency,
        broker: updatedAccount.broker,
      });
      return response.account;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      setShowForm(false);
      setEditingAccount(null);
      setName('');
      setCurrency('USD');
      setBroker('');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiClient.delete(`/accounts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
    },
  });

  useEffect(() => {
    if (editingAccount) {
      setName(editingAccount.name);
      setCurrency(editingAccount.currency);
      setBroker(editingAccount.broker || '');
    }
  }, [editingAccount]);

  const handleCreate = () => {
    if (!name.trim()) return;
    createMutation.mutate({
      name: name.trim(),
      currency,
      broker: broker.trim() || null,
    });
  };

  const handleUpdate = () => {
    if (!editingAccount || !name.trim()) return;
    updateMutation.mutate({
      id: editingAccount.id,
      name: name.trim(),
      currency,
      broker: broker.trim() || null,
    });
  };

  const handleDelete = (id: number) => {
    if (window.confirm('Are you sure you want to delete this account?')) {
      deleteMutation.mutate(id);
    }
  };

  if (isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Trading Accounts
        </h1>
        <Button
          size="sm"
          onClick={() => setShowForm(true)}
          disabled={createMutation.isPending}
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Account
        </Button>
      </div>

      {error && (
        <Card className="mb-4 border-red-200">
          <CardContent className="pt-6">
            <p className="text-red-600">Failed to load accounts: {String(error)}</p>
          </CardContent>
        </Card>
      )}

      {accounts.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-gray-500 dark:text-gray-400">
              No accounts found. Create your first account above.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {accounts.map((account) => (
            <Card key={account.id}>
              <CardHeader>
                <CardTitle className="flex justify-between items-center">
                  <span>{account.name}</span>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditingAccount(account);
                        setName(account.name);
                        setCurrency(account.currency);
                        setBroker(account.broker || '');
                        setShowForm(true);
                      }}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(account.id)}
                      disabled={deleteMutation.isPending}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </CardTitle>
                <CardDescription>
                  {account.currency} • {account.broker || 'No broker'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500 dark:text-gray-400">Active</span>
                    <span className="ml-2">
                      {account.active ? (
                        <span className="text-green-600">Yes</span>
                      ) : (
                        <span className="text-gray-400">Inactive</span>
                      )}
                    </span>
                  </div>
                  {account.leverage && (
                    <div>
                      <span className="text-gray-500 dark:text-gray-400">Leverage</span>
                      <span className="ml-2">{account.leverage}:1</span>
                    </div>
                  )}
                  {account.balance && (
                    <div>
                      <span className="text-gray-500 dark:text-gray-400">Balance</span>
                      <span className="ml-2">
                        {account.balance.toLocaleString(undefined, { style: 'currency', currency: account.currency })}
                      </span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader>
              <CardTitle>
                {editingAccount ? 'Edit Account' : 'New Account'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Name</label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Account name"
                  className="mt-1"
                  autoFocus
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Currency</label>
                <Input
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  placeholder="USD"
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Broker (optional)</label>
                <Input
                  value={broker}
                  onChange={(e) => setBroker(e.target.value)}
                  placeholder="Broker name"
                  className="mt-1"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={editingAccount ? handleUpdate : handleCreate}
                  disabled={!name.trim() || createMutation.isPending || updateMutation.isPending}
                >
                  {(createMutation.isPending || updateMutation.isPending) && (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  )}
                  {editingAccount ? 'Save' : 'Create'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}