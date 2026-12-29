import { Link, createFileRoute } from '@tanstack/react-router';
import { pageHead } from '@/lib/page-titles';
import { useState, useEffect, useCallback, useId, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Brain,
  Wand2,
  Edit3,
  RefreshCw,
  ClipboardCheck,
  ChevronRight,
  Save,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Settings2,
  Eye,
  Shield,
  Heart,
  Compass,
  Lightbulb,
  Users,
  Palette,
  Shuffle,
  Lock,
  Info,
  Play,
  CheckCircle,
  Circle,
  Zap,
  FileText,
  LayoutGrid,
  List,
  Send,
} from 'lucide-react';
import { Sidebar } from '@/components/Sidebar';
import { DeleteAccount } from '@/components/DeleteAccount';
import { ApiAccess } from '@/components/ApiAccess';
import { trapTabKey } from '@/lib/focus-trap';
import { cn } from '@/lib/utils';
import {
  ALL_ASSESSMENTS,
  ASSESSMENT_CATEGORIES,
  Assessment,
} from '@/lib/assessments';
import { useDB, useLearners } from '@/lib/DBContext';
import { useActiveLearner } from '@/lib/active-learner';
import { LearningOverview } from '@/components/LearningOverview';
import {
  answerButtonName,
  completedQuizTopics,
  manualTopicsAtRisk,
  quizLengthLine,
  savedQuizzesLine,
  scoreSourceLabel,
  topicListLine,
} from '@/lib/quiz';
import {
  profileModeOptions,
  PROFILE_MODE_COPY,
  filledInLine,
  profileCategoryCopy,
  profileModeLabel,
  splitProfileCategories,
  hasMoreTopicsConsent,
  offeredDomainIds,
  withMoreTopicsConsent,
  type ProfileMode,
} from '@/lib/profile';
import { WorkspaceLoading } from '@/components/WorkspaceLoading';

export const Route = createFileRoute('/profile')({
  head: () => pageHead('/profile'),
  component: ProfilePage,
});

// =============================================================================
// DOMAIN DEFINITIONS - Aligned with domain-reference.md (Source of Truth)
// =============================================================================

interface DomainDefinition {
  id: string;
  name: string;
  description: string;
  assessmentInstrument: string;
  scoreType: 'continuous' | 'categorical';
  categories?: string[];
}

interface CategoryDefinition {
  id: string;
  name: string;
  icon: React.ElementType;
  color: string;
  domains: DomainDefinition[];
}

// From domain-reference.md - the canonical 39 domains in 8 categories
const PSYCHOMETRIC_CATEGORIES: CategoryDefinition[] = [
  {
    id: 'core_personality',
    name: 'A. Core Personality (Big Five)',
    icon: User,
    color: 'from-blue-500 to-cyan-500',
    domains: [
      { id: 'big_five_openness', name: 'Openness to Experience', description: 'Intellectual curiosity, creativity, preference for novelty', assessmentInstrument: 'NEO-PI-R', scoreType: 'continuous' },
      { id: 'big_five_conscientiousness', name: 'Conscientiousness', description: 'Self-discipline, organization, goal-directed behavior', assessmentInstrument: 'NEO-PI-R', scoreType: 'continuous' },
      { id: 'big_five_extraversion', name: 'Extraversion', description: 'Sociability, assertiveness, positive emotionality', assessmentInstrument: 'NEO-PI-R', scoreType: 'continuous' },
      { id: 'big_five_agreeableness', name: 'Agreeableness', description: 'Cooperativeness, trust, concern for social harmony', assessmentInstrument: 'NEO-PI-R', scoreType: 'continuous' },
      { id: 'big_five_neuroticism', name: 'Neuroticism', description: 'Emotional instability, tendency to negative emotions', assessmentInstrument: 'NEO-PI-R', scoreType: 'continuous' },
    ],
  },
  {
    id: 'dark_personality',
    name: 'B. Dark Personality',
    icon: Shield,
    color: 'from-slate-600 to-slate-800',
    domains: [
      { id: 'dark_triad_narcissism', name: 'Narcissism', description: 'Grandiosity, entitlement, need for admiration', assessmentInstrument: 'NPI', scoreType: 'continuous' },
      { id: 'dark_triad_machiavellianism', name: 'Machiavellianism', description: 'Strategic manipulation, cynical worldview', assessmentInstrument: 'MACH-IV', scoreType: 'continuous' },
      { id: 'dark_triad_psychopathy', name: 'Psychopathy', description: 'Callousness, impulsivity, lack of remorse', assessmentInstrument: 'Levenson Scale', scoreType: 'continuous' },
    ],
  },
  {
    id: 'emotional_social',
    name: 'C. Emotional/Social Intelligence',
    icon: Heart,
    color: 'from-pink-500 to-rose-500',
    domains: [
      { id: 'emotional_empathy', name: 'Empathy', description: 'Ability to share and understand others\' emotional states', assessmentInstrument: 'Empathy Quotient (EQ)', scoreType: 'continuous' },
      { id: 'emotional_intelligence', name: 'Emotional Intelligence', description: 'Perceive, understand, manage, and use emotions', assessmentInstrument: 'MSCEIT', scoreType: 'continuous' },
      { id: 'attachment_style', name: 'Attachment Style', description: 'Patterns of relating based on early bonding', assessmentInstrument: 'ECR-R', scoreType: 'categorical', categories: ['secure', 'anxious', 'avoidant', 'fearful'] },
      { id: 'love_languages', name: 'Love Languages', description: 'Preferred ways of expressing/receiving love', assessmentInstrument: '5 Love Languages', scoreType: 'categorical', categories: ['words_of_affirmation', 'quality_time', 'acts_of_service', 'physical_touch', 'receiving_gifts'] },
      { id: 'communication_style', name: 'Communication Style', description: 'Patterns of verbal and written expression', assessmentInstrument: 'DISC Assessment', scoreType: 'categorical', categories: ['dominant', 'influential', 'steady', 'conscientious'] },
    ],
  },
  {
    id: 'decision_motivation',
    name: 'D. Decision Making & Motivation',
    icon: Compass,
    color: 'from-amber-500 to-orange-500',
    domains: [
      { id: 'risk_tolerance', name: 'Risk Tolerance', description: 'Willingness to accept uncertainty for potential gains', assessmentInstrument: 'DOSPERT', scoreType: 'continuous' },
      { id: 'decision_style', name: 'Decision Style', description: 'How you approach choices and decisions', assessmentInstrument: 'GDMS', scoreType: 'categorical', categories: ['rational', 'intuitive', 'dependent', 'avoidant', 'spontaneous'] },
      { id: 'time_orientation', name: 'Time Orientation', description: 'Mental framing of time and its influence', assessmentInstrument: 'ZTPI', scoreType: 'categorical', categories: ['past_negative', 'past_positive', 'present_hedonistic', 'present_fatalistic', 'future'] },
      { id: 'achievement_motivation', name: 'Achievement Motivation', description: 'Drive to accomplish challenging goals', assessmentInstrument: 'nAch Scale', scoreType: 'continuous' },
      { id: 'self_efficacy', name: 'Self-Efficacy', description: 'Belief in ability to succeed in specific situations', assessmentInstrument: 'GSE', scoreType: 'continuous' },
      { id: 'locus_of_control', name: 'Locus of Control', description: 'Beliefs about what controls outcomes in life', assessmentInstrument: 'Rotter I-E Scale', scoreType: 'continuous' },
      { id: 'growth_mindset', name: 'Growth Mindset', description: 'Belief that abilities can be developed', assessmentInstrument: 'Dweck Scale', scoreType: 'continuous' },
    ],
  },
  {
    id: 'values_wellbeing',
    name: 'E. Values & Wellbeing',
    icon: Sparkles,
    color: 'from-emerald-500 to-teal-500',
    domains: [
      { id: 'personal_values', name: 'Personal Values', description: 'Core values that guide behavior', assessmentInstrument: 'Schwartz PVQ', scoreType: 'categorical', categories: ['self_direction', 'stimulation', 'hedonism', 'achievement', 'power', 'security', 'conformity', 'tradition', 'benevolence', 'universalism'] },
      { id: 'interests', name: 'Interests (RIASEC)', description: 'Vocational interests and preferred activities', assessmentInstrument: 'Holland RIASEC', scoreType: 'categorical', categories: ['realistic', 'investigative', 'artistic', 'social', 'enterprising', 'conventional'] },
      { id: 'life_satisfaction', name: 'Life Satisfaction', description: 'Overall evaluation of one\'s life', assessmentInstrument: 'SWLS', scoreType: 'continuous' },
      { id: 'stress_coping', name: 'Stress Coping', description: 'Strategies used to manage stress', assessmentInstrument: 'Brief COPE', scoreType: 'categorical', categories: ['problem_focused', 'emotion_focused', 'avoidant', 'support_seeking'] },
      { id: 'social_support', name: 'Social Support', description: 'Perceived availability of support', assessmentInstrument: 'MSPSS', scoreType: 'continuous' },
      { id: 'authenticity', name: 'Authenticity', description: 'Alignment between inner experience and expression', assessmentInstrument: 'Authenticity Scale', scoreType: 'continuous' },
    ],
  },
  {
    id: 'cognitive_learning',
    name: 'F. Cognitive/Learning',
    icon: Lightbulb,
    color: 'from-purple-500 to-violet-500',
    domains: [
      { id: 'cognitive_abilities', name: 'Cognitive Abilities', description: 'Verbal intelligence, reasoning, cognitive complexity', assessmentInstrument: 'LIWC + Verbal IQ', scoreType: 'continuous' },
      { id: 'creativity', name: 'Creativity', description: 'Novel idea generation, divergent thinking', assessmentInstrument: 'CAQ', scoreType: 'continuous' },
      { id: 'learning_styles', name: 'Learning Styles', description: 'Preferred modes of acquiring information', assessmentInstrument: 'VARK', scoreType: 'categorical', categories: ['visual', 'auditory', 'reading_writing', 'kinesthetic'] },
      { id: 'information_processing', name: 'Information Processing', description: 'How information is encoded and retrieved', assessmentInstrument: 'Craik & Lockhart', scoreType: 'continuous' },
      { id: 'metacognition', name: 'Metacognition', description: 'Awareness and control of thinking processes', assessmentInstrument: 'MAI', scoreType: 'continuous' },
      { id: 'executive_functions', name: 'Executive Functions', description: 'Planning, inhibition, cognitive flexibility', assessmentInstrument: 'BRIEF', scoreType: 'continuous' },
    ],
  },
  {
    id: 'social_cultural',
    name: 'G. Social/Cultural/Values',
    icon: Users,
    color: 'from-indigo-500 to-blue-500',
    domains: [
      { id: 'social_cognition', name: 'Social Cognition', description: 'Understanding and predicting others\' mental states', assessmentInstrument: 'RMET', scoreType: 'continuous' },
      { id: 'political_ideology', name: 'Political Ideology', description: 'Political orientation and moral foundations', assessmentInstrument: 'MFQ', scoreType: 'continuous' },
      { id: 'cultural_values', name: 'Cultural Values', description: 'Cultural dimensions influencing behavior', assessmentInstrument: 'Hofstede', scoreType: 'continuous' },
      { id: 'moral_reasoning', name: 'Moral Reasoning', description: 'How you think about ethical issues', assessmentInstrument: 'DIT-2', scoreType: 'continuous' },
      { id: 'work_career_style', name: 'Work & Career Style', description: 'Orientation toward work and career', assessmentInstrument: 'Career Anchors', scoreType: 'categorical', categories: ['technical', 'managerial', 'autonomy', 'security', 'entrepreneurial', 'service', 'challenge', 'lifestyle'] },
    ],
  },
  {
    id: 'sensory_aesthetic',
    name: 'H. Sensory/Aesthetic',
    icon: Palette,
    color: 'from-fuchsia-500 to-pink-500',
    domains: [
      { id: 'sensory_processing', name: 'Sensory Processing', description: 'How sensory information is processed', assessmentInstrument: 'HSP Scale', scoreType: 'continuous' },
      { id: 'aesthetic_preferences', name: 'Aesthetic Preferences', description: 'Preferences for beauty, art, design', assessmentInstrument: 'AESTHEMOS', scoreType: 'continuous' },
    ],
  },
];


