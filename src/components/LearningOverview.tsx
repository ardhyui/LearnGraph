/**
 * "My learning" card at the top of My Profile: the subjects the plan follows
 * (with the same "Change subjects" editor as the Today panel), progress in
 * those subjects, one clear next step back to the dashboard, and "Your data"
 * downloads (CSV/JSON, see `DownloadMyData`).
 *
 * All reads go through the account-scoped graph server functions; subjects are
 * saved by `FocusEditor` (only `focus:*` tags change).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Loader2, Pencil } from 'lucide-react';
import { DownloadMyData } from '@/components/DownloadMyData';
import { FocusEditor } from '@/components/FocusEditor';
import { useDB } from '@/lib/DBContext';
import type { LearnerProfile } from '@/lib/graph/types';
import { domainLabel, focusDomains, inFocus } from '@/lib/onboarding';
import { masteredLine, profileNextStep } from '@/lib/profile';
import { summarizeProgress, type ProgressSummary } from '@/lib/study';
import { subjectMastery, type SubjectMasteryRow } from '@/lib/subject-mastery';

interface LearningOverviewProps {
  learner: Pick<LearnerProfile, 'userId' | 'name' | 'tags'>;
  /** Reload the learner list after subjects change (updates the focus tags). */
  onSubjectsSaved: () => Promise<void> | void;
}

interface Overview {
  learnerId: string;
  progress: ProgressSummary;
  reviewsDue: number;
  mastery: SubjectMasteryRow[];
}

