import { useState, useEffect, useCallback, useId, useMemo, useRef, type KeyboardEvent } from 'react';
import { pageHead } from '@/lib/page-titles';
import { nextTabIndex } from '@/lib/tabs';
import { createFileRoute, Link } from '@tanstack/react-router';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Clock,
  Target,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Zap,
  Brain,
  Route as RouteIcon,
  AlertCircle,
  BookOpen,
  RefreshCw,
} from 'lucide-react';
import { Sidebar } from '@/components/Sidebar';
import { cn } from '@/lib/utils';
import { conceptLabel, conceptNameMap, learnFirstLabel } from '@/lib/gaps';
import { useLearners, useDB } from '@/lib/DBContext';
import { useActiveLearner } from '@/lib/active-learner';
import type { ConceptNode as GraphConceptNode } from '@/lib/graph/types';
import { WorkspaceLoading } from '@/components/WorkspaceLoading';
import { ConceptSearch } from '@/components/ConceptSearch';

export const Route = createFileRoute('/recommendations')({
  head: () => pageHead('/recommendations'),
  component: RecommendationsPage,
});

interface ScaffoldingStrategy {
  type: string;
  reason: string;
  priority: number;
  source?: 'general' | 'profile';
}

interface ConceptNode {
  conceptId: string;
  name: string;
  domain: string;
  description: string;
  difficulty: {
    absolute: number;
    cognitiveLoad: number;
    abstractness: number;
  };
}

interface ZPDRecommendation {
  concept: ConceptNode;
  readinessScore: number;
  estimatedMasteryTime: number;
  psychometricMatch: number;
  scaffoldingStrategies: ScaffoldingStrategy[];
  reasons: string[];
  prerequisiteChain: string[];
}

interface ZonedConcept {
  concept: ConceptNode;
  zone: 'too_easy' | 'zpd' | 'too_hard';
  readiness: number;
  prerequisitesMet: number;
  missingPrerequisites: string[];
  reason: string;
}

interface PsychometricAdjustments {
  difficultyModifier: number;
  paceRecommendation: 'slower' | 'normal' | 'faster';
  attentionConsiderations: string[];
  scaffoldingStrategies: ScaffoldingStrategy[];
  presentationStyle: string;
}

interface ZPDResult {
  userId: string;
  computedAt: string;
  computationTimeMs: number;
  tooEasy: ZonedConcept[];
  zpd: ZonedConcept[];
  tooHard: ZonedConcept[];
  recommendations: ZPDRecommendation[];
  psychometricAdjustments: PsychometricAdjustments;
  suggestedPath: string[];
}

const SCAFFOLDING_ICONS: Record<string, string> = {
  worked_example: '📝',
  guided_practice: '🎯',
  hints: '💡',
  visual_aids: '🖼️',
  chunking: '🧩',
  peer_discussion: '👥',
  analogy: '🔗',
  repetition: '🔄',
};

const SCAFFOLDING_SOURCE_LABELS: Record<'general' | 'profile', string> = {
  general: 'Always suggested',
  profile: 'From your profile',
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: 'easeOut' as const },
  },
};

const tabVariants = {
  inactive: { scale: 1 },
  active: { scale: 1.02 },
};

const TAB_IDS = ['recommendations', 'zones', 'path'] as const;
type TabId = (typeof TAB_IDS)[number];