// =============================================================================
// TYPES
// =============================================================================

interface PsychometricScore {
  score: number;
  confidence: number;
  lastUpdated: string;
  source?: string;
  interpretation?: string; // Full interpretation text with subscales
  answers?: Record<string, number>; // Store answers for subscale calculations
  subscales?: Record<string, number>; // Individual subscale values (0-100)
}

// Subscale definitions for domains that have them
const DOMAIN_SUBSCALES: Record<string, { id: string; label: string; description?: string }[]> = {
  learning_styles: [
    { id: 'V', label: 'Visual', description: 'Learn through seeing' },
    { id: 'A', label: 'Auditory', description: 'Learn through hearing' },
    { id: 'R', label: 'Read/Write', description: 'Learn through reading and writing' },
    { id: 'K', label: 'Kinesthetic', description: 'Learn through doing' },
  ],
  emotional_intelligence: [
    { id: 'SEA', label: 'Self-Emotion Awareness', description: 'Understanding your own emotions' },
    { id: 'OEA', label: 'Others-Emotion Awareness', description: 'Reading others\' emotions' },
    { id: 'UOE', label: 'Use of Emotion', description: 'Using emotions for motivation' },
    { id: 'ROE', label: 'Regulation of Emotion', description: 'Managing emotional states' },
  ],
  attachment_style: [
    { id: 'anxiety', label: 'Attachment Anxiety', description: 'Fear of abandonment/rejection' },
    { id: 'avoidance', label: 'Attachment Avoidance', description: 'Discomfort with closeness' },
  ],
  love_languages: [
    { id: 'words', label: 'Words of Affirmation' },
    { id: 'quality', label: 'Quality Time' },
    { id: 'acts', label: 'Acts of Service' },
    { id: 'touch', label: 'Physical Touch' },
    { id: 'gifts', label: 'Receiving Gifts' },
  ],
  communication_style: [
    { id: 'D', label: 'Dominant', description: 'Direct and decisive' },
    { id: 'I', label: 'Influential', description: 'Enthusiastic and collaborative' },
    { id: 'S', label: 'Steady', description: 'Patient and consistent' },
    { id: 'C', label: 'Conscientious', description: 'Analytical and accurate' },
  ],
  risk_tolerance: [
    { id: 'ethical', label: 'Ethical Risk' },
    { id: 'financial', label: 'Financial Risk' },
    { id: 'health', label: 'Health/Safety Risk' },
    { id: 'recreational', label: 'Recreational Risk' },
    { id: 'social', label: 'Social Risk' },
  ],
  interests: [
    { id: 'R', label: 'Realistic', description: 'Hands-on, practical' },
    { id: 'I', label: 'Investigative', description: 'Analytical, intellectual' },
    { id: 'A', label: 'Artistic', description: 'Creative, expressive' },
    { id: 'S', label: 'Social', description: 'Helping, teaching' },
    { id: 'E', label: 'Enterprising', description: 'Leading, persuading' },
    { id: 'C', label: 'Conventional', description: 'Organizing, detail-oriented' },
  ],
  social_support: [
    { id: 'SO', label: 'Significant Other' },
    { id: 'family', label: 'Family Support' },
    { id: 'friends', label: 'Friend Support' },
  ],
  stress_coping: [
    { id: 'active', label: 'Active Coping' },
    { id: 'planning', label: 'Planning' },
    { id: 'reframing', label: 'Positive Reframing' },
    { id: 'acceptance', label: 'Acceptance' },
    { id: 'emotional_support', label: 'Emotional Support' },
  ],
};

interface LearnerProfile {
  userId: string;
  name?: string;
  email?: string;
  psychometricScores: Record<string, PsychometricScore>;
  profileMode?: 'auto' | 'manual' | 'adaptive' | 'assessment';
  tags?: string[];
  learningStyle?: {
    primary: string;
    secondary?: string;
    socialPreference: string;
    pacePreference: string;
    feedbackPreference: string;
  };
}

// Assessment type selection (quick vs full)
type AssessmentType = 'quick' | 'full';

// Assessment view mode (cards = individual click, all = batch all questions)
type AssessmentViewMode = 'cards' | 'all';

// =============================================================================
// COMPONENT
// =============================================================================

// Learning-style categories: the ones the study plan uses first, the rest
// folded under "More about you". Same order for the questionnaires.
const profileCategories = splitProfileCategories(PSYCHOMETRIC_CATEGORIES);
const assessmentCategorySplit = splitProfileCategories(ASSESSMENT_CATEGORIES);
/** Topics not used by the study plan (decision D4: only shown after consent). */
const MORE_DOMAIN_IDS = new Set(offeredDomainIds(PSYCHOMETRIC_CATEGORIES, true).filter((id) => !offeredDomainIds(PSYCHOMETRIC_CATEGORIES, false).includes(id)));

