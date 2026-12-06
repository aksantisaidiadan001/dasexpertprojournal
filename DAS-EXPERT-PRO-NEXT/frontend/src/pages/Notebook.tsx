import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { Plus, Edit, Trash2, Save, RefreshCw } from 'lucide-react';
import { format, subDays } from 'date-fns';

interface NotebookEntry {
  id: string;
  date: string;
  title: string;
  content: string;
  tags: string[];
  created_at: string;
  updated_at: string;
}

// Local storage keys
const NOTEBOOK_STORAGE_KEY = 'das-expert-notebook-entries';

export default function NotebookPage() {
  const [entries, setEntries] = useState<NotebookEntry[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [editingEntry, setEditingEntry] = useState<NotebookEntry | null>(null);
  const [showEditor, setShowEditor] = useState(false);

  // Load entries from localStorage on mount
  useState(() => {
    const saved = localStorage.getItem(NOTEBOOK_STORAGE_KEY);
    if (saved) {
      setEntries(JSON.parse(saved));
    }
  });

  // Save entries to localStorage
  const saveEntries = (newEntries: NotebookEntry[]) => {
    localStorage.setItem(NOTEBOOK_STORAGE_KEY, JSON.stringify(newEntries));
    setEntries(newEntries);
  };

  // Get today's entry
  const todaysEntry = useMemo(() => {
    const todayStr = format(selectedDate, 'yyyy-MM-dd');
    return entries.find(e => e.date === todayStr);
  }, [entries, selectedDate]);

  // Navigate dates
  const navigatePrev = () => {
    setSelectedDate(prev => subDays(prev, 1));
  };

  const navigateNext = () => {
    setSelectedDate(prev => addDays(prev, 1));
  };

  // Handle new entry
  const handleNewEntry = () => {
    const newEntry: NotebookEntry = {
      id: crypto.randomUUID(),
      date: format(selectedDate, 'yyyy-MM-dd'),
      title: format(selectedDate, 'EEEE, MMMM d, yyyy'),
      content: '',
      tags: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    setEditingEntry(newEntry);
    setShowEditor(true);
  };

  // Handle save
  const handleSave = (updated: NotebookEntry) => {
    const newEntries = entries.map(e =>
      e.id === updated.id ? { ...updated, updated_at: new Date().toISOString() } : e
    );
    if (entries.find(e => e.id === updated.id)) {
      newEntries.push(updated);
    }
    saveEntries(newEntries);
    setShowEditor(false);
    setEditingEntry(null);
  };

  // Handle delete
  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this entry?')) {
      saveEntries(entries.filter(e => e.id !== id));
    }
  };

  if (showEditor && editingEntry) {
    return (
      <div className="p-4 lg:p-6 max-w-7xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>
              {editingEntry.id.startsWith('temp-') ? 'New Entry' : 'Edit Entry'}
            </CardTitle>
            <CardDescription>
              {format(selectedDate, 'EEEE, MMMM d, yyyy')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              placeholder="Title"
              value={editingEntry.title}
              onChange={e => setEditingEntry({...editingEntry, title: e.target.value})}
            />
            <Textarea
              placeholder="Write your thoughts, notes, or reflections..."
              value={editingEntry.content}
              onChange={e => setEditingEntry({...editingEntry, content: e.target.value})}
              className="min-h-[200px]"
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setShowEditor(false)}>
                Cancel
              </Button>
              <Button onClick={() => handleSave(editingEntry)}>
                <Save className="h-4 w-4 mr-2" />
                Save
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Notebook
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Personal notes, reflections, and trading ideas
        </p>
      </div>

      <div className="flex gap-2 mb-6">
        <Button onClick={handleNewEntry}>
          <Plus className="h-4 w-4 mr-2" />
          New Entry
        </Button>
        <Button variant="outline" onClick={() => {
          const saved = localStorage.getItem(NOTEBOOK_STORAGE_KEY);
          if (saved) setEntries(JSON.parse(saved));
        }}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Date picker */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Today's Entry</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between mb-4">
            <Button variant="ghost" onClick={navigatePrev}>
              ← Prev
            </Button>
            <span className="text-lg font-medium">
              {format(selectedDate, 'MMMM d, yyyy')}
            </span>
            <Button variant="ghost" onClick={navigateNext}>
              Next →
            </Button>
          </div>

          {todaysEntry ? (
            <div className="border rounded-lg p-4">
              <h2 className="text-xl font-semibold mb-2">{todaysEntry.title}</h2>
              {todaysEntry.content ? (
                <div className="prose dark:prose-invert max-w-none">
                  {todaysEntry.content.split('\n').map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 dark:text-gray-400">No content yet. Click "New Entry" to write.</p>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500 dark:text-gray-400 mb-4">
                No entry for this date. Click "New Entry" to start writing.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Entries list */}
      <Card>
        <CardHeader>
          <CardTitle>All Entries</CardTitle>
          <CardDescription>Your notebook history</CardDescription>
        </CardHeader>
        <CardContent>
          {entries.length === 0 ? (
            <p className="text-center text-gray-500 py-8">
              No notebook entries yet. Create your first entry above!
            </p>
          ) : (
            <div className="space-y-4">
              {entries
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                .map(entry => (
                  <div key={entry.id} className="border rounded-lg p-4 hover:shadow-sm transition-shadow">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-medium">{entry.title}</h3>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingEntry(entry);
                            setShowEditor(true);
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(entry.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      {format(new Date(entry.date), 'MMMM d, yyyy')}
                    </p>
                    {entry.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-2">
                        {entry.tags.map(tag => (
                          <span
                            key={tag}
                            className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-800 rounded"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                    {entry.content && (
                      <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-3">
                        {entry.content.split('\n')[0]}
                      </p>
                    )}
                  </div>
                ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function addDays(date: Date, days: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}