function RecommendationsPage() {
  const { db, isLoading: dbLoading, error: dbError, isReady } = useDB();
  const { learners, loading: learnersLoading } = useLearners();
  // Same learner as on the dashboard (and the other learner pages).
  const [activeLearner, setSelectedLearner] = useActiveLearner(
    learners.map((l) => l.userId),
    learnersLoading,
  );
  const selectedLearner = activeLearner ?? '';
  const learnerSelectId = useId();
  const [zpd, setZpd] = useState<ZPDResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('recommendations');
  // The account's concepts, kept for the "Find a concept" search box on this page.
  const [searchConcepts, setSearchConcepts] = useState<GraphConceptNode[]>([]);

  // Each tab button is focused by index when the arrow keys move the selection.
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next = nextTabIndex(index, event.key, TAB_IDS.length);
    if (next === null) return;
    event.preventDefault();
    setActiveTab(TAB_IDS[next]);
    tabRefs.current[next]?.focus();
  };

  // Only the latest request may update the page (switching learners while a
  // load is in flight must not show the previous learner's recommendations).
  const requestSeq = useRef(0);

  const computeZPD = useCallback(async () => {
    if (!db || !isReady || !selectedLearner) return;
    const seq = ++requestSeq.current;

    setLoading(true);
    setError(null);
    // A new learner starts with an empty search list, never the previous one's.
    setSearchConcepts([]);

    try {
      const startTime = Date.now();
      // computeZPD returns everything we need: recommendations, psychometricAdjustments, zones.
      // The concept list only feeds the search box: if it fails, the recommendations still show.
      const [zpdResult, concepts] = await Promise.all([
        db.computeZPD(selectedLearner, { limit: 10 }),
        db.listConcepts().catch(() => []),
      ]);
      if (seq !== requestSeq.current) return;
      setSearchConcepts(concepts);
      const computationTimeMs = Date.now() - startTime;

      // Generate learning path
      const path = await db.generateLearningPath(selectedLearner);
      if (seq !== requestSeq.current) return;

      // Map database result to local interface format
      const mappedRecommendations: ZPDRecommendation[] = zpdResult.recommendations.map(rec => ({
        concept: {
          conceptId: rec.concept.conceptId,
          name: rec.concept.name || rec.concept.conceptId,
          domain: rec.concept.domain || 'general',
          description: rec.concept.description || '',
          difficulty: {
            absolute: typeof rec.concept.difficulty === 'number' ? rec.concept.difficulty : rec.concept.difficulty?.absolute || 5,
            cognitiveLoad: rec.concept.difficulty?.cognitiveLoad || 5,
            abstractness: rec.concept.difficulty?.abstractness || 5,
          },
        },
        readinessScore: rec.readinessScore,
        estimatedMasteryTime: rec.estimatedMasteryTime,
        psychometricMatch: rec.psychometricMatch,
        scaffoldingStrategies: rec.scaffoldingStrategies || [],
        reasons: rec.reasons || [],
        prerequisiteChain: rec.prerequisiteChain || [],
      }));

      // Map zoned concepts
      const mapZonedConcept = (zc: typeof zpdResult.zpd[0]): ZonedConcept => ({
        concept: {
          conceptId: zc.concept.conceptId,
          name: zc.concept.name || zc.concept.conceptId,
          domain: zc.concept.domain || 'general',
          description: zc.concept.description || '',
          difficulty: {
            absolute: typeof zc.concept.difficulty === 'number' ? zc.concept.difficulty : zc.concept.difficulty?.absolute || 5,
            cognitiveLoad: zc.concept.difficulty?.cognitiveLoad || 5,
            abstractness: zc.concept.difficulty?.abstractness || 5,
          },
        },
        zone: zc.zone as 'too_easy' | 'zpd' | 'too_hard',
        readiness: zc.readiness,
        prerequisitesMet: zc.prerequisitesMet,
        missingPrerequisites: zc.missingPrerequisites || [],
        reason: zc.reason || '',
      });

      setZpd({
        userId: selectedLearner,
        computedAt: zpdResult.computedAt || new Date().toISOString(),
        computationTimeMs,
        tooEasy: zpdResult.tooEasy.map(mapZonedConcept),
        zpd: zpdResult.zpd.map(mapZonedConcept),
        tooHard: zpdResult.tooHard.map(mapZonedConcept),
        recommendations: mappedRecommendations,
        psychometricAdjustments: zpdResult.psychometricAdjustments,
        suggestedPath: path.map(item => item.conceptId),
      });
    } catch (err) {
      if (seq !== requestSeq.current) return;
      setError(err instanceof Error ? err.message : 'Failed to compute recommendations');
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, [db, isReady, selectedLearner]);

  useEffect(() => {
    if (isReady && selectedLearner) {
      computeZPD();
    }
  }, [isReady, selectedLearner, computeZPD]);

  // Every concept is classified into one of the three zones, so this maps any
  // prerequisite id the engine returns to its name.
  const conceptNames = useMemo(
    () => conceptNameMap(zpd ? [...zpd.tooEasy, ...zpd.zpd, ...zpd.tooHard].map((zc) => zc.concept) : []),
    [zpd],
  );

  const getDifficultyColor = (difficulty: number) => {
    if (difficulty <= 3) return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';
    if (difficulty <= 6) return 'bg-amber-500/10 text-amber-600 dark:text-amber-400';
    return 'bg-red-500/10 text-red-600 dark:text-red-400';
  };

  const getReadinessColor = (readiness: number) => {
    if (readiness >= 0.8) return 'text-emerald-500';
    if (readiness >= 0.5) return 'text-amber-500';
    return 'text-red-500';
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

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

      <main className="flex-1 min-w-0 w-full px-4 py-6 sm:px-8 sm:py-10 max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-xl bg-gradient-to-br from-pink-500 to-rose-500 shadow-lg shadow-pink-500/25">
              <Sparkles className="w-6 h-6 text-white" aria-hidden="true" />
            </div>
            <h1 className="text-3xl font-bold text-foreground">
              What Should I Learn Next?
            </h1>
          </div>
          <p className="text-muted-foreground sm:ml-14">
            Concepts you’re ready for now, picked from what you already know.
          </p>
        </motion.div>

        {/* Learner Selector */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.5 }}
          className="glass-card p-5 mb-6"
        >
          <div className="flex items-center gap-4">
            <label htmlFor={learnerSelectId} className="font-medium text-foreground">Learner</label>
            <select
              id={learnerSelectId}
              value={selectedLearner}
              onChange={(e) => setSelectedLearner(e.target.value)}
              className="form-input flex-1 max-w-xs"
            >
              {learners.map((learner) => (
                <option key={learner.userId} value={learner.userId}>
                  {learner.name || learner.userId}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void computeZPD()}
              disabled={loading || !selectedLearner}
              aria-busy={loading}
              className="btn btn-secondary inline-flex items-center gap-2"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
              Refresh
            </button>
          </div>
          <p role="status" aria-live="polite" className="sr-only">
            {loading
              ? 'Refreshing your recommendations…'
              : zpd && !error
                ? `${zpd.recommendations.length} ${zpd.recommendations.length === 1 ? 'recommendation' : 'recommendations'} ready to learn`
                : ''}
          </p>
        </motion.div>

        {/* Find a concept: jump straight to a lesson by name instead of scrolling the lists. */}
        {selectedLearner && (
          <div className="mb-6">
            <ConceptSearch key={`search-${selectedLearner}`} concepts={searchConcepts} />
          </div>
        )}

        <AnimatePresence mode="wait">
          {loading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="glass-card text-center py-16"
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                className="w-10 h-10 border-3 border-primary border-t-transparent rounded-full mx-auto mb-4"
              />
              <p className="text-muted-foreground" role="status">Finding what you’re ready to learn…</p>
            </motion.div>
          )}

          {error && (
            <motion.div
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="glass-card bg-destructive/10 border-destructive/20"
            >
              <p className="text-destructive p-5">{error}</p>
            </motion.div>
          )}

          {zpd && !loading && (
            <motion.div
              key="content"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {/* Psychometric Summary */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="glass-card p-5 mb-6 bg-gradient-to-r from-primary/5 to-purple-500/5"
              >
                <h2 className="font-semibold mb-4 flex items-center gap-2 text-foreground">
                  <Brain className="w-5 h-5 text-purple-500" aria-hidden="true" />
                  Your Learning Profile
                </h2>
                <div className="grid md:grid-cols-3 gap-4 text-sm">
                  <div className="p-3 rounded-xl bg-background/50">
                    <span className="text-muted-foreground">Pace:</span>{' '}
                    <span className="font-medium text-foreground capitalize">
                      {zpd.psychometricAdjustments.paceRecommendation}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-background/50">
                    <span className="text-muted-foreground">Style:</span>{' '}
                    <span className="font-medium text-foreground capitalize">
                      {zpd.psychometricAdjustments.presentationStyle.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-background/50">
                    <span className="text-muted-foreground">Challenge level:</span>{' '}
                    <span className="font-medium text-foreground">
                      {zpd.psychometricAdjustments.difficultyModifier > 0 ? '+' : ''}
                      {(zpd.psychometricAdjustments.difficultyModifier * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
                {zpd.psychometricAdjustments.attentionConsiderations.length > 0 && (
                  <div className="mt-4 text-sm">
                    <span className="text-muted-foreground">Keep in mind:</span>
                    <ul className="mt-2 space-y-1.5">
                      {zpd.psychometricAdjustments.attentionConsiderations.map((c, i) => (
                        <li key={i} className="flex items-start gap-2 text-foreground">
                          <span className="w-1.5 h-1.5 rounded-full bg-purple-500 mt-1.5" />
                          {c}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </motion.div>

              {/* Tabs */}
              <motion.div
                role="tablist"
                aria-label="Recommendation views"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="flex flex-wrap gap-2 mb-6"
              >
                {([
                  { id: 'recommendations', icon: Target, label: `Recommendations (${zpd.recommendations.length})` },
                  { id: 'zones', icon: TrendingUp, label: 'Ready / not yet' },
                  { id: 'path', icon: RouteIcon, label: 'Learning Path' },
                ] as const).map((tab, index) => {
                  const selected = activeTab === tab.id;
                  return (
                    <motion.button
                      key={tab.id}
                      type="button"
                      ref={(node) => {
                        tabRefs.current[index] = node;
                      }}
                      role="tab"
                      id={`rec-tab-${tab.id}`}
                      aria-selected={selected}
                      aria-controls={selected ? `rec-panel-${tab.id}` : undefined}
                      tabIndex={selected ? 0 : -1}
                      variants={tabVariants}
                      animate={selected ? 'active' : 'inactive'}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setActiveTab(tab.id)}
                      onKeyDown={(event) => handleTabKeyDown(event, index)}
                      className={cn(
                        'px-4 py-2.5 rounded-xl font-medium transition-all duration-200 flex items-center gap-2',
                        selected
                          ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/25'
                          : 'bg-secondary hover:bg-secondary/80 text-secondary-foreground',
                        'focus-visible:outline-2 focus-visible:outline-primary',
                      )}
                    >
                      <tab.icon className="w-4 h-4" aria-hidden="true" />
                      {tab.label}
                    </motion.button>
                  );
                })}
              </motion.div>

              {/* Recommendations Tab */}
              <AnimatePresence mode="wait">
                {activeTab === 'recommendations' && (
                  <motion.div
                    key="recommendations"
                    role="tabpanel"
                    id="rec-panel-recommendations"
                    aria-labelledby="rec-tab-recommendations"
                    tabIndex={0}
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                    exit={{ opacity: 0 }}
                    className="space-y-4"
                  >
                    {zpd.recommendations.length === 0 ? (
                      <motion.div variants={itemVariants} className="glass-card text-center py-16">
                        <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto mb-4" aria-hidden="true" />
                        <p className="text-lg font-medium text-foreground">All caught up!</p>
                        <p className="text-muted-foreground">No new concepts ready to learn right now.</p>
                      </motion.div>
                    ) : (
                      <motion.ol
                        aria-label="Recommended concepts"
                        variants={containerVariants}
                        className="space-y-4"
                      >
                        {zpd.recommendations.map((rec, idx) => (
                          <motion.li
                            key={rec.concept.conceptId}
                            variants={itemVariants}
                            whileHover={{ y: -2 }}
                            className="glass-card p-5 hover:shadow-xl transition-all duration-300"
                          >
                            <div className="flex items-start gap-4">
                              <div className="text-3xl font-bold bg-gradient-to-br from-primary/20 to-purple-500/20 text-primary w-12 h-12 rounded-xl flex items-center justify-center">
                                {idx + 1}
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2 flex-wrap">
                                  <h3 className="text-xl font-semibold text-foreground">{rec.concept.name}</h3>
                                  <span className={cn('px-2.5 py-0.5 rounded-lg text-xs font-medium', getDifficultyColor(rec.concept.difficulty.absolute))}>
                                    Level {rec.concept.difficulty.absolute}
                                  </span>
                                  <span className="px-2.5 py-0.5 rounded-lg text-xs bg-muted text-muted-foreground">
                                    {rec.concept.domain}
                                  </span>
                                </div>

                                <p className="text-muted-foreground mb-4">{rec.concept.description}</p>

                                {/* Metrics */}
                                <div className="flex flex-wrap gap-4 mb-4 text-sm">
                                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary/50">
                                    <Zap className={cn('w-4 h-4', getReadinessColor(rec.readinessScore))} aria-hidden="true" />
                                    <span className="text-foreground">Readiness: {Math.round(rec.readinessScore * 100)}%</span>
                                  </div>
                                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary/50">
                                    <Clock className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
                                    <span className="text-foreground">Est. time: {formatDuration(rec.estimatedMasteryTime)}</span>
                                  </div>
                                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary/50">
                                    <Brain className="w-4 h-4 text-purple-500" aria-hidden="true" />
                                    <span className="text-foreground">Profile match: {Math.round(rec.psychometricMatch * 100)}%</span>
                                  </div>
                                </div>

                                {/* Reasons */}
                                {rec.reasons.length > 0 && (
                                  <div className="mb-4">
                                    <span className="text-xs text-muted-foreground uppercase tracking-wide font-medium">
                                      Why this concept?
                                    </span>
                                    <ul className="mt-2 space-y-1.5">
                                      {rec.reasons.map((reason, i) => (
                                        <li key={i} className="text-sm flex items-start gap-2 text-foreground">
                                          <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" aria-hidden="true" />
                                          {reason}
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                )}

                                {/* Prerequisites */}
                                {rec.prerequisiteChain.length > 0 && (
                                  <div className="mb-4">
                                    <span className="text-xs text-muted-foreground uppercase tracking-wide font-medium">
                                      Builds on
                                    </span>
                                    <div className="mt-2 flex flex-wrap gap-1.5 items-center">
                                      {rec.prerequisiteChain.map((prereq, i) => (
                                        <span key={i} className="flex items-center gap-1.5">
                                          {i > 0 && <span className="text-muted-foreground">→</span>}
                                          <span className="px-2.5 py-1 bg-secondary rounded-lg text-sm text-foreground">
                                            {prereq}
                                          </span>
                                        </span>
                                      ))}
                                      <span className="text-muted-foreground">→</span>
                                      <span className="px-2.5 py-1 bg-primary/10 text-primary rounded-lg text-sm font-medium">
                                        {rec.concept.name}
                                      </span>
                                    </div>
                                  </div>
                                )}

                                {/* Scaffolding Strategies */}
                                <div>
                                  <span className="text-xs text-muted-foreground uppercase tracking-wide font-medium">
                                    Ways to learn it
                                  </span>
                                  <div className="mt-2 flex flex-wrap gap-2">
                                    {rec.scaffoldingStrategies.map((strategy, i) => (
                                      <motion.span
                                        key={i}
                                        whileHover={{ scale: 1.05 }}
                                        className="px-3 py-1.5 bg-purple-500/10 rounded-full text-sm flex items-center gap-1.5 text-foreground cursor-default"
                                        title={strategy.reason}
                                      >
                                        <span aria-hidden="true">{SCAFFOLDING_ICONS[strategy.type] || '📚'}</span>
                                        <span className="capitalize">{strategy.type.replace('_', ' ')}</span>
                                        {strategy.source && (
                                          <span className="text-xs text-muted-foreground border-l border-purple-500/30 pl-1.5">
                                            {SCAFFOLDING_SOURCE_LABELS[strategy.source]}
                                          </span>
                                        )}
                                      </motion.span>
                                    ))}
                                  </div>
                                </div>

                                <Link
                                  to="/learn/$conceptId"
                                  params={{ conceptId: rec.concept.conceptId }}
                                  className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded"
                                >
                                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                                  Open the lesson
                                  <span className="sr-only">: {rec.concept.name}</span>
                                </Link>
                              </div>
                            </div>
                          </motion.li>
                        ))}
                      </motion.ol>
                    )}
                  </motion.div>
                )}

                {/* Zones Tab */}
                {activeTab === 'zones' && (
                  <motion.div
                    key="zones"
                    role="tabpanel"
                    id="rec-panel-zones"
                    aria-labelledby="rec-tab-zones"
                    tabIndex={0}
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                    exit={{ opacity: 0 }}
                    className="grid md:grid-cols-3 gap-6"
                  >
                    {/* Too Easy */}
                    <motion.div variants={itemVariants} className="glass-card p-5 bg-emerald-500/5 border-emerald-500/20">
                      <h3
                        id="rec-zone-mastered"
                        className="font-semibold mb-4 flex items-center gap-2 text-emerald-600 dark:text-emerald-400"
                      >
                        <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                        Mastered ({zpd.tooEasy.length})
                      </h3>
                      <ul
                        aria-labelledby="rec-zone-mastered"
                        className="space-y-2 max-h-96 overflow-y-auto scrollbar-hide"
                      >
                        {zpd.tooEasy.map((zc) => (
                          <motion.li
                            key={zc.concept.conceptId}
                            whileHover={{ scale: 1.02 }}
                            className="p-3 bg-background/80 rounded-xl shadow-sm"
                          >
                            <div className="font-medium text-sm text-foreground">{zc.concept.name}</div>
                            <div className="text-xs text-muted-foreground mt-1">{zc.reason}</div>
                          </motion.li>
                        ))}
                      </ul>
                      {zpd.tooEasy.length === 0 && (
                        <p className="text-sm text-emerald-600 dark:text-emerald-400">No mastered concepts yet</p>
                      )}
                    </motion.div>

                    {/* ZPD */}
                    <motion.div variants={itemVariants} className="glass-card p-5 bg-purple-500/5 border-purple-500/20">
                      <h3
                        id="rec-zone-ready"
                        className="font-semibold mb-4 flex items-center gap-2 text-purple-600 dark:text-purple-400"
                      >
                        <Target className="w-5 h-5" aria-hidden="true" />
                        Ready to Learn ({zpd.zpd.length})
                      </h3>
                      <ul
                        aria-labelledby="rec-zone-ready"
                        className="space-y-2 max-h-96 overflow-y-auto scrollbar-hide"
                      >
                        {zpd.zpd.map((zc) => (
                          <motion.li
                            key={zc.concept.conceptId}
                            whileHover={{ scale: 1.02 }}
                            className="p-3 bg-background/80 rounded-xl shadow-sm"
                          >
                            <div className="font-medium text-sm text-foreground">{zc.concept.name}</div>
                            <div className="text-xs text-muted-foreground mt-1">{zc.reason}</div>
                            <div className="text-xs text-purple-600 dark:text-purple-400 mt-1 font-medium">
                              Readiness: {Math.round(zc.readiness * 100)}%
                            </div>
                            <Link
                              to="/learn/$conceptId"
                              params={{ conceptId: zc.concept.conceptId }}
                              className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded"
                            >
                              <BookOpen className="h-3 w-3" aria-hidden="true" />
                              Open the lesson
                              <span className="sr-only">: {zc.concept.name}</span>
                            </Link>
                          </motion.li>
                        ))}
                      </ul>
                      {zpd.zpd.length === 0 && (
                        <p className="text-sm text-purple-600 dark:text-purple-400">Nothing ready right now</p>
                      )}
                    </motion.div>

                    {/* Too Hard */}
                    <motion.div variants={itemVariants} className="glass-card p-5 bg-red-500/5 border-red-500/20">
                      <h3
                        id="rec-zone-notyet"
                        className="font-semibold mb-4 flex items-center gap-2 text-red-600 dark:text-red-400"
                      >
                        <AlertTriangle className="w-5 h-5" aria-hidden="true" />
                        Not yet ({zpd.tooHard.length})
                      </h3>
                      <ul
                        aria-labelledby="rec-zone-notyet"
                        className="space-y-2 max-h-96 overflow-y-auto scrollbar-hide"
                      >
                        {zpd.tooHard.map((zc) => (
                          <motion.li
                            key={zc.concept.conceptId}
                            whileHover={{ scale: 1.02 }}
                            className="p-3 bg-background/80 rounded-xl shadow-sm"
                          >
                            <div className="font-medium text-sm text-foreground">{zc.concept.name}</div>
                            {zc.missingPrerequisites.length > 0 ? (
                              <div className="text-xs text-red-600 dark:text-red-400 mt-1">
                                {learnFirstLabel(zc.missingPrerequisites, conceptNames)}
                              </div>
                            ) : (
                              <div className="text-xs text-muted-foreground mt-1">{zc.reason}</div>
                            )}
                          </motion.li>
                        ))}
                      </ul>
                      {zpd.tooHard.length === 0 && (
                        <p className="text-sm text-red-600 dark:text-red-400">All concepts are accessible!</p>
                      )}
                    </motion.div>
                  </motion.div>
                )}

                {/* Learning Path Tab */}
                {activeTab === 'path' && (
                  <motion.div
                    key="path"
                    role="tabpanel"
                    id="rec-panel-path"
                    aria-labelledby="rec-tab-path"
                    tabIndex={0}
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                    exit={{ opacity: 0 }}
                  >
                    <motion.div variants={itemVariants} className="glass-card p-5">
                      <h3 className="font-semibold mb-6 flex items-center gap-2 text-foreground">
                        <RouteIcon className="w-5 h-5 text-purple-500" aria-hidden="true" />
                        Suggested Learning Path
                      </h3>
                      {zpd.suggestedPath.length === 0 ? (
                        <p className="text-muted-foreground">No learning path available</p>
                      ) : (
                        <ol aria-label="Suggested learning path" className="space-y-4">
                          {zpd.suggestedPath.map((conceptId, idx) => {
                            const rec = zpd.recommendations.find((r) => r.concept.conceptId === conceptId);
                            const zc =
                              zpd.zpd.find((z) => z.concept.conceptId === conceptId) ||
                              zpd.tooHard.find((z) => z.concept.conceptId === conceptId);
                            const name =
                              zc?.concept.name || conceptNames.get(conceptId) || conceptLabel(conceptId);

                            return (
                              <motion.li
                                key={conceptId}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: idx * 0.1 }}
                                className="flex items-center gap-4"
                              >
                                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 text-white flex items-center justify-center font-bold shadow-lg shadow-purple-500/25">
                                  {idx + 1}
                                </div>
                                <div className="flex-1 p-4 bg-secondary/50 rounded-xl">
                                  <div className="font-medium text-foreground">
                                    {name}
                                  </div>
                                  {rec && (
                                    <div className="text-sm text-muted-foreground mt-1">
                                      Est. {formatDuration(rec.estimatedMasteryTime)} •
                                      Readiness {Math.round(rec.readinessScore * 100)}%
                                    </div>
                                  )}
                                  <Link
                                    to="/learn/$conceptId"
                                    params={{ conceptId }}
                                    className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded"
                                  >
                                    <BookOpen className="h-3 w-3" aria-hidden="true" />
                                    Open the lesson
                                    <span className="sr-only">: {name}</span>
                                  </Link>
                                </div>
                                {idx < zpd.suggestedPath.length - 1 && (
                                  <div className="w-8 text-center text-muted-foreground text-xl" aria-hidden="true">↓</div>
                                )}
                              </motion.li>
                            );
                          })}
                        </ol>
                      )}
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
