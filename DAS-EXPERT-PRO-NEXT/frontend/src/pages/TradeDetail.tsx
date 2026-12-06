import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tradesApi, tagsApi } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { ArrowLeft, Edit, Trash2, Save, CheckCircle2, BookOpen } from 'lucide-react';
import { formatCurrency, formatNumber, getRiskColor } from '../lib/utils';
import LoadingSpinner from '../components/ui/LoadingSpinner';

type JournalPatch = {
  setup?: string;
  emotions?: string[];
  mistakes?: string[];
  notes?: string;
  rating?: number;
  followed_plan?: boolean;
};

export default function TradeDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const tradeId = parseInt(id!, 10);

  const { data: trade, isLoading, error } = useQuery({
    queryKey: ['trade', tradeId],
    queryFn: () => tradesApi.get(tradeId),
  });

  const [isEditingJournal, setIsEditingJournal] = useState(false);
  const [journalData, setJournalData] = useState<JournalPatch>({
    setup: trade?.journal?.setup ?? '',
    emotions: trade?.journal?.emotions ?? [],
    mistakes: trade?.journal?.mistakes ?? [],
    notes: trade?.journal?.notes ?? '',
    rating: trade?.journal?.rating ?? undefined,
    followed_plan: trade?.journal?.followed_plan ?? undefined,
  });

  const updateJournalMutation = useMutation({
    mutationFn: (patch: JournalPatch) => {
      if (!tradeId) return Promise.reject('No trade ID');
      return tradesApi.update(tradeId, patch);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trade', tradeId] });
      setIsEditingJournal(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => tradesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trades'] });
      navigate('/trades');
    },
  });

  const { data: tags } = useQuery({
    queryKey: ['tags'],
    queryFn: () => tagsApi.list(),
  });

  const handleJournalSave = () => {
    updateJournalMutation.mutate(journalData);
  };

  const handleJournalCancel = () => {
    setJournalData({
      setup: trade?.journal?.setup ?? '',
      emotions: trade?.journal?.emotions ?? [],
      mistakes: trade?.journal?.mistakes ?? [],
      notes: trade?.journal?.notes ?? '',
      rating: trade?.journal?.rating ?? undefined,
      followed_plan: trade?.journal?.followed_plan ?? undefined,
    });
    setIsEditingJournal(false);
  };

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (error || !trade) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <p className="text-red-600 dark:text-red-400">Trade non trouvé</p>
          <Link to="/trades" className="mt-4 inline-block text-primary-600 hover:underline">
            Retour aux trades
          </Link>
        </div>
      </div>
    );
  }

  const pnlColor = getRiskColor(trade.r_multiple);

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <Link
            to="/trades"
            className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-2"
          >
            <ArrowLeft size={16} />
            Retour aux trades
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            {trade.instrument}
          </h1>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setIsEditingJournal(true)}
            className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-200 hover:bg-primary-200 dark:hover:bg-primary-800"
          >
            <Edit size={16} />
            Modifier
          </button>
          {trade.source === 'manual' && (
            <button
              onClick={() => {
                if (window.confirm('Supprimer ce trade manuel ? Cette action est irréversible.')) {
                  deleteMutation.mutate(trade.id);
                }
              }}
              className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-200 hover:bg-red-200 dark:hover:bg-red-800"
            >
              <Trash2 size={16} />
              Supprimer
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Trade Details */}
        <Card>
          <CardHeader>
            <CardTitle>Détails du Trade</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Direction</p>
                <span className={`font-medium ${
                  trade.direction === 'long' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {trade.direction.toUpperCase()}
                </span>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Statut</p>
                <span className="font-medium">
                  {trade.status === 'closed' ? 'Fermé' : 'Ouvert'}
                </span>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Volume</p>
                <p className="font-medium">{trade.volume}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Session</p>
                <p className="font-medium">{trade.session || '-'}</p>
              </div>
            </div>

            <div className="border-t pt-4">
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Prix</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Entrée</p>
                  <p className="font-medium">{formatCurrency(trade.entry_price)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Sortie</p>
                  <p className="font-medium">{trade.exit_price ? formatCurrency(trade.exit_price) : '-'}</p>
                </div>
              </div>
            </div>

            <div className="border-t pt-4">
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Résultat</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">P&L brut</p>
                  <p className="font-medium">{formatCurrency(trade.gross_pnl)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">P&L net</p>
                  <p className={`font-medium ${pnlColor}`}>{formatCurrency(trade.net_pnl ?? 0)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">R multiple</p>
                  <p className={`font-medium ${pnlColor}`}>
                    {trade.r_multiple !== null ? trade.r_multiple.toFixed(2) + 'R' : '-'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Points</p>
                  <p className="font-medium">{formatNumber(trade.points ?? 0)}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Price Levels */}
        <Card>
          <CardHeader>
            <CardTitle>Niveaux de Prix</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">SL initial</p>
                <p className="font-medium">{trade.initial_sl ? formatCurrency(trade.initial_sl) : '-'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">SL final</p>
                <p className="font-medium">{trade.final_sl ? formatCurrency(trade.final_sl) : '-'}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">TP initial</p>
                <p className="font-medium">{trade.initial_tp ? formatCurrency(trade.initial_tp) : '-'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">TP final</p>
                <p className="font-medium">{trade.final_tp ? formatCurrency(trade.final_tp) : '-'}</p>
              </div>
            </div>
            {trade.risk_sl && (
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">SL risque</p>
                <p className="font-medium">{formatCurrency(trade.risk_sl)}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Journal */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen size={20} />
              Journal du Trade
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isEditingJournal ? (
              <div className="space-y-4">
                <div>
                  <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Setup</label>
                  <input
                    type="text"
                    value={journalData.setup}
                    onChange={(e) => setJournalData({ ...journalData, setup: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg bg-white dark:bg-gray-800"
                    placeholder="Breakout, Pullback, News Trading..."
                  />
                </div>

                <div>
                  <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Notes</label>
                  <textarea
                    value={journalData.notes}
                    onChange={(e) => setJournalData({ ...journalData, notes: e.target.value })}
                    rows={3}
                    className="w-full px-3 py-2 border rounded-lg bg-white dark:bg-gray-800"
                    placeholder="Détails sur l'exécution, ce qui a bien marché, ce qui a manqué..."
                  />
                </div>

                <div>
                  <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Émotions</label>
                  <div className="flex flex-wrap gap-2">
                    {(tags?.emotions ?? []).map((emotion) => (
                      <button
                        key={emotion}
                        onClick={() => {
                          const newEmotions = journalData.emotions?.includes(emotion)
                            ? journalData.emotions!.filter(e => e !== emotion)
                            : [...(journalData.emotions ?? []), emotion];
                          setJournalData({ ...journalData, emotions: newEmotions });
                        }}
                        className={`px-3 py-1 text-sm rounded-full border ${
                          journalData.emotions?.includes(emotion)
                            ? 'bg-primary-100 dark:bg-primary-900 border-primary-500'
                            : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700'
                        }`}
                      >
                        {emotion}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Notes de mauvaise exécution</label>
                  <div className="flex flex-wrap gap-2">
                    {(tags?.mistakes ?? []).map((mistake) => (
                      <button
                        key={mistake}
                        onClick={() => {
                          const newMistakes = journalData.mistakes?.includes(mistake)
                            ? journalData.mistakes!.filter(m => m !== mistake)
                            : [...(journalData.mistakes ?? []), mistake];
                          setJournalData({ ...journalData, mistakes: newMistakes });
                        }}
                        className={`px-3 py-1 text-sm rounded-full border ${
                          journalData.mistakes?.includes(mistake)
                            ? 'bg-red-100 dark:bg-red-900 border-red-500'
                            : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700'
                        }`}
                      >
                        {mistake}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Rating (1-5)</label>
                  <select
                    value={journalData.rating ?? ''}
                    onChange={(e) => setJournalData({ ...journalData, rating: e.target.value ? parseInt(e.target.value) : undefined })}
                    className="px-3 py-2 border rounded-lg bg-white dark:bg-gray-800"
                  >
                    <option value="">Sélectionner...</option>
                    {[1, 2, 3, 4, 5].map((r) => (
                      <option key={r} value={r}>{r} étoiles</option>
                    ))}
                  </select>
                </div>

                <div className="flex gap-2 justify-end">
                  <button onClick={handleJournalCancel} className="px-3 py-1 rounded-lg border">
                    Annuler
                  </button>
                  <button
                    onClick={handleJournalSave}
                    disabled={updateJournalMutation.isPending}
                    className="px-3 py-1 rounded-lg bg-primary-600 text-white hover:bg-primary-700"
                  >
                    <Save size={16} className="inline mr-1" />
                    Sauvegarder
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {trade.journal?.setup && (
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Setup</p>
                    <p className="font-medium">{trade.journal.setup}</p>
                  </div>
                )}
                {trade.journal?.notes && (
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Notes</p>
                    <p className="font-medium whitespace-pre-wrap">{trade.journal.notes}</p>
                  </div>
                )}
                {trade.journal?.emotions && trade.journal.emotions.length > 0 && (
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Émotions</p>
                    <div className="flex gap-2">
                      {trade.journal.emotions.map((e) => (
                        <span key={e} className="px-2 py-1 text-xs rounded bg-blue-50 dark:bg-blue-900 text-blue-700 dark:text-blue-200">
                          {e}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {trade.journal?.mistakes && trade.journal.mistakes.length > 0 && (
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Mauvaises exécutions</p>
                    <div className="flex gap-2">
                      {trade.journal.mistakes.map((m) => (
                        <span key={m} className="px-2 py-1 text-xs rounded bg-red-50 dark:bg-red-900 text-red-700 dark:text-red-200">
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {trade.journal?.rating && (
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Rating</p>
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <span key={i}>
                          {i < trade.journal.rating! ? (
                            <CheckCircle2 size={16} className="text-yellow-400" />
                          ) : (
                            <span className="text-gray-300">☆</span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}