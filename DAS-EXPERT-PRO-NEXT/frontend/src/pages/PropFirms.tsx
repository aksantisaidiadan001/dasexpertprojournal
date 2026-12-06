import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Progress } from '../components/ui/Progress';
import { Plus, Edit, Trash2, RefreshCw, Calendar, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { format } from 'date-fns';

interface PropFirm {
  id: string;
  name: string;
  targetProfit: number;
  startingBalance: number;
  maxDrawdown: number;
  startDate: string;
  targetDate: string;
  currentBalance: number;
  status: 'active' | 'pending' | 'passed' | 'failed' | 'completed';
  evaluationType: 'standard' | 'verdict';
  created_at: string;
  updated_at: string;
}

// Local storage for prop firms
const PROP_FIRMS_STORAGE_KEY = 'das-expert-prop-firms';

export default function PropFirmsPage() {
  const [firms, setFirms] = useState<PropFirm[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingFirm, setEditingFirm] = useState<PropFirm | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [targetProfit, setTargetProfit] = useState(1000);
  const [startingBalance, setStartingBalance] = useState(10000);
  const [maxDrawdown, setMaxDrawdown] = useState(1000);
  const today = new Date().toISOString().split('T')[0] as string;
  const [startDate, setStartDate] = useState<string>(today);
  const [targetDate, setTargetDate] = useState('');
  const [evaluationType, setEvaluationType] = useState<'standard' | 'verdict'>('standard');

  // Load from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(PROP_FIRMS_STORAGE_KEY);
    if (saved) {
      setFirms(JSON.parse(saved));
    }
  }, []);

  // Save to localStorage
  const saveFirms = (newFirms: PropFirm[]) => {
    localStorage.setItem(PROP_FIRMS_STORAGE_KEY, JSON.stringify(newFirms));
    setFirms(newFirms);
  };

  // Calculate profit percentage
  const calculateProfitPercent = (firm: PropFirm) => {
    const profit = firm.currentBalance - firm.startingBalance;
    return (profit / firm.targetProfit) * 100;
  };

  // Check if passed
  const isPassed = (firm: PropFirm) => {
    const profit = firm.currentBalance - firm.startingBalance;
    const drawdown = firm.startingBalance - Math.min(firm.currentBalance, firm.startingBalance);
    return profit >= firm.targetProfit && drawdown <= firm.maxDrawdown;
  };

  // Get status variant
  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'passed':
      case 'completed':
        return 'default' as const;
      case 'active':
        return 'secondary' as const;
      case 'failed':
        return 'destructive' as const;
      default:
        return 'outline' as const;
    }
  };

  // Handle form save
  const handleSaveFirm = () => {
    if (!name.trim() || !targetDate) return;

    const firm: PropFirm = {
      id: editingFirm?.id ?? crypto.randomUUID(),
      name: name.trim(),
      targetProfit: parseInt(targetProfit.toString()),
      startingBalance: parseFloat(startingBalance.toString()),
      maxDrawdown: parseFloat(maxDrawdown.toString()),
      startDate: startDate ?? today,
      targetDate,
      currentBalance: parseFloat(startingBalance.toString()),
      status: 'active',
      evaluationType,
      created_at: editingFirm?.created_at ?? new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    let newFirms;
    if (editingFirm) {
      newFirms = firms.map(f => f.id === firm.id ? firm : f);
    } else {
      newFirms = [...firms, firm];
    }

    saveFirms(newFirms);
    setShowForm(false);
    setEditingFirm(null);
    setName('');
    setTargetProfit(1000);
    setStartingBalance(10000);
    setMaxDrawdown(1000);
    setStartDate(today);
    setTargetDate('');
    setEvaluationType('standard');
  };

  // Handle delete
  const handleDeleteFirm = (id: string) => {
    if (window.confirm('Are you sure you want to delete this prop firm?')) {
      saveFirms(firms.filter(f => f.id !== id));
    }
  };

  // Handle edit
  const handleEditFirm = (firm: PropFirm) => {
    setEditingFirm(firm);
    setName(firm.name);
    setTargetProfit(firm.targetProfit);
    setStartingBalance(firm.startingBalance);
    setMaxDrawdown(firm.maxDrawdown);
    setStartDate(firm.startDate ?? today);
    setTargetDate(firm.targetDate);
    setEvaluationType(firm.evaluationType);
    setShowForm(true);
  };

  // Handle new
  const handleNewFirm = () => {
    setEditingFirm(null);
    setName('');
    setTargetProfit(1000);
    setStartingBalance(10000);
    setMaxDrawdown(1000);
    setStartDate(today);
    setTargetDate('');
    setEvaluationType('standard');
    setShowForm(true);
  };

  // Filter active firms only
  const activeFirms = firms.filter(f => f.status === 'active');

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Prop Firms
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Track your prop firm evaluations and challenges
        </p>
      </div>

      <div className="flex gap-2 mb-6">
        <Button onClick={handleNewFirm}>
          <Plus className="h-4 w-4 mr-2" />
          New Evaluation
        </Button>
        <Button variant="outline" onClick={() => {
          const saved = localStorage.getItem(PROP_FIRMS_STORAGE_KEY);
          if (saved) setFirms(JSON.parse(saved));
        }}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-3 mb-6">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-gray-500 dark:text-gray-400">Active Challenges</p>
            <p className="text-2xl font-bold">{activeFirms.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-gray-500 dark:text-gray-400">Passed</p>
            <p className="text-2xl font-bold text-green-600">
              {firms.filter(f => f.status === 'passed' || f.status === 'completed').length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-gray-500 dark:text-gray-400">Total Profit Target</p>
            <p className="text-2xl font-bold text-blue-600">
              ${firms.reduce((sum, f) => sum + f.targetProfit, 0).toLocaleString()}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Prop Firms List */}
      {activeFirms.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 dark:text-gray-400 mb-4">
              No active prop firm evaluations. Create your first evaluation using the button above.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4 mb-6">
          {activeFirms.map(firm => {
            const profitPercent = calculateProfitPercent(firm);
            const passed = isPassed(firm);
            const targetDateObj = new Date(firm.targetDate);
            const daysLeft = targetDateObj ? Math.ceil(
              (targetDateObj.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
            ) : 0;

            return (
              <Card key={firm.id}>
                <CardHeader className="flex flex-row items-start justify-between">
                  <div>
                    <CardTitle>{firm.name}</CardTitle>
                    <CardDescription>
                      {firm.evaluationType === 'verdict' ? 'Verdict Evaluation' : 'Standard Evaluation'}
                    </CardDescription>
                  </div>
                  <Badge variant={getStatusVariant(firm.status)}>
                    {firm.status}
                  </Badge>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Profit Progress */}
                    <div>
                      <div className="flex justify-between text-sm mb-2">
                        <span>Profit: ${Math.max(0, firm.currentBalance - firm.startingBalance).toLocaleString()}</span>
                        <span>{firm.targetProfit.toLocaleString()} target</span>
                      </div>
                      <Progress
                        value={Math.min(100, profitPercent)}
                        className="h-2"
                      />
                    </div>

                    {/* Drawdown Warning */}
                    {firm.currentBalance < firm.startingBalance && (
                      <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 text-red-500" />
                        <span className="text-sm text-red-700 dark:text-red-300">
                          Drawdown: ${(firm.startingBalance - firm.currentBalance).toLocaleString()}
                        </span>
                      </div>
                    )}

                    {/* Checkmark for passed */}
                    {passed && firm.status === 'active' && (
                      <div className="flex items-center gap-2 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                        <span className="text-sm text-green-700 dark:text-green-300">
                          Passed! You've met the profit target without hitting max drawdown.
                        </span>
                      </div>
                    )}

                    {/* Deadline info */}
                    {daysLeft > 0 && daysLeft <= 7 && (
                      <div className="flex items-center gap-2 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                        <Calendar className="h-4 w-4 text-yellow-500" />
                        <span className="text-sm text-yellow-700 dark:text-yellow-300">
                          {daysLeft} days left until deadline
                        </span>
                      </div>
                    )}

                    {/* Stats Row */}
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-gray-500 dark:text-gray-400">Current Balance</p>
                        <p className="font-medium">${firm.currentBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                      </div>
                      <div>
                        <p className="text-gray-500 dark:text-gray-400">Max Drawdown</p>
                        <p className="font-medium">${firm.maxDrawdown.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-gray-500 dark:text-gray-400">Deadline</p>
                        <p className="font-medium">{format(new Date(firm.targetDate), 'MMM d, yyyy')}</p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex justify-end gap-2 pt-2 border-t">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditFirm(firm)}
                      >
                        <Edit className="h-4 w-4" />
                        Update Balance
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteFirm(firm.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-md mx-4 max-h-[90vh]">
            <CardHeader>
              <CardTitle>
                {editingFirm ? 'Edit Evaluation' : 'New Evaluation'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 max-h-[70vh] overflow-y-auto">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Name</label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Firm/Challenge name"
                  className="mt-1"
                  autoFocus
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-200">
                  Evaluation Type
                </label>
                <div className="flex gap-2 mt-2">
                  {(['standard', 'verdict'] as const).map(type => (
                    <Button
                      key={type}
                      variant={evaluationType === type ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setEvaluationType(type)}
                    >
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Target Profit</label>
                  <Input
                    type="number"
                    value={targetProfit}
                    onChange={(e) => setTargetProfit(Number(e.target.value))}
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Starting Balance</label>
                  <Input
                    type="number"
                    value={startingBalance}
                    onChange={(e) => setStartingBalance(Number(e.target.value))}
                    className="mt-1"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Max Drawdown</label>
                <Input
                  type="number"
                  value={maxDrawdown}
                  onChange={(e) => setMaxDrawdown(Number(e.target.value))}
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Start Date</label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Target Date</label>
                <Input
                  type="date"
                  min={startDate}
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="mt-1"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button variant="ghost" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSaveFirm}>
                  Save
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}