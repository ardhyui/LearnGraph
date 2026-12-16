import { createFileRoute } from '@tanstack/react-router';
import { pageHead } from '@/lib/page-titles';
import { useState, useId, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sidebar } from '@/components/Sidebar';
import { EtherealShadow } from '@/components/ui/ethereal-shadow';
import { Plus, Edit, Trash2, X, Save, User, Users, AlertCircle, Loader2, Upload } from 'lucide-react';
import { MAX_IMPORT_BYTES } from '@/lib/learner-import';
import { importLearner } from '@/server/import.functions';
import { useLearners, useDB } from '@/lib/DBContext';
import { uuidv4 } from '@/lib/uuid';
import { rememberRowFocus, restoreRowFocus } from '@/lib/focus-after-delete';
import { WorkspaceLoading } from '@/components/WorkspaceLoading';
import { DownloadWorkspace } from '@/components/DownloadWorkspace';
import { RefreshExampleData } from '@/components/RefreshExampleData';

export const Route = createFileRoute('/admin/learners')({
  head: () => pageHead('/admin/learners'),
  component: LearnersPage,
});

interface LearnerFormData {
  userId: string;
  name: string;
  email: string;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

function LearnersPage() {
  const { isLoading: dbLoading, error: dbError } = useDB();
  const { learners, loading, createLearner, updateLearner, deleteLearner, refresh } = useLearners();
  const [showForm, setShowForm] = useState(false);
  const [editingLearner, setEditingLearner] = useState<LearnerFormData | null>(null);
  const [formData, setFormData] = useState<LearnerFormData>({ userId: '', name: '', email: '' });
  const [error, setError] = useState('');
  const [importing, setImporting] = useState(false);
  const [importNotice, setImportNotice] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);
  const ids = { userId: useId(), name: useId(), email: useId() };
  const bannerHeadingRef = useRef<HTMLHeadingElement>(null);
  const formHeadingRef = useRef<HTMLHeadingElement>(null);
  const formTriggerRef = useRef<HTMLButtonElement | null>(null);

  function dismissBanner() {
    setError('');
    requestAnimationFrame(() => bannerHeadingRef.current?.focus());
  }

  async function handleImport(file: File) {
    setError('');
    setImportNotice('');
    if (file.size > MAX_IMPORT_BYTES) {
      setError('The file is too large to import (max 2 MB).');
      return;
    }
    setImporting(true);
    try {
      const result = await importLearner({ data: { text: await file.text() } });
      await refresh();
      const parts = [`Imported “${result.name}” as a new learner with ${result.imported} progress ${result.imported === 1 ? 'record' : 'records'}.`];
      if (result.skippedConcepts.length) parts.push(`${result.skippedConcepts.length} skipped: concepts not in this workspace.`);
      if (result.capped.length) parts.push(`${result.capped.length} quiz-checked ${result.capped.length === 1 ? 'concept stays' : 'concepts stay'} below mastered until a quiz is passed.`);
      setImportNotice(parts.join(' '));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not import the file.');
    } finally {
      setImporting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    try {
      const userId = formData.userId || uuidv4();
      if (editingLearner) {
        await updateLearner(editingLearner.userId, {
          name: formData.name,
          email: formData.email || undefined,
        });
      } else {
        await createLearner(userId, {
          name: formData.name,
          email: formData.email || undefined,
        });
      }

      setShowForm(false);
      setEditingLearner(null);
      setFormData({ userId: '', name: '', email: '' });
      requestAnimationFrame(() => formTriggerRef.current?.focus());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    }
  }

  async function handleDelete(userId: string, button?: HTMLElement) {
    if (deleting) return;
    if (!confirm('Are you sure you want to delete this learner?')) return;
    setDeleting(userId);
    const focus = rememberRowFocus(button);

    try {
      await deleteLearner(userId);
      restoreRowFocus(focus);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setDeleting(null);
    }
  }

  function openEditForm(learner: { userId: string; name?: string; email?: string }, trigger: HTMLButtonElement) {
    setEditingLearner({
      userId: learner.userId,
      name: learner.name || '',
      email: learner.email || '',
    });
    setFormData({
      userId: learner.userId,
      name: learner.name || '',
      email: learner.email || '',
    });
    formTriggerRef.current = trigger;
    setShowForm(true);
    requestAnimationFrame(() => formHeadingRef.current?.focus());
  }

  function openNewForm(trigger: HTMLButtonElement) {
    setEditingLearner(null);
    setFormData({ userId: '', name: '', email: '' });
    formTriggerRef.current = trigger;
    setShowForm(true);
    requestAnimationFrame(() => formHeadingRef.current?.focus());
  }

  function closeForm() {
    setShowForm(false);
    requestAnimationFrame(() => formTriggerRef.current?.focus());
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

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-background">
      <Sidebar />

      <main className="flex-1 min-w-0 relative overflow-hidden">
        {/* Background Effect */}
        <div className="absolute inset-0 pointer-events-none">
          <EtherealShadow
            color="rgba(59, 130, 246, 0.12)"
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
              <div className="p-2.5 rounded-xl bg-blue-500/10">
                <Users className="w-6 h-6 text-blue-500" aria-hidden="true" />
              </div>
              <h1 ref={bannerHeadingRef} tabIndex={-1} className="text-3xl font-bold text-foreground">Learners</h1>
            </div>
            <p className="text-muted-foreground ml-14">
              Manage learner profiles and psychometric data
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

          {/* Add Button */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mb-6 flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              onClick={(e) => openNewForm(e.currentTarget)}
              className="btn btn-primary flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-primary"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Learner
            </button>
            {/* Roadmap M3: import a learner from a LearnGraph JSON export (always a new learner). */}
            <label className="btn btn-secondary flex cursor-pointer items-center gap-2 focus-within:ring-2 focus-within:ring-primary" aria-busy={importing}>
              <Upload className="w-4 h-4" aria-hidden="true" />
              {importing ? 'Importing…' : 'Import from a file'}
              <input
                type="file"
                accept="application/json,.json"
                className="sr-only"
                disabled={importing}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) void handleImport(file);
                }}
              />
            </label>
            {/* Roadmap P0 #6: one JSON file with every learner (profile + states)
                and the workspace's own concepts and prerequisites. */}
            <DownloadWorkspace />
            {/* Roadmap P0 #2: example progress seeded before round #17 can be
                moved to "as of now" on request (dates only, demo learners only). */}
            <RefreshExampleData />
            <p role="status" aria-live="polite" className="sr-only">
              {importing ? 'Importing the learner file…' : ''}
            </p>
          </motion.div>
          <p role="status" aria-live="polite" className={importNotice ? 'mb-6 text-sm text-emerald-700 dark:text-emerald-400' : 'sr-only'} data-testid="import-notice">
            {importNotice}
          </p>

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
                    {editingLearner ? 'Edit Learner' : 'New Learner'}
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
                  <div>
                    <label htmlFor={ids.userId} className="form-label">
                      User ID{' '}
                      {!editingLearner && (
                        <span className="text-muted-foreground font-normal">(auto-generated if empty)</span>
                      )}
                    </label>
                    <input
                      id={ids.userId}
                      type="text"
                      value={formData.userId}
                      onChange={(e) => setFormData({ ...formData, userId: e.target.value })}
                      disabled={!!editingLearner}
                      className="form-input disabled:opacity-50"
                      placeholder="e.g., user-123"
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
                      placeholder="e.g., John Doe"
                    />
                  </div>

