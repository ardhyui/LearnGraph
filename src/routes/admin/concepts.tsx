import { createFileRoute } from '@tanstack/react-router';
import { pageHead } from '@/lib/page-titles';
import { useState, useMemo, useId, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sidebar } from '@/components/Sidebar';
import { EtherealShadow } from '@/components/ui/ethereal-shadow';
import { Plus, Edit, Trash2, X, Save, BookOpen, AlertCircle, Loader2, Filter } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useConcepts, useDB } from '@/lib/DBContext';
import type { ConceptNode } from '@/lib/graph/types';
import { rememberRowFocus, restoreRowFocus } from '@/lib/focus-after-delete';
import { WorkspaceLoading } from '@/components/WorkspaceLoading';

export const Route = createFileRoute('/admin/concepts')({
  head: () => pageHead('/admin/concepts'),
  component: ConceptsPage,
});

const DOMAINS = [
  'mathematics',
  'science',
  'programming',
  'language',
  'history',
  'arts',
  'social-sciences',
  'engineering',
  'computer-science',
  'other',
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
} as const;

function ConceptsPage() {
  const { isLoading: dbLoading, error: dbError } = useDB();
  const { concepts, loading, createConcept, updateConcept, deleteConcept } = useConcepts();
  const [showForm, setShowForm] = useState(false);
  const [editingConcept, setEditingConcept] = useState<ConceptNode | null>(null);
  const [formData, setFormData] = useState({
    conceptId: '',
    name: '',
    domain: 'mathematics',
    subdomain: '',
    description: '',
    difficulty: 5,
    cognitiveLoad: 0.5,
    abstractness: 0.5,
    tags: '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [filterDomain, setFilterDomain] = useState('');
  const filterSelectId = useId();
  const ids = { conceptId: useId(), name: useId(), domain: useId(), subdomain: useId(), description: useId(), tags: useId() };
  const bannerHeadingRef = useRef<HTMLHeadingElement>(null);
  const formHeadingRef = useRef<HTMLHeadingElement>(null);
  const formTriggerRef = useRef<HTMLButtonElement | null>(null);

  function dismissBanner() {
    setError('');
    requestAnimationFrame(() => bannerHeadingRef.current?.focus());
  }

  // Filter concepts by domain
  const filteredConcepts = useMemo(() => {
    if (!filterDomain) return concepts;
    return concepts.filter(c => c.domain === filterDomain);
  }, [concepts, filterDomain]);

  async function handleSubmit(e: React.FormEvent) {
    if (saving) return;
    e.preventDefault();
    setError('');
    setSaving(true);

    const conceptData = {
      conceptId: formData.conceptId,
      name: formData.name,
      domain: formData.domain,
      subdomain: formData.subdomain || undefined,
      description: formData.description || undefined,
      difficulty: {
        absolute: formData.difficulty,
        cognitiveLoad: formData.cognitiveLoad,
        abstractness: formData.abstractness,
      },
      tags: formData.tags ? formData.tags.split(',').map((t) => t.trim()) : undefined,
    };

    try {
      if (editingConcept) {
        await updateConcept(conceptData);
      } else {
        await createConcept(conceptData);
      }

      setShowForm(false);
      setEditingConcept(null);
      resetForm();
      requestAnimationFrame(() => formTriggerRef.current?.focus());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(conceptId: string, button?: HTMLElement) {
    if (deleting) return;
    if (!confirm('Are you sure you want to delete this concept?')) return;
    setDeleting(conceptId);
    const focus = rememberRowFocus(button);

    try {
      await deleteConcept(conceptId);
      restoreRowFocus(focus);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setDeleting(null);
    }
  }

  // Show DB loading state
  if (dbLoading) {
    return <WorkspaceLoading />;
  }

  if (dbError) {
    return (
      <div className="flex min-h-screen bg-background items-center justify-center">
        <div className="text-center text-destructive">
          <AlertCircle className="w-8 h-8 mx-auto mb-3" aria-hidden="true" />
          <p>Database error: {dbError.message}</p>
        </div>
      </div>
    );
  }

  function resetForm() {
    setFormData({
      conceptId: '',
      name: '',
      domain: 'mathematics',
      subdomain: '',
      description: '',
      difficulty: 5,
      cognitiveLoad: 0.5,
      abstractness: 0.5,
      tags: '',
    });
  }

  function openEditForm(concept: ConceptNode, trigger: HTMLButtonElement) {
    setEditingConcept(concept);
    setFormData({
      conceptId: concept.conceptId,
      name: concept.name,
      domain: concept.domain,
      subdomain: concept.subdomain || '',
      description: concept.description || '',
      difficulty: concept.difficulty.absolute,
      cognitiveLoad: concept.difficulty.cognitiveLoad || 0.5,
      abstractness: concept.difficulty.abstractness || 0.5,
      tags: concept.tags?.join(', ') || '',
    });
    formTriggerRef.current = trigger;
    setShowForm(true);
    requestAnimationFrame(() => formHeadingRef.current?.focus());
  }

  function openNewForm(trigger: HTMLButtonElement) {
    setEditingConcept(null);
    resetForm();
    formTriggerRef.current = trigger;
    setShowForm(true);
    requestAnimationFrame(() => formHeadingRef.current?.focus());
  }

  function closeForm() {
    setShowForm(false);
    requestAnimationFrame(() => formTriggerRef.current?.focus());
  }

  function getDifficultyColor(difficulty: number): string {
    if (difficulty <= 3) return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';
    if (difficulty <= 6) return 'bg-amber-500/10 text-amber-600 dark:text-amber-400';
    return 'bg-red-500/10 text-red-600 dark:text-red-400';
  }

  function getDomainColor(domain: string): string {
    const colors: Record<string, string> = {
      mathematics: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
      science: 'bg-green-500/10 text-green-600 dark:text-green-400',
      programming: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
      language: 'bg-pink-500/10 text-pink-600 dark:text-pink-400',
      history: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
      arts: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
      'social-sciences': 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400',
      engineering: 'bg-orange-500/10 text-orange-600 dark:text-orange-400',
      other: 'bg-gray-500/10 text-gray-600 dark:text-gray-400',
    };
    return colors[domain] || colors.other;
  }

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-background">
      <Sidebar />

      <main className="flex-1 min-w-0 relative overflow-hidden">
        {/* Background Effect */}
        <div className="absolute inset-0 pointer-events-none">
          <EtherealShadow
            color="rgba(16, 185, 129, 0.12)"
            animation={{ scale: 30, speed: 40 }}
            noise={{ opacity: 0.3, scale: 0.8 }}
          />
        </div>

        <div className="relative z-10 px-8 py-10 max-w-6xl mx-auto">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-8"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 rounded-xl bg-emerald-500/10">
                <BookOpen className="w-6 h-6 text-emerald-500" aria-hidden="true" />
              </div>
              <h1 ref={bannerHeadingRef} tabIndex={-1} className="text-3xl font-bold text-foreground">Concepts</h1>
            </div>
            <p className="text-muted-foreground ml-14">
              Build your knowledge graph with concept nodes
            </p>
          </motion.div>

          {/* Error Message */}
          <AnimatePresence>
            {error && (
              <motion.div
                role="alert"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-6 p-4 rounded-xl bg-destructive/10 border border-destructive/20 flex items-center gap-3"
              >
                <AlertCircle className="w-5 h-5 text-destructive" aria-hidden="true" />
                <span className="text-destructive">{error}</span>
                <button
                  type="button"
                  aria-label="Dismiss error message"
                  onClick={() => dismissBanner()}
                  className="ml-auto text-destructive/70 hover:text-destructive focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Actions Bar */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="flex justify-between items-center mb-6"
          >
            <button
              type="button"
              onClick={(e) => openNewForm(e.currentTarget)}
              className="btn btn-primary flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-primary"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Concept
            </button>

            <div className="flex items-center gap-3">
              <Filter className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
              <label htmlFor={filterSelectId} className="text-sm font-medium text-foreground">
                Domain
              </label>
              <select
                id={filterSelectId}
                value={filterDomain}
                onChange={(e) => setFilterDomain(e.target.value)}
                className="form-input py-2 min-w-[180px]"
              >
                <option value="">All Domains</option>
                {DOMAINS.map((d) => (
                  <option key={d} value={d}>
                    {d.charAt(0).toUpperCase() + d.slice(1).replace('-', ' ')}
                  </option>
                ))}
              </select>
            </div>
          </motion.div>

          {/* Form */}
          <AnimatePresence>
            {showForm && (
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="glass-card p-6 mb-6"
              >
                <div className="flex justify-between items-center mb-6">
                  <h2 ref={formHeadingRef} tabIndex={-1} className="text-lg font-semibold text-foreground focus:outline-none">
                    {editingConcept ? 'Edit Concept' : 'New Concept'}
                  </h2>
                  <button
                    type="button"
                    aria-label="Close the form"
                    onClick={closeForm}
                    className="p-2 rounded-lg hover:bg-muted transition-colors focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <X className="w-5 h-5 text-muted-foreground" aria-hidden="true" />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor={ids.conceptId} className="form-label">
                        Concept ID <span className="text-destructive">*</span>
                      </label>
                      <input
                        id={ids.conceptId}
                        type="text"
                        value={formData.conceptId}
                        onChange={(e) => setFormData({ ...formData, conceptId: e.target.value })}
                        disabled={!!editingConcept}
                        required
                        className="form-input disabled:opacity-50"
                        placeholder="e.g., linear-equations"
                      />
                    </div>

                    <div>
                      <label htmlFor={ids.name} className="form-label">
                        Name <span className="text-destructive">*</span>
                      </label>
                      <input
                        id={ids.name}
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        required
                        className="form-input"
                        placeholder="e.g., Linear Equations"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor={ids.domain} className="form-label">
                        Domain <span className="text-destructive">*</span>
                      </label>
                      <select
                        id={ids.domain}
                        value={formData.domain}
                        onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
                        required
                        className="form-input"
                      >
                        {DOMAINS.map((d) => (
                          <option key={d} value={d}>
                            {d.charAt(0).toUpperCase() + d.slice(1).replace('-', ' ')}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor={ids.subdomain} className="form-label">Subdomain</label>
                      <input
                        id={ids.subdomain}
                        type="text"
                        value={formData.subdomain}
                        onChange={(e) => setFormData({ ...formData, subdomain: e.target.value })}
                        className="form-input"
                        placeholder="e.g., Algebra"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor={ids.description} className="form-label">Description</label>
                    <textarea
                      id={ids.description}
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="form-input min-h-[80px] resize-none"
                      placeholder="Describe what this concept covers..."
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="form-label">
                        Difficulty (1-10):{' '}
                        <span className="font-semibold text-foreground">{formData.difficulty}</span>
                      </label>
                      <input
                        type="range"
                        min="1"
                        max="10"
                        value={formData.difficulty}
                        onChange={(e) =>
                          setFormData({ ...formData, difficulty: parseInt(e.target.value) })
                        }
                        aria-label="Difficulty (1-10)"
                        className="w-full accent-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      />
                    </div>

                    <div>
                      <label className="form-label">
                        Cognitive Load:{' '}
                        <span className="font-semibold text-foreground">
                          {formData.cognitiveLoad.toFixed(2)}
                        </span>
                      </label>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={formData.cognitiveLoad * 100}
                        onChange={(e) =>
                          setFormData({ ...formData, cognitiveLoad: parseInt(e.target.value) / 100 })
                        }
                        aria-label="Cognitive load"
                        className="w-full accent-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      />
                    </div>

                    <div>
                      <label className="form-label">
                        Abstractness:{' '}
                        <span className="font-semibold text-foreground">
                          {formData.abstractness.toFixed(2)}
                        </span>
                      </label>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={formData.abstractness * 100}
                        onChange={(e) =>
                          setFormData({ ...formData, abstractness: parseInt(e.target.value) / 100 })
                        }
                        aria-label="Abstractness"
                        className="w-full accent-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor={ids.tags} className="form-label">Tags (comma-separated)</label>
                    <input
                      id={ids.tags}
                      type="text"
                      value={formData.tags}
                      onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                      className="form-input"
                      placeholder="e.g., algebra, equations, foundational"
                    />
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="submit"
                      className="btn btn-success flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-primary"
                      disabled={saving}
                      aria-busy={saving}
                    >
                      <Save className="w-4 h-4" aria-hidden="true" />
                      {editingConcept ? 'Update' : 'Create'}
                    </button>
                    <button
                      type="button"
                      onClick={closeForm}
                      className="btn btn-secondary focus-visible:outline-2 focus-visible:outline-primary"
                      disabled={saving}
                    >
                      Cancel
                    </button>
                  </div>
                  <p role="status" aria-live="polite" className="sr-only">{saving ? 'Saving the concept…' : ''}</p>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Content */}
          {loading ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-16"
            >
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground mx-auto mb-3" aria-hidden="true" />
              <p className="text-muted-foreground">Loading concepts...</p>
            </motion.div>
          ) : filteredConcepts.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-16 glass-card"
            >
              <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
                <BookOpen className="w-8 h-8 text-muted-foreground" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-medium text-foreground mb-2">No concepts yet</h3>
              <p className="text-muted-foreground mb-6">
                Click &quot;Add Concept&quot; to create your first concept node
              </p>
              <button
                type="button"
                onClick={(e) => openNewForm(e.currentTarget)}
                className="btn btn-primary focus-visible:outline-2 focus-visible:outline-primary"
              >
                <Plus className="w-4 h-4 mr-2" aria-hidden="true" />
                Add Concept
              </button>
            </motion.div>
          ) : (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="grid gap-4"
            >
              {filteredConcepts.map((concept, index) => (
                <motion.div
                  key={concept.conceptId}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.05 }}
                  className="glass-card p-5 hover:shadow-lg transition-all duration-300"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-green-500 flex items-center justify-center shadow-lg shadow-emerald-500/20 flex-shrink-0">
                        <BookOpen className="w-6 h-6 text-white" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-lg text-foreground">{concept.name}</h3>
                        <code className="text-sm text-muted-foreground">{concept.conceptId}</code>
                        {concept.description && (
                          <p className="text-muted-foreground mt-2 text-sm">{concept.description}</p>
                        )}
                        <div className="flex flex-wrap gap-2 mt-3">
                          <span className={cn('px-2.5 py-1 rounded-lg text-xs font-medium', getDomainColor(concept.domain))}>
                            {concept.domain}
                          </span>
                          {concept.subdomain && (
                            <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-muted text-muted-foreground">
                              {concept.subdomain}
                            </span>
                          )}
                          <span className={cn('px-2.5 py-1 rounded-lg text-xs font-medium', getDifficultyColor(concept.difficulty.absolute))}>
                            Difficulty: {concept.difficulty.absolute}/10
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      <button
                        type="button"
                        aria-label={`Edit ${concept.name}`}
                        onClick={(e) => openEditForm(concept, e.currentTarget)}
                        className="p-2 rounded-lg hover:bg-blue-500/10 text-blue-500 transition-colors focus-visible:outline-2 focus-visible:outline-primary"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${concept.name}`}
                        onClick={(e) => handleDelete(concept.conceptId, e.currentTarget)}
                        className="p-2 rounded-lg hover:bg-destructive/10 text-destructive transition-colors focus-visible:outline-2 focus-visible:outline-primary"
                        disabled={deleting !== null}
                        aria-busy={deleting === concept.conceptId}
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
              <p role="status" aria-live="polite" className="sr-only">{deleting ? 'Deleting the concept…' : ''}</p>
            </motion.div>
          )}
        </div>
      </main>
    </div>
  );
}
