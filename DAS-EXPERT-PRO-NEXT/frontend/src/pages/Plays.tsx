import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { Plus, Edit, Trash2, Save, RefreshCw, Book } from 'lucide-react';
import { Badge } from '../components/ui/Badge';

interface Playbook {
  id: string;
  name: string;
  description: string;
  steps: string[];
  risk: 'Low' | 'Medium' | 'High';
  tags: string[];
  created_at: string;
  updated_at: string;
}

// Local storage for playbooks (would be server-backed in production)
const PLAYBOOKS_STORAGE_KEY = 'das-expert-playbooks';

export default function PlaysPage() {
  const [playbooks, setPlaybooks] = useState<Playbook[]>([]);
  const [showEditor, setShowEditor] = useState(false);
  const [editingPlaybook, setEditingPlaybook] = useState<Playbook | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [steps, setSteps] = useState<string[]>(['']);
  const [risk, setRisk] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');

  // Load playbooks from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(PLAYBOOKS_STORAGE_KEY);
    if (saved) {
      setPlaybooks(JSON.parse(saved));
    }
  }, []);

  // Save playbooks
  const savePlaybooks = (newPlaybooks: Playbook[]) => {
    localStorage.setItem(PLAYBOOKS_STORAGE_KEY, JSON.stringify(newPlaybooks));
    setPlaybooks(newPlaybooks);
  };

  // Handle new/edit
  const handleSavePlaybook = () => {
    if (!name.trim()) return;

    const allSteps = steps.filter(s => s.trim());
    const playbook: Playbook = {
      id: editingPlaybook?.id ?? crypto.randomUUID(),
      name: name.trim(),
      description: description.trim(),
      steps: allSteps,
      risk,
      tags: tags.filter(t => t.trim()),
      created_at: editingPlaybook?.created_at ?? new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    let newPlaybooks;
    if (editingPlaybook) {
      newPlaybooks = playbooks.map(p => p.id === playbook.id ? playbook : p);
    } else {
      newPlaybooks = [...playbooks, playbook];
    }

    savePlaybooks(newPlaybooks);
    setShowEditor(false);
    setEditingPlaybook(null);
    setName('');
    setDescription('');
    setSteps(['']);
    setRisk('Medium');
    setTags([]);
    setTagInput('');
  };

  // Handle delete
  const handleDeletePlaybook = (id: string) => {
    if (window.confirm('Are you sure you want to delete this playbook?')) {
      savePlaybooks(playbooks.filter(p => p.id !== id));
    }
  };

  // Handle edit
  const handleEditPlaybook = (playbook: Playbook) => {
    setEditingPlaybook(playbook);
    setName(playbook.name);
    setDescription(playbook.description);
    setSteps(playbook.steps.length > 0 ? playbook.steps : ['']);
    setRisk(playbook.risk);
    setTags(playbook.tags);
    setShowEditor(true);
  };

  // Handle new
  const handleNewPlaybook = () => {
    setEditingPlaybook(null);
    setName('');
    setDescription('');
    setSteps(['']);
    setRisk('Medium');
    setTags([]);
    setTagInput('');
    setShowEditor(true);
  };

  // Add step
  const addStep = () => {
    setSteps([...steps, '']);
  };

  // Update step
  const updateStep = (index: number, value: string) => {
    const newSteps = [...steps];
    newSteps[index] = value;
    setSteps(newSteps);
  };

  // Remove step
  const removeStep = (index: number) => {
    if (steps.length <= 1) return;
    setSteps(steps.filter((_, i) => i !== index));
  };

  // Add tag
  const addTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput('');
    }
  };

  // Remove tag
  const removeTag = (tag: string) => {
    setTags(tags.filter(t => t !== tag));
  };

  // Risk color
  const riskColors = {
    Low: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    Medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    High: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  };

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Trading Playbooks
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Strategy templates and trading setups to guide your decisions
        </p>
      </div>

      <div className="flex gap-2 mb-6">
        <Button onClick={handleNewPlaybook}>
          <Plus className="h-4 w-4 mr-2" />
          New Playbook
        </Button>
        <Button variant="outline" onClick={() => {
          const saved = localStorage.getItem(PLAYBOOKS_STORAGE_KEY);
          if (saved) setPlaybooks(JSON.parse(saved));
        }}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Playbooks Grid */}
      {playbooks.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Book className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 dark:text-gray-400 mb-4">
              No playbooks yet. Create your first playbook to get started.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {playbooks.map(playbook => (
            <Card key={playbook.id}>
              <CardHeader>
                <CardTitle className="flex justify-between items-start">
                  <span className="text-lg">{playbook.name}</span>
                  <Badge className={riskColors[playbook.risk]}>
                    {playbook.risk}
                  </Badge>
                </CardTitle>
                <CardDescription className="line-clamp-2">
                  {playbook.description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {playbook.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {playbook.tags.map(tag => (
                      <Badge key={tag} variant="outline">{tag}</Badge>
                    ))}
                  </div>
                )}
                {playbook.steps.length > 0 && (
                  <div className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                    <p className="font-medium mb-1">Steps:</p>
                    <ol className="list-decimal list-inside space-y-1 ml-4">
                      {playbook.steps.slice(0, 3).map((step, i) => (
                        <li key={i} className="line-clamp-1">{step}</li>
                      ))}
                      {playbook.steps.length > 3 && (
                        <li>and {playbook.steps.length - 3} more...</li>
                      )}
                    </ol>
                  </div>
                )}
              </CardContent>
              <CardContent className="flex justify-end gap-2 pt-0">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleEditPlaybook(playbook)}
                >
                  <Edit className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeletePlaybook(playbook.id)}
                >
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Editor Modal */}
      {showEditor && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-2xl max-h-[90vh] flex flex-col">
            <CardHeader>
              <CardTitle>
                {editingPlaybook ? 'Edit Playbook' : 'New Playbook'}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto space-y-4">
              <Input
                placeholder="Playbook name"
                value={name}
                onChange={e => setName(e.target.value)}
              />
              <Textarea
                placeholder="Description"
                value={description}
                onChange={e => setDescription(e.target.value)}
                rows={3}
              />

              {/* Risk selector */}
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Risk Level</label>
                <div className="flex gap-2 mt-2">
                  {(['Low', 'Medium', 'High'] as const).map(r => (
                    <Button
                      key={r}
                      variant={risk === r ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setRisk(r)}
                    >
                      {r}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Tags */}
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Tags</label>
                <div className="flex gap-2 mt-2">
                  <Input
                    placeholder="Add tag and press Enter"
                    value={tagInput}
                    onChange={e => setTagInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ',') {
                        e.preventDefault();
                        addTag();
                      }
                    }}
                  />
                  {tags.map(tag => (
                    <Badge key={tag} variant="outline" className="cursor-pointer" onClick={() => removeTag(tag)}>
                      {tag} ×
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Steps */}
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">Trading Steps</label>
                {steps.map((step, index) => (
                  <div key={index} className="flex gap-2 mb-2">
                    <Input
                      placeholder={`Step ${index + 1}`}
                      value={step}
                      onChange={e => updateStep(index, e.target.value)}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={addStep}
                      disabled={step === ''}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                    {steps.length > 1 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeStep(index)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
            <CardContent className="flex justify-end gap-2 pt-0">
              <Button variant="ghost" onClick={() => setShowEditor(false)}>
                Cancel
              </Button>
              <Button onClick={handleSavePlaybook}>
                <Save className="h-4 w-4 mr-2" />
                Save Playbook
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}