function ProfilePage() {
  // Database hooks
  const { db, isLoading: dbLoading, error: dbError } = useDB();
  const { learners: learnersData, loading: learnersLoading, getLearner, updateLearner, refresh: refreshLearners } = useLearners();

  // Basic state — the learner is shared with the dashboard and other learner pages.
  const [activeLearner, setSelectedLearnerId] = useActiveLearner(
    learnersData.map((l) => l.userId),
    learnersLoading,
  );
  const selectedLearnerId = activeLearner ?? '';
  const selectedLearnerRef = useRef(selectedLearnerId);
  useEffect(() => {
    selectedLearnerRef.current = selectedLearnerId;
  }, [selectedLearnerId]);
  const learnerSelectId = useId();
  const activeLearnerProfile = learnersData.find((l) => l.userId === activeLearner);
  const [profile, setProfile] = useState<LearnerProfile | null>(null);
  // Decision D4: only the topics the plan uses, unless the learner agreed to see the rest.
  const moreTopicsConsent = hasMoreTopicsConsent(profile);
  const offeredDomains = useMemo(() => offeredDomainIds(PSYCHOMETRIC_CATEGORIES, moreTopicsConsent), [moreTopicsConsent]);
  const quizTopicCount = Math.max(1, offeredDomains.filter((id) => ALL_ASSESSMENTS[id]).length);
  const orderedAssessmentCategories = moreTopicsConsent
    ? [...assessmentCategorySplit.main, ...assessmentCategorySplit.more]
    : assessmentCategorySplit.main;
  const [profileLoading, setProfileLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Derived learners list - cast to any to allow partial profile data
  const learners = learnersData as LearnerProfile[];

  // Only the first learner-list load blanks the page; a refresh (after saving
  // subjects or scores) keeps the profile on screen instead of flashing.
  const loading = dbLoading || (learnersLoading && learners.length === 0) || profileLoading;

  // Mode selection
  const [activeMode, setActiveMode] = useState<ProfileMode>('view');
  const [modeConfirmed, setModeConfirmed] = useState(false);

  // For editing scores
  const [editedScores, setEditedScores] = useState<Record<string, PsychometricScore>>({});

  // Expanded categories
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['cognitive_learning']));

  // Assessment state
  const [activeAssessment, setActiveAssessment] = useState<Assessment | null>(null);
  const [assessmentAnswers, setAssessmentAnswers] = useState<Record<string, number>>({});
  const quizTitleId = useId();
  const quizDialogRef = useRef<HTMLDivElement>(null);
  // Where focus was before a quiz opened, so closing it puts the learner back.
  const quizOpenerRef = useRef<HTMLElement | null>(null);
  // Topics with a saved quiz result (derived, so it follows the selected learner).
  const completedAssessments = useMemo(() => completedQuizTopics(editedScores), [editedScores]);
  const [assessmentType, setAssessmentType] = useState<AssessmentType>('quick');
  const [assessmentViewMode, setAssessmentViewMode] = useState<AssessmentViewMode>('cards');
  // Batch answers for "all questions" view: domainId -> questionId -> answer
  const [batchAnswers, setBatchAnswers] = useState<Record<string, Record<string, number>>>({});
  // Quiz results would replace values the learner set themselves, so saving
  // asks first (Roadmap P0.2). Holds the topic ids at risk until answered;
  // empty means "no confirmation pending".
  const [overwriteAtRisk, setOverwriteAtRisk] = useState<string[]>([]);
  // The confirmation step grabs focus when it appears (keyboard users stay
  // inside the quiz dialog), and gives it back to the dialog when dismissed.
  const confirmRef = useRef<HTMLDivElement>(null);
  // The batch header's "Save answers" button: dismissing the batch
  // confirmation puts focus back on it.
  const batchSubmitRef = useRef<HTMLButtonElement>(null);

  // Load selected learner's profile
  useEffect(() => {
    if (!selectedLearnerId) return;
    // Switching learners while a load is in flight must not show the previous one.
    let cancelled = false;

    const loadProfile = async () => {
      setProfileLoading(true);
      try {
        const data = await getLearner(selectedLearnerId);
        if (cancelled) return;
        if (data) {
          setProfile(data);

          // Generate interpretations for scores that don't have them
          const scoresWithInterpretations: Record<string, PsychometricScore> = {};
          const existingScores = data.psychometricScores || {};

          for (const [domainId, scoreData] of Object.entries(existingScores)) {
            const score = scoreData as PsychometricScore;
            if (score.interpretation) {
              // Already has interpretation
              scoresWithInterpretations[domainId] = score;
            } else {
              // Generate interpretation from score
              const assessmentData = ALL_ASSESSMENTS[domainId];
              const assessment = assessmentData?.full || assessmentData?.quick;
              const interpretation = assessment?.interpretation?.(score.score, score.answers) || undefined;
              scoresWithInterpretations[domainId] = { ...score, interpretation };
            }
          }

          setEditedScores(scoresWithInterpretations);
          // Answers in progress belong to the previous learner.
          setBatchAnswers({});
          setActiveAssessment(null);
          setOverwriteAtRisk([]);
          // Set default profile mode
          setActiveMode('view');
          setModeConfirmed(false);
        }
      } catch (err) {
        if (cancelled) return;
        console.error('Failed to load profile:', err);
        setError('Failed to load profile');
      } finally {
        if (!cancelled) setProfileLoading(false);
      }
    };

    loadProfile();
    return () => {
      cancelled = true;
    };
  }, [selectedLearnerId, getLearner]);

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }
      return next;
    });
  };

  // Helper to get interpretation for any score (with or without answers)
  const getInterpretation = (domainId: string, score: number, answers?: Record<string, number>): string | undefined => {
    const assessmentData = ALL_ASSESSMENTS[domainId];
    if (!assessmentData) return undefined;
    // Use full assessment's interpretation if available, otherwise quick
    const assessment = assessmentData.full || assessmentData.quick;
    if (!assessment?.interpretation) return undefined;
    return assessment.interpretation(score, answers);
  };

  const handleScoreChange = (domainId: string, value: number) => {
    const interpretation = getInterpretation(domainId, value);
    setEditedScores((prev) => ({
      ...prev,
      [domainId]: {
        score: value,
        confidence: prev[domainId]?.confidence || 0.5,
        lastUpdated: new Date().toISOString(),
        source: activeMode === 'manual' ? 'manual_entry' : activeMode === 'adaptive' ? 'adaptive_initial' : 'auto_discovery',
        interpretation, // Always generate interpretation from score
      },
    }));
  };

  const handleConfidenceChange = (domainId: string, value: number) => {
    setEditedScores((prev) => ({
      ...prev,
      [domainId]: {
        ...prev[domainId],
        confidence: value,
        lastUpdated: new Date().toISOString(),
      },
    }));
  };

  // Surprise Me - Generate random but realistic values
  const handleSurpriseMe = useCallback(() => {
    const newScores: Record<string, PsychometricScore> = {};
    const now = new Date().toISOString();

    for (const domainId of offeredDomains) {
      // Use Box-Muller for normal distribution
      const u1 = Math.random();
      const u2 = Math.random();
      const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      const mean = 50;
      const stdDev = 20;
      let value = Math.round(mean + z * stdDev);
      value = Math.max(5, Math.min(95, value));

      // Generate interpretation for the random score
      const assessmentData = ALL_ASSESSMENTS[domainId];
      const assessment = assessmentData?.full || assessmentData?.quick;
      const interpretation = assessment?.interpretation?.(value) || undefined;

      newScores[domainId] = {
        score: value,
        confidence: 0.3 + Math.random() * 0.4,
        lastUpdated: now,
        source: 'surprise_me',
        interpretation, // Include interpretation for random scores too
      };
    }

    setEditedScores((prev) => ({ ...prev, ...newScores }));
    setSuccess('Generated random profile values! Adjust any you\'d like, then save.');
    setTimeout(() => setSuccess(null), 3000);
  }, [offeredDomains]);

  // Confirm mode selection (exclusive - only one can be active)
  const handleConfirmMode = async () => {
    if (activeMode === 'view') return;

    setModeConfirmed(true);
    setSuccess(`Chosen: ${PROFILE_MODE_COPY[activeMode].label}.`);
    setTimeout(() => setSuccess(null), 4000);
  };

  /**
   * Store the scores for the current learner and work out the learning
   * style, pace and support level from them so Recommendations ("Ways to
   * learn it") actually use them. Returns whether saving worked.
   */
  const persistScores = async (scores: Record<string, PsychometricScore>, savedMessage: string): Promise<boolean> => {
    if (!profile) return false;
    const userId = profile.userId;

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const updatedData = {
        psychometricScores: scores,
        profileMode: activeMode !== 'view' ? activeMode : profile.profileMode,
      };

      await updateLearner(userId, updatedData as any);
      const saved = db ? await db.computeAndStoreDerivedProfiles(userId) : null;
      // Switching learners while saving must not show this learner's result.
      if (userId !== selectedLearnerRef.current) return true;
      if (saved && saved.userId === userId) setProfile(saved);
      setSuccess(savedMessage);
      setTimeout(() => setSuccess(null), 5000);
      return true;
    } catch {
      if (userId === selectedLearnerRef.current) setError('Couldn’t save. Check your connection and try again.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const saveProfile = () => persistScores(editedScores, 'Saved. Your suggestions on Recommendations now use this profile.');

  /** Decision D4: agree (or stop agreeing) to see the topics the plan does not use. */
  const setMoreTopicsConsent = async (consent: boolean) => {
    if (!profile || !db) return;
    const userId = profile.userId;
    setError(null);
    try {
      const saved = await db.setLearnerProfile(userId, { tags: withMoreTopicsConsent(profile.tags, consent) });
      if (userId === selectedLearnerRef.current) setProfile(saved);
    } catch {
      if (userId === selectedLearnerRef.current) setError('Couldn’t save your choice. Try again.');
    }
  };

  /** Remove saved answers for the topics the plan does not use. */
  const removeMoreTopicAnswers = async () => {
    if (!window.confirm('Remove your saved answers for these optional topics? This cannot be undone.')) return;
    const kept = Object.fromEntries(Object.entries(editedScores).filter(([id]) => !MORE_DOMAIN_IDS.has(id)));
    if (await persistScores(kept, 'Removed your answers to the optional topics.')) setEditedScores(kept);
  };

  // Assessment functions
  const startAssessment = (domainId: string) => {
    const assessmentData = ALL_ASSESSMENTS[domainId];
    if (!assessmentData) return;

    const assessment = assessmentType === 'quick' ? assessmentData.quick : assessmentData.full;
    quizOpenerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setActiveAssessment(assessment);
    setAssessmentAnswers({});
    setOverwriteAtRisk([]);
  };

  /** Topic names as the learner sees them, for the overwrite confirmation. */
  const assessmentName = (domainId: string): string => {
    const data = ALL_ASSESSMENTS[domainId];
    const assessment = data ? (assessmentType === 'quick' ? data.quick : data.full) : undefined;
    return assessment?.shortName || domainId;
  };

  // Keyboard: move into the quiz when it opens, and back to the card that
  // opened it when it closes.
  const quizOpen = activeAssessment !== null;
  useEffect(() => {
    if (quizOpen) {
      quizDialogRef.current?.focus();
      return;
    }
    const opener = quizOpenerRef.current;
    quizOpenerRef.current = null;
    if (opener?.isConnected) opener.focus();
  }, [quizOpen]);

  // The overwrite confirmation takes focus when it appears, and hands it
  // back to the dialog when dismissed — focus never lands on <body> while
  // the quiz dialog is open.
  useEffect(() => {
    if (overwriteAtRisk.length > 0) {
      confirmRef.current?.focus();
    } else if (activeAssessment) {
      quizDialogRef.current?.focus();
    }
  }, [overwriteAtRisk, activeAssessment]);

  const submitAssessment = async (confirmed = false) => {
    if (!activeAssessment || saving) return;

    // A quiz result replaces whatever is saved for this topic — including a
    // value the learner set themselves. Ask first in that case (Roadmap
    // P0.2); quiz results replacing quiz results still save without asking.
    if (!confirmed && manualTopicsAtRisk(editedScores, [activeAssessment.domainId]).length > 0) {
      setOverwriteAtRisk([activeAssessment.domainId]);
      return;
    }
    setOverwriteAtRisk([]);

    const score = activeAssessment.calculateScore(assessmentAnswers);
    const now = new Date().toISOString();
    const isFullAssessment = activeAssessment.questions.length > 1;

    // Pass answers to interpretation for subscale calculations
    const interpretation = activeAssessment.interpretation(score, assessmentAnswers);

    const next: Record<string, PsychometricScore> = {
      ...editedScores,
      [activeAssessment.domainId]: {
        score,
        confidence: isFullAssessment ? 0.9 : 0.7, // Full assessments have higher confidence
        lastUpdated: now,
        source: isFullAssessment ? 'assessment_full' : 'assessment_quick',
        interpretation, // Store the full interpretation with subscales
        answers: { ...assessmentAnswers }, // Store answers for later re-calculation
      },
    };

    setEditedScores(next);
    setActiveAssessment(null);
    // Quiz results are saved straight away (they used to stay in the browser
    // until a "Save" button that this mode never showed, so they were lost).
    await persistScores(next, `Saved — ${activeAssessment.shortName}: ${interpretation}`);
  };

  // Batch mode functions
  const handleBatchAnswer = (domainId: string, questionId: string, value: number) => {
    setBatchAnswers((prev) => ({
      ...prev,
      [domainId]: {
        ...(prev[domainId] || {}),
        [questionId]: value,
      },
    }));
  };

  const getBatchProgress = () => {
    let answered = 0;
    let total = 0;
    for (const domainId of offeredDomains) {
      const assessmentData = ALL_ASSESSMENTS[domainId];
      if (!assessmentData) continue;
      const assessment = assessmentType === 'quick' ? assessmentData.quick : assessmentData.full;
      total += assessment.questions.length;
      const domainAnswers = batchAnswers[domainId] || {};
      answered += Object.keys(domainAnswers).length;
    }
    return { answered, total };
  };

  /** Topics in the batch view whose every question is answered (these get a result on save). */
  const fullyAnsweredBatchTopics = (): string[] =>
    offeredDomains.filter((domainId) => {
      const assessmentData = ALL_ASSESSMENTS[domainId];
      if (!assessmentData) return false;
      const assessment = assessmentType === 'quick' ? assessmentData.quick : assessmentData.full;
      const domainAnswers = batchAnswers[domainId] || {};
      return assessment.questions.every((q) => domainAnswers[q.id] !== undefined);
    });

  const submitBatchAssessments = async (confirmed = false) => {
    if (saving) return;
    const completeTopics = fullyAnsweredBatchTopics();

    // Ask first when the results would replace values the learner set
    // themselves (Roadmap P0.2). Everything else saves straight away.
    const atRisk = manualTopicsAtRisk(editedScores, completeTopics);
    if (!confirmed && atRisk.length > 0) {
      setOverwriteAtRisk(atRisk.map((topic) => topic.id));
      return;
    }
    setOverwriteAtRisk([]);

    const now = new Date().toISOString();
    const newScores: Record<string, PsychometricScore> = { ...editedScores };
    let submittedCount = 0;

    for (const domainId of completeTopics) {
      const assessmentData = ALL_ASSESSMENTS[domainId];
      if (!assessmentData) continue;

      const assessment = assessmentType === 'quick' ? assessmentData.quick : assessmentData.full;
      const domainAnswers = batchAnswers[domainId] || {};

      const score = assessment.calculateScore(domainAnswers);
      const isFullAssessment = assessment.questions.length > 1;
      // Pass answers to interpretation for subscale calculations
      const interpretation = assessment.interpretation(score, domainAnswers);

      newScores[domainId] = {
        score,
        confidence: isFullAssessment ? 0.9 : 0.7,
        lastUpdated: now,
        source: isFullAssessment ? 'assessment_full' : 'assessment_quick',
        interpretation, // Store the full interpretation with subscales
        answers: { ...domainAnswers }, // Store answers for later re-calculation
      };
      submittedCount++;
    }

    if (submittedCount === 0) {
      setError(null);
      setSuccess(savedQuizzesLine(0));
      setTimeout(() => setSuccess(null), 5000);
      return;
    }
    setEditedScores(newScores);
    const ok = await persistScores(newScores, `${savedQuizzesLine(submittedCount)} Your suggestions on Recommendations now use them.`);
    // Keep the answers on screen if saving failed, so nothing is lost.
    if (ok) setBatchAnswers({});
  };

  /** Dismiss the batch overwrite confirmation: nothing is saved, answers stay on screen. */
  const cancelBatchOverwrite = () => {
    setOverwriteAtRisk([]);
    batchSubmitRef.current?.focus();
  };

  const getScoreColor = (score: number | undefined) => {
    if (score === undefined) return 'bg-muted';
    if (score >= 70) return 'bg-emerald-500';
    if (score >= 40) return 'bg-amber-500';
    return 'bg-red-500';
  };

  const MODE_STYLE: Record<ProfileMode, { icon: React.ElementType; color: string }> = {
    view: { icon: Eye, color: 'from-slate-500 to-slate-600' },
    auto: { icon: Wand2, color: 'from-purple-500 to-indigo-500' },
    manual: { icon: Edit3, color: 'from-blue-500 to-cyan-500' },
    adaptive: { icon: RefreshCw, color: 'from-emerald-500 to-teal-500' },
    assessment: { icon: ClipboardCheck, color: 'from-amber-500 to-orange-500' },
  };
  const getModeConfig = (mode: ProfileMode) => ({ ...MODE_STYLE[mode], ...PROFILE_MODE_COPY[mode] });

  const modeOptions = profileModeOptions(profile?.profileMode);

  // Check if we have sample users
  const hasNoUsers = !loading && learners.length === 0;

  // Show DB loading state
  if (dbLoading) {
    return <WorkspaceLoading />;
  }

  // Show DB error state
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
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 shadow-lg shadow-purple-500/25">
              <User className="w-6 h-6 text-white" aria-hidden="true" />
            </div>
            <h1 className="text-3xl font-bold text-foreground">
              My Profile
            </h1>
          </div>
          <p className="text-muted-foreground sm:ml-14">
            Your subjects and progress, plus an optional profile of how you like to learn.
          </p>
        </div>

        {/* No learner yet: the dashboard's setup step creates one. */}
        {hasNoUsers && (
          <div className="mb-6 p-6 glass-card bg-amber-500/10 border-amber-500/30">
            <h2 className="font-semibold text-foreground mb-2 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-amber-500" aria-hidden="true" />
              No learner yet
            </h2>
            <p className="text-muted-foreground text-sm mb-4">
              Set up your learning plan first — it takes less than a minute.
            </p>
            <Link
              to="/"
              className="inline-flex min-h-10 items-center rounded-lg bg-amber-500 px-4 py-2 font-medium text-white hover:bg-amber-600 transition-colors focus-visible:outline-2 focus-visible:outline-primary"
            >
              Set up my learning plan
            </Link>
          </div>
        )}

        {/* Learner Selector */}
        {!hasNoUsers && (
          <div className="glass-card p-5 mb-6">
            <div className="flex items-center gap-4 flex-wrap">
              <label htmlFor={learnerSelectId} className="font-medium text-foreground">Learner</label>
              <select
                id={learnerSelectId}
                value={selectedLearnerId}
                onChange={(e) => setSelectedLearnerId(e.target.value)}
                className="form-input flex-1 max-w-xs"
              >
                {learners.map((learner) => (
                  <option key={learner.userId} value={learner.userId}>
                    {learner.name || learner.userId}
                  </option>
                ))}
              </select>
              {profile && (
                <span className="text-sm text-muted-foreground">
                  {Object.keys(profile.psychometricScores || {}).length} of 39 learning-style topics filled in
                  {profileModeLabel(profile.profileMode) && (
                    <span className="ml-2 px-2 py-0.5 rounded bg-primary/20 text-primary text-xs">
                      {profileModeLabel(profile.profileMode)}
                    </span>
                  )}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Subjects, progress and the next step (the learner-facing part). */}
        {!hasNoUsers && activeLearnerProfile && (
          <LearningOverview learner={activeLearnerProfile} onSubjectsSaved={refreshLearners} />
        )}

        {/* Optional learning-style profile */}
        {!hasNoUsers && profile && (
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-foreground">How you like to learn <span className="text-sm font-normal text-muted-foreground">(optional)</span></h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Your study plan works without this. Filling it in lets LearnGraph suggest ways of learning that suit you.
            </p>
          </div>
        )}

        {/* How the learning-style profile is filled in */}
        {!hasNoUsers && profile && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold flex items-center gap-2 text-foreground">
                <Settings2 className="w-5 h-5 text-muted-foreground" aria-hidden="true" />
                How do you want to fill it in?
              </h3>
              {modeConfirmed && activeMode !== 'view' && (
                <span className="flex items-center gap-1 text-sm text-emerald-600 dark:text-emerald-400">
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  Chosen: {getModeConfig(activeMode).label}
                </span>
              )}
            </div>
            <div className={cn('grid grid-cols-2 gap-3 sm:grid-cols-3', modeOptions.length > 3 && 'md:grid-cols-5')}>
              {modeOptions.map((mode) => {
                const config = getModeConfig(mode);
                const Icon = config.icon;
                const isActive = activeMode === mode;
                const isLocked = modeConfirmed && profile.profileMode && profile.profileMode !== mode && mode !== 'view';

                return (
                  <motion.button
                    key={mode}
                    type="button"
                    whileHover={!isLocked ? { scale: 1.02 } : {}}
                    whileTap={!isLocked ? { scale: 0.98 } : {}}
                    onClick={() => !isLocked && setActiveMode(mode)}
                    disabled={!!isLocked}
                    aria-pressed={isActive}
                    className={cn(
                      'p-4 rounded-xl border transition-all duration-200 text-left relative',
                      isActive
                        ? `bg-gradient-to-br ${config.color} text-white border-transparent shadow-lg`
                        : isLocked
                        ? 'bg-muted/50 border-border opacity-50 cursor-not-allowed'
                        : 'bg-secondary/50 hover:bg-secondary border-border',
                      'focus-visible:outline-2 focus-visible:outline-primary',
                    )}
                  >
                    {isLocked && (
                      <div className="absolute top-2 right-2">
                        <Lock className="w-3 h-3 text-muted-foreground" aria-hidden="true" />
                      </div>
                    )}
                    <Icon className={cn('w-6 h-6 mb-2', isActive ? 'text-white' : 'text-muted-foreground')} aria-hidden="true" />
                    <div className={cn('text-sm font-medium', isActive ? 'text-white' : 'text-foreground')}>
                      {config.label}
                    </div>
                  </motion.button>
                );
              })}
            </div>

            {/* Mode Description */}
            <div className="mt-4 p-4 rounded-xl bg-secondary/50 border border-border">
              <div className="flex items-start gap-3">
                {(() => {
                  const Icon = getModeConfig(activeMode).icon;
                  return <Icon className="w-5 h-5 text-primary mt-0.5" aria-hidden="true" />;
                })()}
                <div className="flex-1">
                  <h3 className="font-medium text-foreground">{getModeConfig(activeMode).title}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{getModeConfig(activeMode).description}</p>
                </div>
                {activeMode !== 'view' && !modeConfirmed && (
                  <button
                    type="button"
                    onClick={handleConfirmMode}
                    className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <Lock className="w-4 h-4" aria-hidden="true" />
                    Use this option
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Status Messages */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              role="alert"
              className="mb-4 p-4 rounded-xl bg-destructive/10 border border-destructive/20 flex items-center gap-3"
            >
              <AlertCircle className="w-5 h-5 text-destructive" aria-hidden="true" />
              <span className="text-destructive">{error}</span>
            </motion.div>
          )}
          {success && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              role="status"
              data-testid="profile-success"
              className="mb-4 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-3"
            >
              <CheckCircle2 className="w-5 h-5 text-emerald-500" aria-hidden="true" />
              <span className="text-emerald-600 dark:text-emerald-400">{success}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Active Assessment Modal */}
        <AnimatePresence>
          {activeAssessment && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
              onClick={() => setActiveAssessment(null)}
            >
              <motion.div
                ref={quizDialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={quizTitleId}
                data-testid="quiz-dialog"
                tabIndex={-1}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.stopPropagation();
                    setActiveAssessment(null);
                    return;
                  }
                  trapTabKey(e, quizDialogRef.current);
                }}
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-background rounded-2xl p-6 max-w-2xl w-full max-h-[85vh] overflow-y-auto focus:outline-none"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="mb-6">
                  <h3 id={quizTitleId} className="text-xl font-semibold mb-2">{activeAssessment.shortName}</h3>
                  <p className="text-sm text-muted-foreground">{activeAssessment.description}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {quizLengthLine(activeAssessment.questions.length)} · there are no right or wrong answers
                  </p>
                </div>

                {/* Scale Legend */}
                <div className="mb-6 p-3 rounded-xl bg-secondary/30 border border-border">
                  <div className="text-xs text-muted-foreground mb-2">How much do you agree? Pick a number:</div>
                  <div className="flex flex-wrap gap-2">
                    {activeAssessment.scale.labels.map((label, idx) => (
                      <div key={idx} className="flex items-center gap-1 text-xs">
                        <span className="w-5 h-5 rounded bg-secondary flex items-center justify-center font-medium text-foreground">
                          {activeAssessment.scale.min + idx}
                        </span>
                        <span className="text-muted-foreground">{label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-6">
                  {activeAssessment.questions.map((q, qIndex) => {
                    const scaleRange = Array.from(
                      { length: activeAssessment.scale.max - activeAssessment.scale.min + 1 },
                      (_, i) => activeAssessment.scale.min + i
                    );

                    return (
                      <div key={q.id} className="space-y-3">
                        <div className="flex gap-2">
                          <span className="text-xs text-muted-foreground w-6 pt-0.5">
                            {qIndex + 1}.
                          </span>
                          <p id={`${quizTitleId}-q${qIndex}`} className="text-sm text-foreground flex-1">
                            {q.text}
                          </p>
                        </div>
                        <div role="group" aria-labelledby={`${quizTitleId}-q${qIndex}`} className="flex flex-wrap gap-2 ml-6">
                          {scaleRange.map((val) => (
                            <button
                              key={val}
                              type="button"
                              aria-pressed={assessmentAnswers[q.id] === val}
                              aria-label={answerButtonName(activeAssessment.scale, val)}
                              title={answerButtonName(activeAssessment.scale, val)}
                              onClick={() => setAssessmentAnswers((prev) => ({ ...prev, [q.id]: val }))}
                              className={cn(
                                'w-10 h-10 rounded-lg border transition-all text-sm font-medium',
                                assessmentAnswers[q.id] === val
                                  ? 'bg-primary text-white border-primary shadow-lg shadow-primary/25'
                                  : 'bg-secondary/50 hover:bg-secondary border-border',
                                'focus-visible:outline-2 focus-visible:outline-primary'
                              )}
                            >
                              {val}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Progress */}
                <div className="mt-6 mb-4">
                  <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                    <span>Progress</span>
                    <span>{Object.keys(assessmentAnswers).length} / {activeAssessment.questions.length} answered</span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={(Object.keys(assessmentAnswers).length / activeAssessment.questions.length) * 100} aria-label="Assessment progress" aria-valuetext={`${Object.keys(assessmentAnswers).length} of ${activeAssessment.questions.length} questions answered`}>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{
                        width: `${(Object.keys(assessmentAnswers).length / activeAssessment.questions.length) * 100}%`
                      }}
                      className="h-full bg-primary"
                    />
                  </div>
                </div>

                {/* Overwrite confirmation (Roadmap P0.2): the learner set this topic's value themselves. */}
                {overwriteAtRisk.length > 0 && (
                  <div
                    ref={confirmRef}
                    tabIndex={-1}
                    data-testid="quiz-overwrite-confirm"
                    className="mt-6 mb-4 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 focus:outline-none"
                  >
                    <p className="text-sm font-medium text-foreground">
                      This will replace the value you set yourself for {activeAssessment.shortName}. Continue?
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Going back keeps your value and your answers on screen.
                    </p>
                  </div>
                )}

                <div className="flex gap-3">
                  {overwriteAtRisk.length > 0 ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setOverwriteAtRisk([])}
                        className="flex-1 px-4 py-2 rounded-lg border border-border hover:bg-secondary transition-colors focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        Go back
                      </button>
                      <button
                        type="button"
                        onClick={() => submitAssessment(true)}
                        disabled={saving}
                        aria-busy={saving}
                        className="flex-1 px-4 py-2 rounded-lg bg-primary text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        <CheckCircle className="w-4 h-4" aria-hidden="true" />
                        {saving ? 'Saving…' : 'Save quiz result'}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setActiveAssessment(null)}
                        className="flex-1 px-4 py-2 rounded-lg border border-border hover:bg-secondary transition-colors focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => submitAssessment()}
                        disabled={saving || Object.keys(assessmentAnswers).length < activeAssessment.questions.length}
                        aria-busy={saving}
                        className="flex-1 px-4 py-2 rounded-lg bg-primary text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        <CheckCircle className="w-4 h-4" aria-hidden="true" />
                        {saving ? 'Saving…' : 'Save my answers'}
                      </button>
                    </>
                  )}
                </div>
                <p role="status" aria-live="polite" className="sr-only">
                  {saving ? 'Saving your quiz result…' : success ? 'Quiz result saved.' : ''}
                </p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Assessment Mode - Show Available Assessments */}
        {activeMode === 'assessment' && !loading && profile && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 space-y-4"
          >
            {/* Assessment Type Toggle */}
            <div className="glass-card p-5">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <h3 className="font-semibold text-foreground flex items-center gap-2">
                    <ClipboardCheck className="w-5 h-5 text-amber-500" aria-hidden="true" />
                    Short questionnaires
                  </h3>
                  <p className="text-muted-foreground text-sm mt-1">
                    Topics at the top shape your study suggestions; the rest are optional.
                  </p>
                </div>
                <div className="flex items-center gap-4 flex-wrap">
                  {/* Assessment Type Toggle */}
                  <div
                    role="group"
                    aria-label="Quiz length"
                    className="flex items-center gap-2 bg-secondary/50 p-1 rounded-xl"
                  >
                    <button
                      type="button"
                      onClick={() => setAssessmentType('quick')}
                      aria-pressed={assessmentType === 'quick'}
                      className={cn(
                        'px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2',
                        assessmentType === 'quick'
                          ? 'bg-primary text-white shadow-lg'
                          : 'hover:bg-secondary text-muted-foreground',
                        'focus-visible:outline-2 focus-visible:outline-primary'
                      )}
                    >
                      <Zap className="w-4 h-4" aria-hidden="true" />
                      Quick
                    </button>
                    <button
                      type="button"
                      onClick={() => setAssessmentType('full')}
                      aria-pressed={assessmentType === 'full'}
                      className={cn(
                        'px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2',
                        assessmentType === 'full'
                          ? 'bg-primary text-white shadow-lg'
                          : 'hover:bg-secondary text-muted-foreground',
                        'focus-visible:outline-2 focus-visible:outline-primary'
                      )}
                    >
                      <FileText className="w-4 h-4" aria-hidden="true" />
                      Full
                    </button>
                  </div>

                  {/* View Mode Toggle */}
                  <div
                    role="group"
                    aria-label="Quiz layout"
                    className="flex items-center gap-2 bg-secondary/50 p-1 rounded-xl"
                  >
                    <button
                      type="button"
                      onClick={() => setAssessmentViewMode('cards')}
                      aria-pressed={assessmentViewMode === 'cards'}
                      className={cn(
                        'px-3 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2',
                        assessmentViewMode === 'cards'
                          ? 'bg-amber-500 text-white shadow-lg'
                          : 'hover:bg-secondary text-muted-foreground',
                        'focus-visible:outline-2 focus-visible:outline-primary'
                      )}
                    >
                      <LayoutGrid className="w-4 h-4" aria-hidden="true" />
                      Cards
                    </button>
                    <button
                      type="button"
                      onClick={() => setAssessmentViewMode('all')}
                      aria-pressed={assessmentViewMode === 'all'}
                      className={cn(
                        'px-3 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2',
                        assessmentViewMode === 'all'
                          ? 'bg-amber-500 text-white shadow-lg'
                          : 'hover:bg-secondary text-muted-foreground',
                        'focus-visible:outline-2 focus-visible:outline-primary'
                      )}
                    >
                      <List className="w-4 h-4" aria-hidden="true" />
                      All questions
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-4 p-3 rounded-xl bg-secondary/30 border border-border">
                <p className="text-xs text-muted-foreground">
                  {assessmentType === 'quick' ? (
                    <>
                      <strong className="text-foreground">Quick:</strong> one question per topic. Fast, but a rough estimate.
                    </>
                  ) : (
                    <>
                      <strong className="text-foreground">Full test:</strong> several questions per topic. Takes longer, gives a more reliable result.
                    </>
                  )}
                </p>
              </div>

              {/* Progress Summary */}
              <div className="mt-4 flex items-center gap-4 text-sm">
                <span className="text-muted-foreground">Progress:</span>
                <span className="font-medium text-foreground">{offeredDomains.filter((id) => completedAssessments.has(id)).length} / {quizTopicCount} topics done</span>
                <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={(Math.min(offeredDomains.filter((id) => completedAssessments.has(id)).length, quizTopicCount) / quizTopicCount) * 100} aria-label="Topics completed" aria-valuetext={`${Math.min(offeredDomains.filter((id) => completedAssessments.has(id)).length, quizTopicCount)} of ${quizTopicCount} topics done`}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(Math.min(offeredDomains.filter((id) => completedAssessments.has(id)).length, quizTopicCount) / quizTopicCount) * 100}%` }}
                    className="h-full bg-gradient-to-r from-amber-500 to-orange-500"
                  />
                </div>
              </div>
            </div>

            {/* Cards View - Individual assessment cards */}
            {assessmentViewMode === 'cards' && orderedAssessmentCategories.map((category) => {
              const categoryAssessments = category.domains
                .map((domainId) => ALL_ASSESSMENTS[domainId])
                .filter(Boolean);

              if (categoryAssessments.length === 0) return null;

              const completedInCategory = category.domains.filter((d) => completedAssessments.has(d)).length;

              return (
                <motion.div
                  key={category.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass-card p-5"
                >
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-medium text-foreground">{profileCategoryCopy(category.id, category.name).name}</h4>
                    <span className="text-xs text-muted-foreground">
                      {completedInCategory} / {category.domains.length} completed
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {category.domains.map((domainId) => {
                      const assessmentData = ALL_ASSESSMENTS[domainId];
                      if (!assessmentData) return null;

                      const assessment = assessmentType === 'quick' ? assessmentData.quick : assessmentData.full;
                      const isCompleted = completedAssessments.has(domainId);

                      return (
                        <button
                          key={domainId}
                          type="button"
                          data-testid={`quiz-card-${domainId}`}
                          data-done={isCompleted ? 'true' : 'false'}
                          onClick={() => startAssessment(domainId)}
                          className={cn(
                            'p-4 rounded-xl border text-left transition-all hover:scale-[1.02]',
                            isCompleted
                              ? 'bg-emerald-500/10 border-emerald-500/30 hover:bg-emerald-500/15'
                              : 'bg-secondary/50 hover:bg-secondary border-border',
                            'focus-visible:outline-2 focus-visible:outline-primary'
                          )}
                        >
                          <div className="flex items-start gap-3">
                            {isCompleted ? (
                              <CheckCircle className="w-5 h-5 text-emerald-500 mt-0.5 flex-shrink-0" aria-hidden="true" />
                            ) : (
                              <Circle className="w-5 h-5 text-muted-foreground mt-0.5 flex-shrink-0" aria-hidden="true" />
                            )}
                            <span className="sr-only">{isCompleted ? 'Completed' : 'Not started'}</span>
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-foreground text-sm truncate">
                                {assessment.shortName}
                              </div>
                              {isCompleted && editedScores[domainId] ? (
                                <div className="text-xs mt-1.5 space-y-1">
                                  {editedScores[domainId].interpretation ? (
                                    <div className="text-emerald-600 dark:text-emerald-400 leading-relaxed">
                                      {editedScores[domainId].interpretation}
                                    </div>
                                  ) : (
                                    <span className="text-emerald-500 font-medium">
                                      Score: {editedScores[domainId].score}
                                    </span>
                                  )}
                                  <div className="text-muted-foreground/70">
                                    Saved · take it again
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <div className="text-xs text-muted-foreground mt-1">
                                    {quizLengthLine(assessment.questions.length)}
                                  </div>
                                </>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              );
            })}

            {/* All Questions View - Batch mode */}
            {assessmentViewMode === 'all' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card p-5"
              >
                {/* Batch Progress Header */}
                <div className="mb-6 p-4 rounded-xl bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/20">
                  <div className="flex items-center justify-between flex-wrap gap-4">
                    <div>
                      <h4 className="font-semibold text-foreground flex items-center gap-2">
                        <List className="w-5 h-5 text-amber-500" aria-hidden="true" />
                        All questions on one page
                      </h4>
                      <p className="text-sm text-muted-foreground mt-1">
                        Answer as many as you like, then save. Topics where every question is answered get a result
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-2xl font-bold text-foreground">
                          {getBatchProgress().answered} / {getBatchProgress().total}
                        </div>
                        <div className="text-xs text-muted-foreground">questions answered</div>
                      </div>
                      <button
                        type="button"
                        ref={batchSubmitRef}
                        onClick={() => submitBatchAssessments()}
                        disabled={saving || getBatchProgress().answered === 0}
                        aria-busy={saving}
                        className="px-5 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-medium shadow-lg shadow-amber-500/25 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-xl transition-all focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        <Send className="w-5 h-5" aria-hidden="true" />
                        {saving ? 'Saving…' : 'Save answers'}
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 h-2 bg-secondary rounded-full overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={(getBatchProgress().answered / getBatchProgress().total) * 100} aria-label="Batch progress" aria-valuetext={`${getBatchProgress().answered} of ${getBatchProgress().total} answered`}>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(getBatchProgress().answered / getBatchProgress().total) * 100}%` }}
                      className="h-full bg-gradient-to-r from-amber-500 to-orange-500"
                    />
                  </div>
                </div>

                {/* Overwrite confirmation (Roadmap P0.2): some results would replace values the learner set themselves. */}
                {overwriteAtRisk.length > 0 && !activeAssessment && (
                  <div
                    ref={confirmRef}
                    tabIndex={-1}
                    data-testid="batch-overwrite-confirm"
                    className="mb-6 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 focus:outline-none"
                  >
                    <p className="text-sm font-medium text-foreground">
                      This will replace the values you set yourself for{' '}
                      {topicListLine(overwriteAtRisk.map(assessmentName))}. Continue?
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Going back keeps your values and your answers on screen.
                    </p>
                    <div className="mt-3 flex gap-3">
                      <button
                        type="button"
                        onClick={cancelBatchOverwrite}
                        className="flex-1 px-4 py-2 rounded-lg border border-border hover:bg-secondary transition-colors focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        Go back
                      </button>
                      <button
                        type="button"
                        onClick={() => submitBatchAssessments(true)}
                        disabled={saving}
                        aria-busy={saving}
                        className="flex-1 px-4 py-2 rounded-lg bg-primary text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        <CheckCircle className="w-4 h-4" aria-hidden="true" />
                        {saving ? 'Saving…' : 'Save quiz results'}
                      </button>
                    </div>
                  </div>
                )}

                {/* All Questions by Category */}
                <div className="space-y-8">
                  {orderedAssessmentCategories.map((category) => {
                    const categoryDomains = category.domains.filter((d) => ALL_ASSESSMENTS[d]);
                    if (categoryDomains.length === 0) return null;

                    return (
                      <div key={category.id}>
                        <h4 className="font-semibold text-foreground mb-4 pb-2 border-b border-border">
                          {profileCategoryCopy(category.id, category.name).name}
                        </h4>
                        <div className="space-y-6">
                          {categoryDomains.map((domainId, domainIndex) => {
                            const assessmentData = ALL_ASSESSMENTS[domainId];
                            if (!assessmentData) return null;

                            const assessment = assessmentType === 'quick' ? assessmentData.quick : assessmentData.full;
                            const domainAnswers = batchAnswers[domainId] || {};
                            const isCompleted = completedAssessments.has(domainId);
                            const allAnswered = assessment.questions.every((q) => domainAnswers[q.id] !== undefined);

                            return (
                              <motion.div
                                key={domainId}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: domainIndex * 0.02 }}
                                className={cn(
                                  'p-4 rounded-xl border transition-all',
                                  isCompleted
                                    ? 'bg-emerald-500/5 border-emerald-500/20'
                                    : allAnswered
                                    ? 'bg-amber-500/5 border-amber-500/20'
                                    : 'bg-secondary/30 border-border'
                                )}
                              >
                                <div className="flex items-start justify-between gap-4 mb-3">
                                  <div className="flex items-center gap-2">
                                    {isCompleted ? (
                                      <CheckCircle className="w-5 h-5 text-emerald-500" aria-hidden="true" />
                                    ) : allAnswered ? (
                                      <CheckCircle className="w-5 h-5 text-amber-500" aria-hidden="true" />
                                    ) : (
                                      <Circle className="w-5 h-5 text-muted-foreground" aria-hidden="true" />
                                    )}
                                    <span className="sr-only">{isCompleted ? 'Completed' : allAnswered ? 'All questions answered' : 'Not started'}</span>
                                    <div>
                                      <h5 className="font-medium text-foreground">{assessment.shortName}</h5>
                                      <p className="text-xs text-muted-foreground">{quizLengthLine(assessment.questions.length)}</p>
                                    </div>
                                  </div>
                                  {isCompleted && editedScores[domainId] && (
                                    <div className="text-right">
                                      {editedScores[domainId].interpretation ? (
                                        <div className="px-3 py-2 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs max-w-xs text-left">
                                          {editedScores[domainId].interpretation}
                                        </div>
                                      ) : (
                                        <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-sm font-medium">
                                          Score: {editedScores[domainId].score}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>

                                {/* Questions */}
                                <div className="space-y-4">
                                  {assessment.questions.map((q, qIndex) => {
                                    const scaleRange = Array.from(
                                      { length: assessment.scale.max - assessment.scale.min + 1 },
                                      (_, i) => assessment.scale.min + i
                                    );
                                    const currentAnswer = domainAnswers[q.id];

                                    return (
                                      <div key={q.id} className="pl-7">
                                        <p id={`${quizTitleId}-${domainId}-q${qIndex}`} className="text-sm text-foreground mb-2">
                                          <span className="text-muted-foreground mr-2">{qIndex + 1}.</span>
                                          {q.text}
                                        </p>
                                        <div role="group" aria-labelledby={`${quizTitleId}-${domainId}-q${qIndex}`} className="flex flex-wrap gap-2">
                                          {scaleRange.map((val) => (
                                            <button
                                              key={val}
                                              type="button"
                                              aria-pressed={currentAnswer === val}
                                              aria-label={answerButtonName(assessment.scale, val)}
                                              title={answerButtonName(assessment.scale, val)}
                                              onClick={() => handleBatchAnswer(domainId, q.id, val)}
                                              className={cn(
                                                'w-10 h-10 rounded-lg border transition-all text-sm font-medium',
                                                currentAnswer === val
                                                  ? 'bg-primary text-white border-primary shadow-lg shadow-primary/25'
                                                  : 'bg-secondary/50 hover:bg-secondary border-border hover:border-primary/50',
                                                'focus-visible:outline-2 focus-visible:outline-primary'
                                              )}
                                            >
                                              {val}
                                            </button>
                                          ))}
                                          {/* Scale labels hint */}
                                          <div className="flex items-center gap-2 ml-2 text-xs text-muted-foreground">
                                            <span>{assessment.scale.min} = {assessment.scale.labels[0]}</span>
                                            <span>•</span>
                                            <span>{assessment.scale.max} = {assessment.scale.labels[assessment.scale.labels.length - 1]}</span>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </motion.div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Floating Submit Button */}
                {getBatchProgress().answered > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="sticky bottom-4 mt-6 p-4 rounded-xl bg-background/95 backdrop-blur border border-border shadow-xl"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <span className="font-medium text-foreground">{getBatchProgress().answered} questions answered</span>
                        <span className="text-muted-foreground text-sm ml-2">
                          ({fullyAnsweredBatchTopics().length} topics complete)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => submitBatchAssessments()}
                        disabled={saving}
                        aria-busy={saving}
                        className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-medium shadow-lg shadow-amber-500/25 flex items-center gap-2 hover:shadow-xl transition-all focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        <Send className="w-5 h-5" aria-hidden="true" />
                        {saving ? 'Saving…' : 'Save answers'}
                      </button>
                    </div>
                  </motion.div>
                )}

                <p role="status" aria-live="polite" className="sr-only">
                  {saving ? 'Saving your quiz results…' : success ? 'Quiz results saved.' : ''}
                </p>
              </motion.div>
            )}
          </motion.div>
        )}

        {/* Auto Discovery Notice */}
        {activeMode === 'auto' && !loading && profile && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-6 glass-card bg-purple-500/5 border-purple-500/20"
          >
            <h3 className="font-semibold text-foreground mb-2 flex items-center gap-2">
              <Wand2 className="w-5 h-5 text-purple-500" aria-hidden="true" />
              Automatic: on
            </h3>
            <p className="text-muted-foreground text-sm">
              LearnGraph may adjust these values over time from how you study. Your current values are shown below.
            </p>
          </motion.div>
        )}

        {/* Save Button & Surprise Me (for editable modes) */}
        {(activeMode === 'manual' || activeMode === 'adaptive') && !loading && profile && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 flex justify-between items-center gap-4 flex-wrap"
          >
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleSurpriseMe}
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-pink-500 to-purple-500 text-white font-medium shadow-lg shadow-pink-500/25 flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-primary"
            >
              <Shuffle className="w-5 h-5" aria-hidden="true" />
              Surprise Me!
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={saveProfile}
              disabled={saving}
              aria-busy={saving}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-purple-500 text-white font-medium shadow-lg shadow-primary/25 flex items-center gap-2 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-primary"
            >
              <Save className="w-5 h-5" aria-hidden="true" />
              {saving ? 'Saving...' : 'Save Profile'}
            </motion.button>
            <p role="status" aria-live="polite" className="sr-only">{saving ? 'Saving your profile…' : success ? 'Profile saved.' : ''}</p>
          </motion.div>
        )}
        {/* Loading State */}
        {loading && (
          <div className="glass-card text-center py-16">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              className="w-10 h-10 border-3 border-primary border-t-transparent rounded-full mx-auto mb-4"
            />
            <p className="text-muted-foreground">Loading profile...</p>
          </div>
        )}

        {/* Legend / How to Read This Panel */}
        {!loading && profile && (activeMode === 'manual' || activeMode === 'adaptive' || activeMode === 'auto') && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 glass-card p-5"
          >
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <Info className="w-5 h-5 text-blue-500" aria-hidden="true" />
              How to read this
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              {/* Score Explanation - Blue themed */}
              <div className="p-3 rounded-xl bg-blue-500/5 border border-blue-500/20">
                <div className="font-medium text-blue-600 dark:text-blue-400 mb-2 flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-blue-500" />
                  Your score (0–100)
                </div>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  Where you are on each topic. <strong>50 is average</strong>.
                  Drag the <span className="text-blue-500 font-medium">blue slider</span> to set your score.
                </p>
                <div className="flex items-center gap-2 mt-2 text-xs">
                  <span className="px-2 py-0.5 rounded bg-secondary text-muted-foreground">0-39: Low</span>
                  <span className="px-2 py-0.5 rounded bg-secondary text-muted-foreground">40-69: Mid</span>
                  <span className="px-2 py-0.5 rounded bg-secondary text-muted-foreground">70-100: High</span>
                </div>
              </div>

              {/* Data Quality / Confidence Explanation - Amber themed */}
              <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/20">
                <div className="font-medium text-amber-600 dark:text-amber-400 mb-2 flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-amber-500" />
                  How sure you are (0–100)
                </div>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  How sure you are about that score. Drag the <span className="text-amber-500 font-medium">amber slider</span>; quizzes set it for you.
                </p>
                <div className="flex items-center gap-2 mt-2 text-xs">
                  <span className="px-2 py-0.5 rounded bg-secondary text-muted-foreground">0-39: Low</span>
                  <span className="px-2 py-0.5 rounded bg-secondary text-muted-foreground">40-69: Mid</span>
                  <span className="px-2 py-0.5 rounded bg-secondary text-muted-foreground">70-100: High</span>
                </div>
              </div>

              {/* Subscales Explanation - Purple themed */}
              <div className="p-3 rounded-xl bg-purple-500/5 border border-purple-500/20">
                <div className="font-medium text-purple-600 dark:text-purple-400 mb-2 flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-purple-500" />
                  Parts
                </div>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  Some topics have several parts. Use the <span className="text-purple-500 font-medium">purple sliders</span> to set each part.
                </p>
                <div className="mt-2 text-xs text-muted-foreground">
                  <span className="font-medium">Topics with parts:</span> Learning Styles, Emotional Intelligence, Attachment Style, Love Languages, Communication Style, Risk Tolerance, Interests, Social Support, Stress Coping
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Domain Categories */}
        {!loading && profile && (() => {
          const renderCategory = (category: CategoryDefinition) => {
              const isExpanded = expandedCategories.has(category.id);
              const Icon = category.icon;
              const categoryScores = category.domains.map((d) => editedScores[d.id]?.score).filter((s) => s !== undefined);
              const copy = profileCategoryCopy(category.id, category.name);

              return (
                <div key={category.id} className="glass-card overflow-hidden" data-testid={`profile-category-${category.id}`}>
                  {/* Category Header */}
                  <button
                    type="button"
                    onClick={() => toggleCategory(category.id)}
                    aria-expanded={isExpanded}
                    aria-controls={isExpanded ? `profile-category-panel-${category.id}` : undefined}
                    className="w-full p-5 flex items-center gap-4 text-left hover:bg-secondary/30 transition-colors focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <div className={cn('p-2 rounded-xl bg-gradient-to-br', category.color)}>
                      <Icon className="w-5 h-5 text-white" aria-hidden="true" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-foreground">{copy.name}</h3>
                      {copy.hint && <p className="text-sm text-muted-foreground">{copy.hint}</p>}
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {filledInLine(categoryScores.length, category.domains.length)}
                      </p>
                    </div>
                    <ChevronRight
                      className={cn('w-5 h-5 shrink-0 text-muted-foreground transition-transform', isExpanded && 'rotate-90')}
                      aria-hidden="true"
                    />
                  </button>

                  {/* Category Content */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="overflow-hidden"
                      >
                        <div id={`profile-category-panel-${category.id}`} className="px-5 pb-5 space-y-3">
                          {category.domains.map((domain) => {
                            const score = editedScores[domain.id];
                            const isEditable = activeMode === 'manual' || activeMode === 'adaptive' || activeMode === 'auto';
                            const hasAssessment = !!ALL_ASSESSMENTS[domain.id];

                            return (
                              <div
                                key={domain.id}
                                className="p-4 rounded-xl bg-secondary/30 hover:bg-secondary/50 transition-colors"
                              >
                                <div className="flex items-start justify-between gap-4 mb-3">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2">
                                      <h4 className="font-medium text-foreground">{domain.name}</h4>
                                      {activeMode === 'assessment' && hasAssessment && (
                                        <button
                                          type="button"
                                          onClick={() => startAssessment(domain.id)}
                                          className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-600 dark:text-amber-400 text-xs flex items-center gap-1 hover:bg-amber-500/30 transition-colors focus-visible:outline-2 focus-visible:outline-primary"
                                        >
                                          <Play className="w-3 h-3" aria-hidden="true" />
                                          {assessmentType === 'quick' ? 'Quick quiz' : 'Full quiz'}
                                        </button>
                                      )}
                                    </div>
                                    <p className="text-sm text-muted-foreground">{domain.description}</p>
                                  </div>
                                  {score && (
                                    <div className="text-right flex items-center gap-4">
                                      {/* Score display - Blue themed */}
                                      <div className="text-center">
                                        <div className="text-xs text-blue-600 dark:text-blue-400 font-medium mb-0.5">
                                          {DOMAIN_SUBSCALES[domain.id] ? 'Avg' : 'Score'}
                                        </div>
                                        <div className={cn(
                                          'text-2xl font-bold',
                                          score.score >= 70 ? 'text-emerald-500' :
                                          score.score >= 40 ? 'text-amber-500' : 'text-red-500'
                                        )}>
                                          {score.score}
                                        </div>
                                        {DOMAIN_SUBSCALES[domain.id] && (
                                          <div className="text-[9px] text-muted-foreground -mt-0.5">from subscales</div>
                                        )}
                                      </div>
                                      {/* Confidence display - Amber themed, SEPARATE */}
                                      <div className="text-center border-l border-border pl-4">
                                        <div className="text-xs text-amber-600 dark:text-amber-400 font-medium mb-0.5">Confidence</div>
                                        <div className="text-2xl font-bold text-amber-500">
                                          {Math.round((score.confidence ?? 0.5) * 100)}
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                </div>

                                {/* Score Bar / Editor */}
                                <div className="space-y-3">
                                  {/* ===== SCORE SECTION ===== */}
                                  {/* For domains WITH subscales: subscales ARE the data, no main score slider */}
                                  {/* For domains WITHOUT subscales: show editable score slider */}
                                  {!DOMAIN_SUBSCALES[domain.id] && (
                                  <div className={cn(
                                    'rounded-lg p-3',
                                    isEditable ? 'bg-blue-500/5 border border-blue-500/20' : ''
                                  )}>
                                    <div className="flex items-center gap-2 mb-2">
                                      <div className="w-2 h-2 rounded-full bg-blue-500" />
                                      <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
                                        Your score
                                      </span>
                                      <span className="text-xs text-muted-foreground ml-auto">
                                        Where you are on this (0–100)
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                      <div className="flex-1 relative">
                                        {isEditable ? (
                                          // Visible styled slider with handle for editable modes
                                          <input
                                            type="range"
                                            min="0"
                                            max="100"
                                            value={score?.score || 50}
                                            onChange={(e) => handleScoreChange(domain.id, parseInt(e.target.value))}
                                            aria-label={`${domain.name} score`}
                                            aria-describedby={`profile-domain-score-hints-${domain.id}`}
                                            className="w-full h-3 rounded-full cursor-pointer appearance-none bg-secondary
                                              [&::-webkit-slider-thumb]:appearance-none
                                              [&::-webkit-slider-thumb]:w-5
                                              [&::-webkit-slider-thumb]:h-5
                                              [&::-webkit-slider-thumb]:rounded-full
                                              [&::-webkit-slider-thumb]:bg-blue-500
                                              [&::-webkit-slider-thumb]:border-2
                                              [&::-webkit-slider-thumb]:border-white
                                              [&::-webkit-slider-thumb]:shadow-lg
                                              [&::-webkit-slider-thumb]:cursor-grab
                                              [&::-webkit-slider-thumb]:active:cursor-grabbing
                                              [&::-webkit-slider-thumb]:hover:scale-110
                                              [&::-webkit-slider-thumb]:transition-transform
                                              [&::-moz-range-thumb]:w-5
                                              [&::-moz-range-thumb]:h-5
                                              [&::-moz-range-thumb]:rounded-full
                                              [&::-moz-range-thumb]:bg-blue-500
                                              [&::-moz-range-thumb]:border-2
                                              [&::-moz-range-thumb]:border-white
                                              [&::-moz-range-thumb]:shadow-lg
                                              [&::-moz-range-thumb]:cursor-grab focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                            style={{
                                              background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${score?.score || 50}%, hsl(var(--secondary)) ${score?.score || 50}%, hsl(var(--secondary)) 100%)`
                                            }}
                                          />
                                        ) : (
                                          // Read-only progress bar for view mode
                                          <div className="h-3 bg-secondary rounded-full overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score?.score || 0} aria-label="Domain score" aria-valuetext={`${score?.score || 0} out of 100`}>
                                            <motion.div
                                              initial={{ width: 0 }}
                                              animate={{ width: `${score?.score || 0}%` }}
                                              className={cn('h-full', getScoreColor(score?.score))}
                                            />
                                          </div>
                                        )}
                                      </div>
                                      <span className="text-lg font-bold w-14 text-right text-blue-600 dark:text-blue-400">
                                        {score?.score ?? 50}
                                      </span>
                                    </div>
                                    {/* Scale labels */}
                                    <div id={`profile-domain-score-hints-${domain.id}`} className="flex justify-between text-[10px] text-muted-foreground/60 px-1 mt-1">
                                      <span>Low (0)</span>
                                      <span>Average (50)</span>
                                      <span>High (100)</span>
                                    </div>
                                  </div>
                                  )}

                                  {/* ===== "How sure you are" (confidence) — separate from the score ===== */}
                                  {isEditable && (
                                    <div className="rounded-lg p-3 bg-amber-500/5 border border-amber-500/20">
                                      <div className="flex items-center gap-2 mb-2">
                                        <div className="w-2 h-2 rounded-full bg-amber-500" />
                                        <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                                          How sure you are
                                        </span>
                                        <span className="text-xs text-muted-foreground ml-auto">
                                          How sure are you about this score? (0–100)
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-3">
                                        <div className="flex-1 relative">
                                          <input
                                            type="range"
                                            min="0"
                                            max="100"
                                            value={Math.round((score?.confidence ?? 0.5) * 100)}
                                            onChange={(e) => handleConfidenceChange(domain.id, parseInt(e.target.value) / 100)}
                                            aria-label={`Confidence in ${domain.name}`}
                                            aria-describedby={`profile-domain-confidence-hints-${domain.id}`}
                                            className="w-full h-3 rounded-full cursor-pointer appearance-none bg-secondary
                                              [&::-webkit-slider-thumb]:appearance-none
                                              [&::-webkit-slider-thumb]:w-5
                                              [&::-webkit-slider-thumb]:h-5
                                              [&::-webkit-slider-thumb]:rounded-full
                                              [&::-webkit-slider-thumb]:bg-amber-500
                                              [&::-webkit-slider-thumb]:border-2
                                              [&::-webkit-slider-thumb]:border-white
                                              [&::-webkit-slider-thumb]:shadow-lg
                                              [&::-webkit-slider-thumb]:cursor-grab
                                              [&::-webkit-slider-thumb]:active:cursor-grabbing
                                              [&::-webkit-slider-thumb]:hover:scale-110
                                              [&::-webkit-slider-thumb]:transition-transform
                                              [&::-moz-range-thumb]:w-5
                                              [&::-moz-range-thumb]:h-5
                                              [&::-moz-range-thumb]:rounded-full
                                              [&::-moz-range-thumb]:bg-amber-500
                                              [&::-moz-range-thumb]:border-2
                                              [&::-moz-range-thumb]:border-white
                                              [&::-moz-range-thumb]:shadow-lg
                                              [&::-moz-range-thumb]:cursor-grab focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                            style={{
                                              background: `linear-gradient(to right, #f59e0b 0%, #f59e0b ${(score?.confidence ?? 0.5) * 100}%, hsl(var(--secondary)) ${(score?.confidence ?? 0.5) * 100}%, hsl(var(--secondary)) 100%)`
                                            }}
                                          />
                                        </div>
                                        <span className="text-lg font-bold w-14 text-right text-amber-600 dark:text-amber-400">
                                          {Math.round((score?.confidence ?? 0.5) * 100)}
                                        </span>
                                      </div>
                                      {/* Scale labels */}
                                      <div id={`profile-domain-confidence-hints-${domain.id}`} className="flex justify-between text-[10px] text-muted-foreground/60 px-1 mt-1">
                                        <span>Low (0)</span>
                                        <span>Medium (50)</span>
                                        <span>High (100)</span>
                                      </div>
                                    </div>
                                  )}

                                  {/* ===== SUBSCALE SLIDERS (for domains that have them) ===== */}
                                  {isEditable && DOMAIN_SUBSCALES[domain.id] && (
                                    <div className="rounded-lg p-3 bg-purple-500/5 border border-purple-500/20">
                                      <div className="flex items-center gap-2 mb-3">
                                        <div className="w-2 h-2 rounded-full bg-purple-500" />
                                        <span className="text-xs font-medium text-purple-600 dark:text-purple-400">
                                          Parts
                                        </span>
                                        <span className="text-xs text-muted-foreground ml-auto">
                                          Breakdown by dimension
                                        </span>
                                      </div>
                                      <div className="space-y-3">
                                        {DOMAIN_SUBSCALES[domain.id].map((subscale) => {
                                          const subscaleValue = score?.subscales?.[subscale.id] ?? 50;
                                          return (
                                            <div key={subscale.id} className="space-y-1">
                                              <div className="flex items-center justify-between">
                                                <span className="text-xs font-medium text-foreground">{subscale.label}</span>
                                                <span className="text-xs font-bold text-purple-600 dark:text-purple-400">{subscaleValue}</span>
                                              </div>
                                              {subscale.description && (
                                                <p id={`profile-subscale-desc-${domain.id}-${subscale.id}`} className="text-[10px] text-muted-foreground -mt-0.5">{subscale.description}</p>
                                              )}
                                              <input
                                                type="range"
                                                min="0"
                                                max="100"
                                                value={subscaleValue}
                                                onChange={(e) => {
                                                  const newValue = parseInt(e.target.value);
                                                  setEditedScores((prev) => {
                                                    // Build updated subscales object
                                                    const updatedSubscales = {
                                                      ...(prev[domain.id]?.subscales || {}),
                                                      [subscale.id]: newValue,
                                                    };

                                                    // Auto-calculate main score from subscales (average)
                                                    const domainSubscales = DOMAIN_SUBSCALES[domain.id];
                                                    const subscaleValues = domainSubscales.map(
                                                      (s) => updatedSubscales[s.id] ?? 50
                                                    );
                                                    const computedScore = Math.round(
                                                      subscaleValues.reduce((sum, v) => sum + v, 0) / subscaleValues.length
                                                    );

                                                    return {
                                                      ...prev,
                                                      [domain.id]: {
                                                        ...prev[domain.id],
                                                        score: computedScore, // Auto-computed from subscales
                                                        confidence: prev[domain.id]?.confidence ?? 0.5,
                                                        lastUpdated: new Date().toISOString(),
                                                        subscales: updatedSubscales,
                                                      },
                                                    };
                                                  });
                                                }}
                                                aria-label={`${subscale.label} in ${domain.name}`}
                                                aria-describedby={subscale.description ? `profile-subscale-desc-${domain.id}-${subscale.id}` : undefined}
                                                className="w-full h-2 rounded-full cursor-pointer appearance-none bg-secondary
                                                  [&::-webkit-slider-thumb]:appearance-none
                                                  [&::-webkit-slider-thumb]:w-4
                                                  [&::-webkit-slider-thumb]:h-4
                                                  [&::-webkit-slider-thumb]:rounded-full
                                                  [&::-webkit-slider-thumb]:bg-purple-500
                                                  [&::-webkit-slider-thumb]:border-2
                                                  [&::-webkit-slider-thumb]:border-white
                                                  [&::-webkit-slider-thumb]:shadow-md
                                                  [&::-webkit-slider-thumb]:cursor-grab
                                                  [&::-moz-range-thumb]:w-4
                                                  [&::-moz-range-thumb]:h-4
                                                  [&::-moz-range-thumb]:rounded-full
                                                  [&::-moz-range-thumb]:bg-purple-500
                                                  [&::-moz-range-thumb]:border-2
                                                  [&::-moz-range-thumb]:border-white
                                                  [&::-moz-range-thumb]:shadow-md
                                                  [&::-moz-range-thumb]:cursor-grab focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                                style={{
                                                  background: `linear-gradient(to right, #a855f7 0%, #a855f7 ${subscaleValue}%, hsl(var(--secondary)) ${subscaleValue}%, hsl(var(--secondary)) 100%)`
                                                }}
                                              />
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  )}

                                  {/* Categorical options */}
                                  {domain.scoreType === 'categorical' && domain.categories && (
                                    <div className="mt-2">
                                      <span className="text-xs text-muted-foreground">Categories:</span>
                                      <div className="flex flex-wrap gap-1.5 mt-1">
                                        {domain.categories.map((cat) => (
                                          <span
                                            key={cat}
                                            className="px-2 py-0.5 rounded-lg bg-muted/50 text-xs text-muted-foreground capitalize"
                                          >
                                            {cat.replace(/_/g, ' ')}
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  )}

                                  {/* Interpretation (from assessment) */}
                                  {score?.interpretation && (
                                    <div className="mt-3 p-3 rounded-lg bg-primary/5 border border-primary/10">
                                      <div className="text-xs font-medium text-primary mb-1">What this means:</div>
                                      <p className="text-sm text-foreground/90 leading-relaxed">
                                        {score.interpretation}
                                      </p>
                                    </div>
                                  )}

                                  {/* Source & Last Updated */}
                                  {score && (
                                    <div className="flex items-center gap-4 text-xs text-muted-foreground mt-2">
                                      {scoreSourceLabel(score.source) && (
                                        <span>{scoreSourceLabel(score.source)}</span>
                                      )}
                                      <span>
                                        Updated: {new Date(score.lastUpdated).toLocaleDateString()}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
          };
          return (
            <div className="space-y-4" data-testid="profile-categories">
              {profileCategories.main.map(renderCategory)}
              {profileCategories.more.length > 0 && (
                <details className="glass-card overflow-hidden" data-testid="profile-more">
                  <summary className="cursor-pointer p-5 font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                    More about you{' '}
                    <span className="text-sm font-normal text-muted-foreground">
                      ({profileCategories.more.length} topics, not used by your study plan)
                    </span>
                  </summary>
                  <div className="space-y-4 px-3 pb-3 sm:px-5 sm:pb-5">
                    {(() => {
                      const savedMore = Object.keys(editedScores).filter((id) => MORE_DOMAIN_IDS.has(id)).length;
                      return (
                        <div className="rounded-xl border border-border bg-secondary/40 p-4 text-sm" data-testid="more-topics-consent">
                          <p className="text-foreground">
                            These topics do not change your study plan, and some are personal: feelings and
                            relationships, values and beliefs, and difficult traits. Answering is optional and stays in
                            your account.
                          </p>
                          {savedMore > 0 && (
                            <p className="mt-2 text-muted-foreground">
                              {savedMore === 1 ? '1 answer' : `${savedMore} answers`} from earlier {savedMore === 1 ? 'is' : 'are'} kept until you remove {savedMore === 1 ? 'it' : 'them'}.
                            </p>
                          )}
                          <div className="mt-3 flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => void setMoreTopicsConsent(!moreTopicsConsent)}
                              className="inline-flex min-h-9 items-center rounded-lg border border-border bg-background px-3 py-1.5 font-medium text-foreground hover:bg-primary/10 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-primary"
                            >
                              {moreTopicsConsent ? 'Hide these topics again' : 'I agree — show these optional topics'}
                            </button>
                            {savedMore > 0 && (
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => void removeMoreTopicAnswers()}
                                className="inline-flex min-h-9 items-center rounded-lg px-3 py-1.5 font-medium text-red-700 hover:bg-red-500/10 disabled:opacity-60 dark:text-red-400 focus-visible:outline-2 focus-visible:outline-primary"
                              >
                                Remove my answers to these topics
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                    {moreTopicsConsent && profileCategories.more.map(renderCategory)}
                  </div>
                </details>
              )}
            </div>
          );
        })()}

        {/* Summary Stats */}
        {!loading && profile && (
          <div className="mt-8 glass-card p-6">
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <Brain className="w-5 h-5 text-purple-500" aria-hidden="true" />
              Learning-style summary
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-secondary/50">
                <div className="text-3xl font-bold text-foreground">
                  {Object.keys(editedScores).length}
                </div>
                <div className="text-sm text-muted-foreground">Topics filled in</div>
              </div>
              <div className="p-4 rounded-xl bg-secondary/50">
                <div className="text-3xl font-bold text-foreground">
                  {39 - Object.keys(editedScores).length}
                </div>
                <div className="text-sm text-muted-foreground">Still empty</div>
              </div>
              <div className="p-4 rounded-xl bg-secondary/50">
                <div className="text-3xl font-bold text-foreground">
                  {Object.values(editedScores).filter((s) => s.confidence >= 0.8).length}
                </div>
                <div className="text-sm text-muted-foreground">High Confidence</div>
              </div>
              <div className="p-4 rounded-xl bg-secondary/50">
                <div className="text-3xl font-bold text-foreground">
                  {Math.round((Object.keys(editedScores).length / 39) * 100)}%
                </div>
                <div className="text-sm text-muted-foreground">Complete</div>
              </div>
            </div>

            {/* Learning Style Derived */}
            {profile.learningStyle && (
              <div className="mt-6 p-4 rounded-xl bg-purple-500/10">
                <h4 className="font-medium text-foreground mb-2">Your learning style (worked out from your answers)</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <div>
                    <span className="text-muted-foreground">Primary:</span>{' '}
                    <span className="font-medium text-foreground capitalize">{profile.learningStyle.primary}</span>
                  </div>
                  {profile.learningStyle.secondary && (
                    <div>
                      <span className="text-muted-foreground">Secondary:</span>{' '}
                      <span className="font-medium text-foreground capitalize">{profile.learningStyle.secondary}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-muted-foreground">Social:</span>{' '}
                    <span className="font-medium text-foreground capitalize">{profile.learningStyle.socialPreference}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Pace:</span>{' '}
                    <span className="font-medium text-foreground capitalize">{profile.learningStyle.pacePreference}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
        <ApiAccess />
        <DeleteAccount />
      </main>
    </div>
  );
}