                  <div>
                    <label htmlFor={ids.email} className="form-label">Email</label>
                    <input
                      id={ids.email}
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="form-input"
                      placeholder="e.g., john@example.com"
                    />
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button type="submit" className="btn btn-success flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-primary">
                      <Save className="w-4 h-4" aria-hidden="true" />
                      {editingLearner ? 'Update' : 'Create'}
                    </button>
                    <button
                      type="button"
                      onClick={closeForm}
                      className="btn btn-secondary focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      Cancel
                    </button>
                  </div>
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
              <p className="text-muted-foreground">Loading learners...</p>
            </motion.div>
          ) : learners.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-16 glass-card"
            >
              <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
                <Users className="w-8 h-8 text-muted-foreground" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-medium text-foreground mb-2">No learners yet</h3>
              <p className="text-muted-foreground mb-6">
                Click &quot;Add Learner&quot; to create your first learner profile
              </p>
              <button type="button" onClick={(e) => openNewForm(e.currentTarget)} className="btn btn-primary focus-visible:outline-2 focus-visible:outline-primary">
                <Plus className="w-4 h-4 mr-2" aria-hidden="true" />
                Add Learner
              </button>
            </motion.div>
          ) : (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="glass-card overflow-hidden"
            >
              <div className="overflow-x-auto">
                <table className="stack-table w-full" role="table">
                  <caption className="sr-only">Learners</caption>
                  <thead role="rowgroup">
                    <tr role="row" className="border-b border-border/50">
                      <th scope="col" role="columnheader" className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Learner
                      </th>
                      <th scope="col" role="columnheader" className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        User ID
                      </th>
                      <th scope="col" role="columnheader" className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Email
                      </th>
                      <th scope="col" role="columnheader" className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Created
                      </th>
                      <th scope="col" role="columnheader" className="px-6 py-4 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody role="rowgroup" className="divide-y divide-border/30">
                    {learners.map((learner, index) => (
                      <motion.tr
                        role="row"
                        key={learner.userId}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: index * 0.05 }}
                        className="hover:bg-muted/30 transition-colors"
                      >
                        <th scope="row" role="rowheader" className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
                              <User className="w-5 h-5 text-white" aria-hidden="true" />
                            </div>
                            <span className="font-medium text-foreground">{learner.name}</span>
                          </div>
                        </th>
                        <td role="cell" data-label="User ID" className="px-6 py-4 whitespace-nowrap">
                          <code className="text-sm text-muted-foreground bg-muted px-2 py-1 rounded">
                            {learner.userId}
                          </code>
                        </td>
                        <td role="cell" data-label="Email" className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground">
                          {learner.email || '—'}
                        </td>
                        <td role="cell" data-label="Created" className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground">
                          {learner.createdAt
                            ? new Date(learner.createdAt).toLocaleDateString()
                            : '—'}
                        </td>
                        <td role="cell" className="px-6 py-4 whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              aria-label={`Edit ${learner.name}`}
                              onClick={(e) => openEditForm(learner, e.currentTarget)}
                              className="p-2 rounded-lg hover:bg-blue-500/10 text-blue-500 transition-colors focus-visible:outline-2 focus-visible:outline-primary"
                              title="Edit"
                            >
                              <Edit className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${learner.name}`}
                              onClick={(e) => handleDelete(learner.userId, e.currentTarget)}
                              className="p-2 rounded-lg hover:bg-destructive/10 text-destructive transition-colors focus-visible:outline-2 focus-visible:outline-primary"
                              disabled={deleting !== null}
                              aria-busy={deleting === learner.userId}
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p role="status" aria-live="polite" className="sr-only">
                {deleting ? 'Deleting the learner…' : ''}
              </p>
            </motion.div>
          )}
        </div>
      </main>
    </div>
  );
}