export function LearningOverview({ learner, onSubjectsSaved }: LearningOverviewProps) {
  const { db, isReady } = useDB();
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const changeRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const requestSeq = useRef(0);
  const currentIdRef = useRef(learner.userId);
  currentIdRef.current = learner.userId;

  const learnerId = learner.userId;
  const focus = focusDomains(learner);
  const focusKey = focus.join('\n');
  const name = learner.name || learner.userId;

  const load = useCallback(async () => {
    if (!db || !isReady) return false;
    const seq = ++requestSeq.current;
    setError(null);
    try {
      const [concepts, states, queue] = await Promise.all([
        db.listConcepts(),
        db.getLearnerKnowledgeStates(learnerId),
        db.getReviewQueue(learnerId, { limit: 1 }),
      ]);
      if (seq !== requestSeq.current) return false;
      // Same rule as the Today panel: progress follows the chosen subjects,
      // reviews cover everything learned.
      const subjects = focusKey ? focusKey.split('\n') : [];
      const inSubjects = inFocus(concepts, subjects, (c) => c.domain);
      setData({
        learnerId,
        progress: summarizeProgress(inSubjects, states),
        reviewsDue: queue.stats.totalItems,
        // Every chosen subject with concepts, using the same loaded states.
        mastery: subjectMastery(concepts, states, subjects, learnerId),
      });
      return true;
    } catch (err) {
      if (seq !== requestSeq.current) return false;
      console.error('Failed to load learning overview:', err);
      setError('Could not load your progress.');
      return false;
    }
  }, [db, isReady, learnerId, focusKey]);

  const retry = async () => {
    if (retrying) return;
    setRetrying(true);
    let ok = false;
    try {
      ok = await load();
    } finally {
      setRetrying(false);
    }
    if (ok) {
      requestAnimationFrame(() => headingRef.current?.focus());
    } else {
      requestAnimationFrame(() => errorRef.current?.focus());
    }
  };

  useEffect(() => {
    void load();
  }, [load]);

  // Messages and an open editor belong to one learner only.
  useEffect(() => {
    setNotice(null);
    setEditing(false);
  }, [learnerId]);

  const closeEditor = () => {
    setEditing(false);
    requestAnimationFrame(() => changeRef.current?.focus());
  };

  const saved = async (savedFor: string, domains: string[]) => {
    await onSubjectsSaved();
    if (currentIdRef.current !== savedFor) return;
    setNotice(
      domains.length > 0
        ? `Saved. Your plan now focuses on ${domains.map(domainLabel).join(', ')}.`
        : 'Saved. Your plan now covers all subjects.',
    );
    closeEditor();
  };

  const current = data?.learnerId === learnerId ? data : null;
  const next = current ? profileNextStep(current.progress, current.reviewsDue) : null;

  return (
    <section
      aria-labelledby="my-learning-heading"
      className="glass-card mb-8 p-4 sm:p-6"
      data-testid="my-learning"
    >
      <h2 id="my-learning-heading" ref={headingRef} tabIndex={-1} className="text-lg font-semibold text-foreground focus:outline-none">
        My learning
      </h2>
      <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
        <span data-testid="profile-focus">
          {focus.length > 0 ? `Focus: ${focus.map(domainLabel).join(', ')}` : 'All subjects'}
        </span>
        <button
          ref={changeRef}
          type="button"
          onClick={() => (editing ? closeEditor() : setEditing(true))}
          aria-expanded={editing}
          aria-controls={editing ? 'my-learning-focus-editor' : undefined}
          className="inline-flex min-h-10 items-center gap-1 font-medium text-primary hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          {focus.length > 0 ? 'Change subjects' : 'Choose subjects'}
        </button>
      </p>

      {editing && (
        <FocusEditor
          key={learnerId}
          learnerId={learnerId}
          learnerName={name}
          focus={focus}
          onSaved={saved}
          onCancel={closeEditor}
          panelId="my-learning-focus-editor"
        />
      )}

      <p
        aria-live="polite"
        role="status"
        className={notice ? 'mt-3 text-sm text-emerald-700 dark:text-emerald-400' : 'sr-only'}
      >
        {notice}
      </p>

      {error ? (
        <p ref={errorRef} role="alert" tabIndex={-1} className="mt-4 text-sm text-red-600 dark:text-red-400 focus:outline-none">
          {error}{' '}
          <button
            type="button"
            onClick={() => void retry()}
            className="font-medium underline focus-visible:outline-2 focus-visible:outline-primary"
            disabled={retrying}
            aria-busy={retrying}
          >
            Try again
          </button>
        </p>
      ) : !current ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading your progress…
        </p>
      ) : (
        <>
          <div className="mt-4">
            <p className="text-sm font-medium text-foreground" data-testid="profile-mastered">
              {masteredLine(current.progress)}
            </p>
            <div
              role="progressbar"
              aria-label="Concepts mastered"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={current.progress.percentMastered}
              aria-valuetext={masteredLine(current.progress)}
              className="mt-2 h-2 overflow-hidden rounded-full bg-primary/10"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500"
                style={{ width: `${current.progress.percentMastered}%` }}
              />
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
              {[
                ['Learning', current.progress.learning],
                ['Not started', current.progress.notStarted],
                ['To review', current.reviewsDue],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-secondary/50 p-2">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="text-lg font-semibold text-foreground">{value}</dd>
                </div>
              ))}
            </dl>
            {current.mastery.length > 0 && (
              <div className="mt-4">
                <h3 className="text-sm font-medium text-foreground">Mastery by subject</h3>
                <ul aria-label="Mastery by subject" className="mt-2 space-y-2">
                  {current.mastery.map((row) => (
                    <li key={row.domain}>
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="text-foreground">{row.label}</span>
                        <span className="text-muted-foreground">{masteredLine(row)}</span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={`${row.label} mastery`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={row.percent}
                        aria-valuetext={masteredLine(row)}
                        className="mt-1 h-1.5 overflow-hidden rounded-full bg-primary/10"
                      >
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500"
                          style={{ width: `${row.percent}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          {next && (
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">{next.hint}</p>
              <Link
                to="/"
                className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                {next.label}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          )}
        </>
      )}

      <DownloadMyData learnerId={learnerId} />

      <p role="status" aria-live="polite" className="sr-only">
        {retrying ? 'Retrying…' : data && !error ? `${data.progress.mastered} of ${data.progress.total} concepts mastered, ${data.reviewsDue} reviews due` : ''}
      </p>
    </section>
  );
}
