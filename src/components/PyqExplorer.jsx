import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Filter,
  GitBranch,
  Layers,
  Play,
  Repeat,
  RotateCcw,
  Save,
  Search,
  Shuffle,
  Sparkles,
  X,
} from 'lucide-react';
import {
  EXAMS,
  KEY_STATUS_META,
  WEIGHTAGE_META,
  YEAR_MAX,
  YEAR_MIN,
  buildSyllabusIndex,
  formatQuestionAppearanceTooltip,
  getAcceptedAnswerLetters,
  getCanonicalPaperLabel,
  getExamShortName,
  getOptionLetter,
  getStageBucket,
  hasSelectableMcqOptions,
  matchesExam,
  matchesUnit,
  resolveReferenceUrls,
} from '../lib/constants';
import MultiSelectFilter from './MultiSelectFilter';

function OptionExplanations({ question }) {
  const explanations = question.optionExplanations;
  if (!explanations || !Array.isArray(question.options)) return null;

  const rows = question.options
    .map((option, index) => {
      const letter = getOptionLetter(option, index);
      const explanation = explanations[letter];
      return explanation ? { letter, option, explanation } : null;
    })
    .filter(Boolean);

  if (rows.length === 0) return null;

  return (
    <div
      className="xs"
      aria-label="Option-by-option explanations"
      style={{
        display: 'grid',
        gap: 7,
        marginTop: 9,
        padding: '9px 10px',
        border: '1px solid var(--border)',
        borderRadius: 8,
      }}
    >
      <strong>Option-by-option explanations</strong>
      {rows.map(({ letter, option, explanation }) => (
        <div key={letter} style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          <strong style={{ color: 'var(--text)' }}>{option}</strong>
          <div>{explanation}</div>
        </div>
      ))}
    </div>
  );
}

function OptionsSource({ question }) {
  if (!question.optionsSourceUrl) return null;

  return (
    <a
      href={question.optionsSourceUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="xs muted"
      style={{ display: 'inline-flex', alignItems: 'center', gap: 3, marginTop: 7 }}
    >
      Recovered options source <ExternalLink size={11} />
    </a>
  );
}

const DEFAULT_FILTERS = {
  search: '',
  examIds: [],
  includeOverlap: true,
  stageBucket: 'all', // all | prelims | mains
  stages: [],
  subjects: [],
  topics: [],
  syllabusUnitIds: [],
  clauseSearch: '',
  sourceIds: [],
  yearFrom: YEAR_MIN,
  yearTo: YEAR_MAX,
  keyStatuses: [],
  weightages: [],
  progressFilter: 'all',
  repeatedOnly: false,
  mcqsOnly: false,
};

function normalizePresetFilters(raw = {}) {
  const out = {};
  if (raw.search !== undefined) out.search = raw.search;
  if (raw.clauseSearch !== undefined) out.clauseSearch = raw.clauseSearch;
  if (raw.includeOverlap !== undefined) out.includeOverlap = raw.includeOverlap;
  if (raw.stageBucket !== undefined) out.stageBucket = raw.stageBucket;
  if (raw.repeatedOnly !== undefined) out.repeatedOnly = raw.repeatedOnly;
  if (raw.mcqsOnly !== undefined) out.mcqsOnly = raw.mcqsOnly;
  if (raw.progressFilter !== undefined) out.progressFilter = raw.progressFilter;
  if (raw.wrongOnly) out.progressFilter = 'incorrect';
  if (raw.unattemptedOnly) out.progressFilter = 'unattempted';
  if (raw.hasNoteOnly) out.progressFilter = 'noted';
  if (raw.yearFrom !== undefined) out.yearFrom = raw.yearFrom;
  if (raw.yearTo !== undefined) out.yearTo = raw.yearTo;

  if (Array.isArray(raw.examIds)) out.examIds = raw.examIds;
  else if (raw.examId && raw.examId !== 'all') out.examIds = [raw.examId];

  if (Array.isArray(raw.stages)) out.stages = raw.stages;
  else if (raw.stage && raw.stage !== 'all') out.stages = [raw.stage];

  if (Array.isArray(raw.subjects)) out.subjects = raw.subjects;
  else if (raw.subject && raw.subject !== 'all') out.subjects = [raw.subject];

  if (Array.isArray(raw.topics)) out.topics = raw.topics;
  else if (raw.topic && raw.topic !== 'all') out.topics = [raw.topic];

  if (Array.isArray(raw.syllabusUnitIds)) out.syllabusUnitIds = raw.syllabusUnitIds;
  else if (raw.syllabusUnitId && raw.syllabusUnitId !== 'all') out.syllabusUnitIds = [raw.syllabusUnitId];

  if (Array.isArray(raw.sourceIds)) out.sourceIds = raw.sourceIds;
  else if (raw.sourceId && raw.sourceId !== 'all') out.sourceIds = [raw.sourceId];

  if (Array.isArray(raw.keyStatuses)) out.keyStatuses = raw.keyStatuses;
  else if (raw.keyStatus && raw.keyStatus !== 'all') out.keyStatuses = [raw.keyStatus];

  if (Array.isArray(raw.weightages)) out.weightages = raw.weightages;
  else if (raw.weightage && raw.weightage !== 'all') out.weightages = [raw.weightage];

  return out;
}

const PAGE_SIZE = 25;

export default function PyqExplorer({
  questions,
  syllabus,
  sources,
  progress,
  driveConfig = {},
  userRole,
  preset,
  onClearPreset,
  onToggleBookmark,
  onToggleRevised,
  onRateRecall,
  onRecordAttempt,
  onClearWrongAttempts,
  onSaveNote,
  onSaveMockResult,
  onTrackLastSession,
  onJumpToSyllabusUnit,
  onJumpToSource,
  onEditQuestion,
}) {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [practiceMode, setPracticeMode] = useState(false);
  const [sortMode, setSortMode] = useState('subject_topic'); // subject_topic | shuffle | newest
  const [shuffleSeed, setShuffleSeed] = useState(1);
  const [revealedIds, setRevealedIds] = useState(() => new Set());
  const [sessionPinnedIds, setSessionPinnedIds] = useState(() => new Set());
  const [selectedQuestionId, setSelectedQuestionId] = useState(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [mockState, setMockState] = useState(null);
  const [mockSecondsLeft, setMockSecondsLeft] = useState(0);
  const [mockResult, setMockResult] = useState(null);

  // Apply external navigation presets (from Syllabus, Sources, References, Analytics)
  useEffect(() => {
    if (!preset) return;
    setFilters((prev) => ({
      ...(preset.resetOthers ? DEFAULT_FILTERS : prev),
      ...normalizePresetFilters(preset.filters || {}),
    }));
    setVisibleCount(PAGE_SIZE);
    if (preset.openFilters) setFiltersOpen(true);
    onClearPreset?.();
  }, [preset, onClearPreset]);

  const { unitById, unitsByExam } = useMemo(
    () => buildSyllabusIndex(syllabus),
    [syllabus]
  );

  const sourceById = useMemo(
    () => new Map((sources || []).map((s) => [s.id, s])),
    [sources]
  );

  // Step 1: Scope questions strictly to selected Exam(s)
  const examScopedQuestions = useMemo(() => {
    return questions.filter((q) =>
      matchesExam(q, filters.examIds, filters.includeOverlap)
    );
  }, [questions, filters.examIds, filters.includeOverlap]);

  // Step 2: Prelims vs Mains bucket counts inside selected Exam(s)
  const stageBucketCounts = useMemo(() => {
    let prelims = 0;
    let mains = 0;
    for (const q of examScopedQuestions) {
      if (getStageBucket(q.stage, q.paper) === 'prelims') prelims++;
      else mains++;
    }
    return { all: examScopedQuestions.length, prelims, mains };
  }, [examScopedQuestions]);

  // Step 3: Scope by Prelims/Mains bucket
  const stageBucketScopedQuestions = useMemo(() => {
    if (filters.stageBucket === 'all') return examScopedQuestions;
    return examScopedQuestions.filter(
      (q) => getStageBucket(q.stage, q.paper) === filters.stageBucket
    );
  }, [examScopedQuestions, filters.stageBucket]);

  // Cascading Stage / Paper options (keeps Prelims Paper-I & Paper-II distinct!)
  const stageOptions = useMemo(() => {
    const counts = new Map();
    for (const q of stageBucketScopedQuestions) {
      const pLabel = getCanonicalPaperLabel(q);
      if (pLabel) counts.set(pLabel, (counts.get(pLabel) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([val, count]) => ({ value: val, label: val, count }));
  }, [stageBucketScopedQuestions]);

  // Scope further by selected Papers / Stages
  const stageScopedQuestions = useMemo(() => {
    if (filters.stages.length === 0) return stageBucketScopedQuestions;
    const set = new Set(filters.stages);
    return stageBucketScopedQuestions.filter((q) => set.has(getCanonicalPaperLabel(q)));
  }, [stageBucketScopedQuestions, filters.stages]);

  // Cascading Subject options strictly matching selected Exam(s) + Stage(s)
  const subjectOptions = useMemo(() => {
    const counts = new Map();
    for (const q of stageScopedQuestions) {
      if (q.subject) counts.set(q.subject, (counts.get(q.subject) || 0) + 1);
    }
    // Include syllabus subjects for the selected exam(s) + stageBucket when explicit exam selected
    const activeExamIds =
      filters.examIds.length > 0 ? filters.examIds : EXAMS.map((e) => e.id);
    for (const exId of activeExamIds) {
      for (const u of unitsByExam.get(exId) || []) {
        if (!u.subject) continue;
        if (
          filters.stageBucket !== 'all' &&
          getStageBucket(u.stage, u.paperName) !== filters.stageBucket
        ) {
          continue;
        }
        const unitPaperLabel = getCanonicalPaperLabel({ stage: u.stage, paper: u.paperName });
        if (
          filters.stages.length > 0 &&
          !filters.stages.includes(unitPaperLabel) &&
          !(u.stage && filters.stages.includes(u.stage))
        ) {
          continue;
        }
        if (!counts.has(u.subject)) counts.set(u.subject, 0);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([val, count]) => ({ value: val, label: val, count }));
  }, [stageScopedQuestions, filters.examIds, filters.stageBucket, filters.stages, unitsByExam]);

  // Scope further by selected Subjects
  const subjectScopedQuestions = useMemo(() => {
    if (filters.subjects.length === 0) return stageScopedQuestions;
    const set = new Set(filters.subjects);
    return stageScopedQuestions.filter((q) => set.has(q.subject));
  }, [stageScopedQuestions, filters.subjects]);

  // Cascading Fine-Grained Sub-Topics (q.topic) matching Exam + Stage + Subject
  const topicOptions = useMemo(() => {
    const counts = new Map();
    for (const q of subjectScopedQuestions) {
      if (q.topic) counts.set(q.topic, (counts.get(q.topic) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([val, count]) => ({ value: val, label: val, count }));
  }, [subjectScopedQuestions]);

  // Cascading Syllabus Unit options strictly matching Exam(s) + StageBucket + Subject(s)
  const availableUnits = useMemo(() => {
    let list = [];
    const seen = new Set();
    if (filters.examIds.length === 0) {
      for (const cu of syllabus?.commonGsmaUnits || []) {
        const uid = cu.code || cu.id;
        if (uid && !seen.has(uid)) {
          seen.add(uid);
          list.push({ ...cu, id: uid, examShortName: 'Common GSMA', stage: 'Common Paper-I' });
        }
      }
      for (const ex of EXAMS) {
        for (const u of unitsByExam.get(ex.id) || []) {
          if (u.id && !seen.has(u.id)) {
            seen.add(u.id);
            list.push(u);
          }
        }
      }
    } else {
      for (const exId of filters.examIds) {
        for (const u of unitsByExam.get(exId) || []) {
          if (u.id && !seen.has(u.id)) {
            seen.add(u.id);
            list.push(u);
          }
        }
      }
    }

    if (filters.stageBucket !== 'all') {
      list = list.filter(
        (u) => getStageBucket(u.stage, u.paperName) === filters.stageBucket
      );
    }
    if (filters.subjects.length > 0) {
      const subLower = new Set(filters.subjects.map((s) => s.toLowerCase()));
      list = list.filter((u) => subLower.has((u.subject || '').toLowerCase()));
    }

    const qCountByUnit = new Map();
    for (const q of subjectScopedQuestions) {
      if (q.syllabusUnitId) {
        qCountByUnit.set(q.syllabusUnitId, (qCountByUnit.get(q.syllabusUnitId) || 0) + 1);
      }
      for (const r of q.relatedUnitIds || []) {
        qCountByUnit.set(r, (qCountByUnit.get(r) || 0) + 1);
      }
    }

    return list.map((u) => ({
      value: u.id,
      label: `[${u.examShortName || 'Syllabus'}] ${u.title}`,
      count: qCountByUnit.get(u.id) || 0,
    }));
  }, [filters.examIds, filters.stageBucket, filters.subjects, syllabus, unitsByExam, subjectScopedQuestions]);

  // Cascading Sources matching current exam/stage/subject questions
  const sourceOptions = useMemo(() => {
    const counts = new Map();
    for (const q of subjectScopedQuestions) {
      if (q.sourceId) counts.set(q.sourceId, (counts.get(q.sourceId) || 0) + 1);
    }
    return (sources || [])
      .filter((s) => {
        if (counts.has(s.id)) return true;
        if (filters.examIds.length > 0 && !filters.examIds.some((id) => (s.exams || []).includes(id))) {
          return false;
        }
        return filters.subjects.length === 0;
      })
      .map((s) => ({
        value: s.id,
        label: s.title,
        count: counts.get(s.id) || 0,
      }));
  }, [sources, subjectScopedQuestions, filters.examIds, filters.subjects]);

  const yearsList = useMemo(() => {
    const arr = [];
    for (let y = YEAR_MIN; y <= YEAR_MAX; y++) arr.push(y);
    return arr;
  }, []);

  const filteredQuestions = useMemo(() => {
    const kw = filters.search.trim().toLowerCase();
    const clauseKw = filters.clauseSearch.trim().toLowerCase();
    const bookmarkSet = new Set(progress.bookmarks);
    const revisedSet = new Set(progress.revised);

    return questions
      .filter((q) => {
        if (!matchesExam(q, filters.examIds, filters.includeOverlap)) {
          return false;
        }
        if (
          filters.stageBucket !== 'all' &&
          getStageBucket(q.stage, q.paper) !== filters.stageBucket
        ) {
          return false;
        }
        if (
          filters.stages.length > 0 &&
          !filters.stages.includes(getCanonicalPaperLabel(q))
        ) {
          return false;
        }
        if (filters.subjects.length > 0 && !filters.subjects.includes(q.subject)) {
          return false;
        }
        if (filters.topics.length > 0 && !filters.topics.includes(q.topic)) {
          return false;
        }
        if (!matchesUnit(q, filters.syllabusUnitIds, filters.includeOverlap)) {
          return false;
        }
        if (filters.sourceIds.length > 0 && !filters.sourceIds.includes(q.sourceId)) {
          return false;
        }
        const y = Number(q.year);
        if (y && (y < Number(filters.yearFrom) || y > Number(filters.yearTo))) {
          return false;
        }
        if (filters.keyStatuses.length > 0 && !filters.keyStatuses.includes(q.keyStatus)) {
          return false;
        }
        if (filters.weightages.length > 0 && !filters.weightages.includes(q.weightage)) {
          return false;
        }
        if (filters.repeatedOnly && !(Number(q.repeatedCount) >= 2)) {
          return false;
        }
        if (filters.mcqsOnly && !hasSelectableMcqOptions(q)) {
          return false;
        }
        const pinnedInView = sessionPinnedIds.has(q.id);
        if (!pinnedInView) {
          if (filters.progressFilter === 'bookmarked' && !bookmarkSet.has(q.id)) {
            return false;
          }
          if (filters.progressFilter === 'revised' && !revisedSet.has(q.id)) {
            return false;
          }
          if (filters.progressFilter === 'unrevised' && revisedSet.has(q.id)) {
            return false;
          }
          if (filters.progressFilter === 'incorrect') {
            const att = progress.attempts?.[q.id];
            if (!att || att.isCorrect !== false) return false;
          }
          if (filters.progressFilter === 'unattempted') {
            if (progress.attempts?.[q.id]) return false;
          }
          if (filters.progressFilter === 'noted') {
            if (!progress.notes?.[q.id]?.text?.trim()) return false;
          }
        }

        if (clauseKw) {
          const unit = unitById.get(q.syllabusUnitId);
          const unitHaystack = [
            q.syllabusUnitTitle,
            q.topic,
            unit?.title,
            unit?.fullText,
            ...(unit?.detailedPoints || []),
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!unitHaystack.includes(clauseKw)) return false;
        }

        if (kw) {
          const haystack = [
            q.id,
            q.questionText,
            ...(q.options || []),
            ...Object.values(q.optionExplanations || {}),
            q.answerExplanation,
            q.topic,
            q.subject,
            q.syllabusUnitTitle,
            q.sourceTitle,
            q.sourceChapter,
            q.paper,
            q.notificationNo,
            q.overlapNote,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(kw)) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortMode === 'shuffle') {
          const hash = (id) => {
            let h = shuffleSeed * 2654435761;
            const s = String(id || '');
            for (let i = 0; i < s.length; i++) {
              h = Math.imul(h ^ s.charCodeAt(i), 1597334677);
            }
            return h >>> 0;
          };
          return hash(a.id) - hash(b.id);
        }
        if (sortMode === 'subject_topic') {
          const subCmp = (a.subject || '').localeCompare(b.subject || '');
          if (subCmp !== 0) return subCmp;
          const topCmp = (a.topic || a.syllabusUnitTitle || '').localeCompare(
            b.topic || b.syllabusUnitTitle || ''
          );
          if (topCmp !== 0) return topCmp;
          const yd = (Number(b.year) || 0) - (Number(a.year) || 0);
          if (yd !== 0) return yd;
          return (Number(a.questionNumber) || 0) - (Number(b.questionNumber) || 0);
        }
        if (filters.examIds.length > 0) {
          const aDirect = filters.examIds.includes(a.examId) ? 0 : 1;
          const bDirect = filters.examIds.includes(b.examId) ? 0 : 1;
          if (aDirect !== bDirect) return aDirect - bDirect;
        }
        const yd = (Number(b.year) || 0) - (Number(a.year) || 0);
        if (yd !== 0) return yd;
        return (Number(a.questionNumber) || 0) - (Number(b.questionNumber) || 0);
      });
  }, [questions, filters, progress, unitById, sortMode, shuffleSeed, sessionPinnedIds]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.search) count++;
    if (filters.examIds.length > 0) count++;
    if (filters.stageBucket !== 'all') count++;
    if (filters.stages.length > 0) count++;
    if (filters.subjects.length > 0) count++;
    if (filters.topics.length > 0) count++;
    if (filters.syllabusUnitIds.length > 0) count++;
    if (filters.clauseSearch) count++;
    if (filters.sourceIds.length > 0) count++;
    if (filters.yearFrom !== YEAR_MIN || filters.yearTo !== YEAR_MAX) count++;
    if (filters.keyStatuses.length > 0) count++;
    if (filters.weightages.length > 0) count++;
    if (filters.progressFilter !== 'all') count++;
    if (filters.repeatedOnly) count++;
    if (filters.mcqsOnly) count++;
    return count;
  }, [filters]);

  const visibleQuestions = useMemo(
    () => filteredQuestions.slice(0, visibleCount),
    [filteredQuestions, visibleCount]
  );

  const selectedIndex = useMemo(() => {
    if (!selectedQuestionId) return -1;
    return filteredQuestions.findIndex((q) => q.id === selectedQuestionId);
  }, [filteredQuestions, selectedQuestionId]);

  const selectedQuestion = useMemo(
    () =>
      selectedIndex >= 0
        ? filteredQuestions[selectedIndex]
        : questions.find((q) => q.id === selectedQuestionId) || null,
    [filteredQuestions, selectedIndex, questions, selectedQuestionId]
  );

  function updateFilter(key, value) {
    if (key === 'progressFilter') {
      setSessionPinnedIds(new Set());
    }
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      // Cascade resets: changing parent facet clears invalid child selections
      if (key === 'examIds' || key === 'stageBucket') {
        next.stages = [];
        next.subjects = [];
        next.topics = [];
        next.syllabusUnitIds = [];
        next.sourceIds = [];
      } else if (key === 'stages') {
        next.subjects = [];
        next.topics = [];
        next.syllabusUnitIds = [];
      } else if (key === 'subjects') {
        next.topics = [];
        next.syllabusUnitIds = [];
      }
      return next;
    });
    setVisibleCount(PAGE_SIZE);
  }

  function toggleExamChip(examId) {
    setFilters((prev) => {
      const set = new Set(prev.examIds || []);
      if (set.has(examId)) set.delete(examId);
      else set.add(examId);
      return {
        ...prev,
        examIds: Array.from(set),
        stages: [],
        subjects: [],
        syllabusUnitIds: [],
        sourceIds: [],
      };
    });
    setVisibleCount(PAGE_SIZE);
  }

  function resetFilters() {
    setSessionPinnedIds(new Set());
    setFilters(DEFAULT_FILTERS);
    setVisibleCount(PAGE_SIZE);
  }

  function toggleReveal(qId) {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(qId)) next.delete(qId);
      else next.add(qId);
      return next;
    });
  }

  const wrongCount = useMemo(
    () => Object.values(progress?.attempts || {}).filter((a) => a?.isCorrect === false).length,
    [progress?.attempts]
  );

  const displayedQuestions = useMemo(() => {
    if (!mockState) return visibleQuestions;
    const byId = new Map(questions.map((q) => [q.id, q]));
    return mockState.ids.map((id) => byId.get(id)).filter(Boolean);
  }, [mockState, visibleQuestions, questions]);

  useEffect(() => {
    if (!mockState) return undefined;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((mockState.endsAt - Date.now()) / 1000));
      setMockSecondsLeft(rem);
      if (rem <= 0) {
        finishMiniMock();
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mockState?.id]);

  function startMiniMock(size = 15) {
    const mcqPool = filteredQuestions.filter(
      (q) => hasSelectableMcqOptions(q) && q.keyStatus !== 'deleted_by_appsc'
    );
    const chosen = mcqPool.slice(0, size);
    if (chosen.length === 0) return;
    const durationSec = chosen.length * 60;
    const examLabel =
      filters.examIds.length === 1 ? getExamShortName(filters.examIds[0]) : 'Mixed APPSC';
    setMockResult(null);
    setRevealedIds(new Set());
    setMockSecondsLeft(durationSec);
    setMockState({
      id: `mock_${Date.now()}`,
      title: `${examLabel} ${chosen.length}Q Timed Mock`,
      examId: filters.examIds[0] || 'all',
      ids: chosen.map((q) => q.id),
      responses: {},
      durationSec,
      startedAt: Date.now(),
      endsAt: Date.now() + durationSec * 1000,
    });
  }

  function finishMiniMock() {
    if (!mockState) return;
    const byId = new Map(questions.map((q) => [q.id, q]));
    let correct = 0;
    let wrong = 0;
    let skipped = 0;
    const wrongIds = [];
    for (const qId of mockState.ids) {
      const q = byId.get(qId);
      const selected = mockState.responses[qId];
      if (!selected) {
        skipped++;
        continue;
      }
      const officialAnswers = getAcceptedAnswerLetters(q?.finalAnswer);
      const ok = officialAnswers.length ? officialAnswers.includes(selected) : null;
      onRecordAttempt?.(qId, selected, ok);
      if (ok === true) correct++;
      else if (ok === false) {
        wrong++;
        wrongIds.push(qId);
      }
    }
    const elapsedSec = Math.max(1, Math.round((Date.now() - mockState.startedAt) / 1000));
    const netScore = Number((correct - wrong / 3).toFixed(2));
    const summary = {
      id: mockState.id,
      title: mockState.title,
      examId: mockState.examId,
      total: mockState.ids.length,
      correct,
      wrong,
      skipped,
      netScore,
      durationSec: elapsedSec,
      wrongIds,
      at: Date.now(),
    };
    setMockResult(summary);
    setMockState(null);
    setPracticeMode(false);
    onSaveMockResult?.(summary);
  }

  function openQuestionInFlow(q) {
    if (!q) return;
    setSelectedQuestionId(q.id);
    onTrackLastSession?.({
      tab: 'explorer',
      questionId: q.id,
      label: `${getExamShortName(q.examId)} · ${q.subject || 'PYQ'}`,
      filters: {
        examIds: filters.examIds,
        stageBucket: filters.stageBucket,
        subjects: filters.subjects,
      },
      at: Date.now(),
    });
  }

  function handleOptionClick(q, optionText, index) {
    const chosen = getOptionLetter(optionText, index);
    if (mockState) {
      setMockState((prev) =>
        prev ? { ...prev, responses: { ...prev.responses, [q.id]: chosen } } : prev
      );
      return;
    }
    const officialAnswers = getAcceptedAnswerLetters(q.finalAnswer);
    const isCorrect =
      q.keyStatus === 'deleted_by_appsc' || officialAnswers.length === 0
        ? null
        : officialAnswers.includes(chosen);

    // Keep just-answered card visible under active filters (e.g. Unattempted / Mistakes) so user can inspect the right answer & explanation
    setSessionPinnedIds((prev) => new Set(prev).add(q.id));
    onRecordAttempt(q.id, chosen, isCorrect);
    setRevealedIds((prev) => {
      const next = new Set(prev);
      next.add(q.id);
      return next;
    });
  }

  const bookmarkSet = useMemo(() => new Set(progress.bookmarks), [progress.bookmarks]);
  const revisedSet = useMemo(() => new Set(progress.revised), [progress.revised]);

  return (
    <div>
      {/* Header & Practice Toggle */}
      <div className="section-header">
        <div>
          <h2 className="section-title">PYQ Explorer</h2>
          <p className="section-subtitle">
            Showing <strong>{filteredQuestions.length}</strong> of{' '}
            {questions.length} mapped APPSC PYQs (2011–2026)
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            className={`btn ${filters.repeatedOnly ? 'btn-accent' : ''}`}
            onClick={() => updateFilter('repeatedOnly', !filters.repeatedOnly)}
            title="Show questions asked more than once across APPSC exams/years"
          >
            <Repeat size={15} />
            Repeated Only
          </button>

          <button
            type="button"
            className={`btn ${filters.progressFilter === 'incorrect' ? 'btn-accent' : ''}`}
            onClick={() =>
              updateFilter(
                'progressFilter',
                filters.progressFilter === 'incorrect' ? 'all' : 'incorrect'
              )
            }
            title="Review and re-attempt questions you answered wrong"
          >
            <AlertCircle size={15} />
            Mistakes ({wrongCount})
          </button>

          {wrongCount > 0 && onClearWrongAttempts && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                if (
                  window.confirm(
                    `Reset all ${wrongCount} wrong attempts? Your bookmarks, micro-notes, revised flags & correct attempts will stay untouched.`
                  )
                ) {
                  setSessionPinnedIds(new Set());
                  onClearWrongAttempts();
                }
              }}
              title="Reset Mistakes count cleanly to 0 across devices"
            >
              <RotateCcw size={14} />
              Reset Mistakes
            </button>
          )}

          <button
            type="button"
            className={`btn ${filters.mcqsOnly ? 'btn-accent' : ''}`}
            onClick={() => updateFilter('mcqsOnly', !filters.mcqsOnly)}
            title="Show only 4-option MCQs (hides descriptive Mains prompts and commission answer-key-only items)"
          >
            MCQs Only
          </button>

          <button
            type="button"
            className={`btn ${filters.progressFilter === 'unattempted' ? 'btn-accent' : ''}`}
            onClick={() =>
              updateFilter(
                'progressFilter',
                filters.progressFilter === 'unattempted' ? 'all' : 'unattempted'
              )
            }
            title="Filter to fresh PYQs you have not attempted yet"
          >
            Unattempted
          </button>

          <button
            type="button"
            className={`btn ${practiceMode ? 'btn-primary' : ''}`}
            onClick={() => {
              setPracticeMode((m) => !m);
              setRevealedIds(new Set());
            }}
          >
            {practiceMode ? <EyeOff size={15} /> : <Eye size={15} />}
            {practiceMode ? 'Self-Test Mode: ON' : 'Hide Answers / Self-Test'}
          </button>

          <button
            type="button"
            className={`btn ${filtersOpen ? 'btn-accent' : ''}`}
            onClick={() => setFiltersOpen((o) => !o)}
          >
            <Filter size={15} />
            Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
            {filtersOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
        </div>
      </div>

      {/* Quick Top Bar: Search + Exam Pills */}
      <div className="card card-pad" style={{ marginBottom: 14 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 10,
            alignItems: 'center',
            marginBottom: 12,
          }}
        >
          <div style={{ position: 'relative', flex: '1 1 240px' }}>
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: 11,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="search"
              className="input"
              style={{ paddingLeft: 35 }}
              placeholder="Search question text, topic, explanation, chapter, or ID..."
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
            />
          </div>

          {activeFilterCount > 0 && (
            <button type="button" className="btn btn-sm" onClick={resetFilters}>
              <RotateCcw size={14} />
              Reset ({activeFilterCount})
            </button>
          )}
        </div>

        {/* Exam Quick Tabs (Multi-Select) */}
        <div className="tabs-scroll" style={{ marginBottom: 8 }}>
          <button
            type="button"
            className={`tab-btn ${filters.examIds.length === 0 ? 'active' : ''}`}
            onClick={() => updateFilter('examIds', [])}
          >
            All Exams ({questions.length})
          </button>
          {EXAMS.map((ex) => {
            const active = filters.examIds.includes(ex.id);
            return (
              <button
                key={ex.id}
                type="button"
                className={`tab-btn ${active ? 'active' : ''}`}
                onClick={() => toggleExamChip(ex.id)}
                title="Click to toggle exam (multi-select supported)"
              >
                {active ? '✓ ' : ''}
                {ex.shortName}
              </button>
            );
          })}
        </div>

        {/* Prelims / Screening vs Mains / Core Segregation + Flow Order Controls */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            marginBottom: 10,
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            <span className="xs muted" style={{ fontWeight: 700, marginRight: 2 }}>
              Stage Tier:
            </span>
            {[
              { id: 'all', label: `All Stages (${stageBucketCounts.all})` },
              { id: 'prelims', label: `Prelims / Screening / Paper-I (${stageBucketCounts.prelims})` },
              { id: 'mains', label: `Mains / Core Papers II–V (${stageBucketCounts.mains})` },
            ].map((b) => (
              <button
                key={b.id}
                type="button"
                className={`btn btn-sm ${filters.stageBucket === b.id ? 'btn-primary' : ''}`}
                style={{ fontSize: '0.76rem', padding: '4px 10px' }}
                onClick={() => updateFilter('stageBucket', b.id)}
              >
                {b.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            <span className="xs muted" style={{ fontWeight: 700 }}>
              Order:
            </span>
            <button
              type="button"
              className={`btn btn-sm ${sortMode === 'subject_topic' ? 'btn-primary' : ''}`}
              style={{ fontSize: '0.75rem', padding: '4px 9px' }}
              onClick={() => setSortMode('subject_topic')}
              title="Group consecutively by Subject and Topic so you cover one topic at a time"
            >
              Subject &rarr; Topic
            </button>
            <button
              type="button"
              className={`btn btn-sm ${sortMode === 'shuffle' ? 'btn-primary' : ''}`}
              style={{ fontSize: '0.75rem', padding: '4px 9px' }}
              onClick={() => {
                setSortMode('shuffle');
                setShuffleSeed((s) => s + 1);
              }}
              title="Shuffle questions across multiple Prelims papers & years"
            >
              <Shuffle size={12} />
              {sortMode === 'shuffle' ? 'Reshuffle Papers' : 'Shuffle Papers'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${sortMode === 'newest' ? 'btn-primary' : ''}`}
              style={{ fontSize: '0.75rem', padding: '4px 9px' }}
              onClick={() => setSortMode('newest')}
            >
              Newest Year
            </button>
            {filteredQuestions.length > 0 && !mockState && (
              <>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ fontSize: '0.75rem', padding: '4px 10px' }}
                  onClick={() => startMiniMock(15)}
                  title="Start a 15-question timed sprint with APPSC -1/3 negative marking"
                >
                  <Clock size={12} />
                  15Q Timed Mock
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-accent"
                  style={{ fontSize: '0.75rem', padding: '4px 10px' }}
                  onClick={() => openQuestionInFlow(filteredQuestions[0])}
                  title="Open Question-by-Question Guided Study Flow (with Prev / Next)"
                >
                  <Play size={12} />
                  Start Q-by-Q Flow (Q1)
                </button>
              </>
            )}
          </div>
        </div>

        {/* Quick Paper Pills when selected exam + stage tier splits into 2+ papers (e.g. Group-I Prelims Paper-I vs Paper-II) */}
        {filters.examIds.length === 1 &&
          filters.stageBucket !== 'all' &&
          stageOptions.length >= 2 && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 6,
                marginBottom: 10,
                padding: '7px 10px',
                borderRadius: 8,
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border)',
              }}
            >
              <span className="xs muted" style={{ fontWeight: 700, marginRight: 2 }}>
                Papers ({stageOptions.length}):
              </span>
              <button
                type="button"
                className={`btn btn-sm ${filters.stages.length === 0 ? 'btn-primary' : ''}`}
                style={{ fontSize: '0.75rem', padding: '3px 9px' }}
                onClick={() => updateFilter('stages', [])}
              >
                All Papers ({stageBucketScopedQuestions.length})
              </button>
              {stageOptions.map((opt) => {
                const isSelected = filters.stages.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    className={`btn btn-sm ${isSelected ? 'btn-primary' : ''}`}
                    style={{ fontSize: '0.75rem', padding: '3px 9px' }}
                    onClick={() => updateFilter('stages', isSelected ? [] : [opt.value])}
                  >
                    {opt.label} ({opt.count})
                  </button>
                );
              })}
            </div>
          )}

        {filters.examIds.length > 0 && (
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={filters.includeOverlap}
              onChange={(e) => updateFilter('includeOverlap', e.target.checked)}
            />
            <span>
              Include overlapping syllabus PYQs from other exams (
              <span className="mono xs">examCrossRefs</span> &amp;{' '}
              <span className="mono xs">relatedUnitIds</span>)
            </span>
          </label>
        )}

        {/* Collapsible Cascading Multi-Select Facet Drawer */}
        {filtersOpen && (
          <div
            style={{
              marginTop: 14,
              paddingTop: 14,
              borderTop: '1px solid var(--border)',
            }}
          >
            <div className="filter-grid">
              <MultiSelectFilter
                label={`Exams (${EXAMS.length})`}
                options={EXAMS.map((ex) => ({ value: ex.id, label: ex.shortName }))}
                selected={filters.examIds}
                onChange={(vals) => updateFilter('examIds', vals)}
                placeholder="All Exams"
              />

              <MultiSelectFilter
                label={`Paper / Specific Stage (${stageOptions.length})`}
                options={stageOptions}
                selected={filters.stages}
                onChange={(vals) => updateFilter('stages', vals)}
                placeholder="All Stages"
              />

              <MultiSelectFilter
                label={`Subjects (${subjectOptions.length} matching)`}
                options={subjectOptions}
                selected={filters.subjects}
                onChange={(vals) => updateFilter('subjects', vals)}
                placeholder="All Subjects"
              />

              <MultiSelectFilter
                label={`Sub-Topics (${topicOptions.length})`}
                options={topicOptions}
                selected={filters.topics}
                onChange={(vals) => updateFilter('topics', vals)}
                placeholder="All Sub-Topics"
              />

              <MultiSelectFilter
                label={`2026 Syllabus Units (${availableUnits.length})`}
                options={availableUnits}
                selected={filters.syllabusUnitIds}
                onChange={(vals) => updateFilter('syllabusUnitIds', vals)}
                placeholder="All Syllabus Units"
              />

              <div>
                <label className="field-label">
                  Syllabus Clause Keyword (detailedPoints)
                </label>
                <input
                  type="search"
                  className="input"
                  placeholder="e.g. Polavaram, Art 356, SCADA..."
                  value={filters.clauseSearch}
                  onChange={(e) => updateFilter('clauseSearch', e.target.value)}
                />
              </div>

              <MultiSelectFilter
                label={`Sources / Textbooks (${sourceOptions.length})`}
                options={sourceOptions}
                selected={filters.sourceIds}
                onChange={(vals) => updateFilter('sourceIds', vals)}
                placeholder="All Sources"
              />

              <div>
                <label className="field-label">Year Range (2011–2026)</label>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <select
                    className="select"
                    value={filters.yearFrom}
                    onChange={(e) =>
                      updateFilter('yearFrom', Number(e.target.value))
                    }
                  >
                    {yearsList.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                  <span className="muted small">to</span>
                  <select
                    className="select"
                    value={filters.yearTo}
                    onChange={(e) =>
                      updateFilter('yearTo', Number(e.target.value))
                    }
                  >
                    {yearsList.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <MultiSelectFilter
                label="Official Key Status"
                options={Object.entries(KEY_STATUS_META).map(([k, meta]) => ({
                  value: k,
                  label: meta.label,
                }))}
                selected={filters.keyStatuses}
                onChange={(vals) => updateFilter('keyStatuses', vals)}
                placeholder="All Key Statuses"
              />

              <div>
                <label className="field-label">Weightage &amp; Progress</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <MultiSelectFilter
                    options={[
                      { value: 'high', label: 'High Weightage' },
                      { value: 'medium', label: 'Medium' },
                      { value: 'standard', label: 'Standard' },
                    ]}
                    selected={filters.weightages}
                    onChange={(vals) => updateFilter('weightages', vals)}
                    placeholder="Weightages"
                  />
                  <select
                    className="select"
                    value={filters.progressFilter}
                    onChange={(e) =>
                      updateFilter('progressFilter', e.target.value)
                    }
                  >
                    <option value="all">All Status</option>
                    <option value="unattempted">Unattempted Only</option>
                    <option value="incorrect">Wrongly Answered (Mistakes)</option>
                    <option value="bookmarked">Bookmarked</option>
                    <option value="noted">Has My Micro-Note</option>
                    <option value="revised">Revised</option>
                    <option value="unrevised">Unrevised</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Timed Mini-Mock Running Banner */}
      {mockState && (
        <div
          className="card card-pad"
          style={{
            marginBottom: 14,
            borderColor: 'var(--primary)',
            background: 'var(--primary-soft)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.96rem', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Clock size={16} />
              {mockState.title} &middot;{' '}
              <span className="mono">
                {String(Math.floor(mockSecondsLeft / 60)).padStart(2, '0')}:
                {String(mockSecondsLeft % 60).padStart(2, '0')}
              </span>
            </div>
            <div className="xs muted">
              Answered: {Object.keys(mockState.responses).length} / {mockState.ids.length} &middot; Negative Marking: -1/3 per wrong answer
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-sm btn-primary" onClick={finishMiniMock}>
              Finish &amp; Score Mock
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setMockState(null)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Finished Mini-Mock Scorecard Banner */}
      {mockResult && !mockState && (
        <div
          className="card card-pad"
          style={{
            marginBottom: 14,
            borderColor: 'var(--success)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>
              {mockResult.title} Completed &mdash; Net Score: {mockResult.netScore} / {mockResult.total}
            </div>
            <div className="xs muted">
              Right (+1): <strong>{mockResult.correct}</strong> &middot; Wrong (-1/3):{' '}
              <strong>{mockResult.wrong}</strong> &middot; Skipped: <strong>{mockResult.skipped}</strong> &middot; Time:{' '}
              {Math.max(1, Math.round(mockResult.durationSec / 60))}m
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {mockResult.wrong > 0 && (
              <button
                type="button"
                className="btn btn-sm btn-accent"
                onClick={() => {
                  setMockResult(null);
                  updateFilter('progressFilter', 'incorrect');
                }}
              >
                <AlertCircle size={13} />
                Fix Wrong Mistakes ({mockResult.wrong})
              </button>
            )}
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setMockResult(null)}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {displayedQuestions.length === 0 ? (
        <div className="card card-pad" style={{ textAlign: 'center', padding: 36 }}>
          <BookOpen
            size={30}
            style={{ color: 'var(--text-muted)', marginBottom: 8 }}
          />
          <h3 style={{ margin: '0 0 6px' }}>No Matching Questions</h3>
          <p className="muted small" style={{ margin: '0 0 14px' }}>
            {questions.length === 0
              ? 'Your decrypted vault currently has 0 questions in data/questions.json.'
              : 'Try broadening your filters, enabling cross-exam overlap, or clearing search terms.'}
          </p>
          {activeFilterCount > 0 && (
            <button type="button" className="btn btn-primary" onClick={resetFilters}>
              Clear All Filters
            </button>
          )}
        </div>
      ) : (
        <div className="question-list">
          {displayedQuestions.map((q) => {
            const isBookmarked = bookmarkSet.has(q.id);
            const isRevised = revisedSet.has(q.id);
            const hasNote = Boolean(progress.notes?.[q.id]?.text?.trim());
            const isCrossOverlap =
              filters.examIds.length > 0 && !filters.examIds.includes(q.examId);
            const keyMeta =
              KEY_STATUS_META[q.keyStatus] || KEY_STATUS_META.verified_final_key;
            const weightMeta =
              WEIGHTAGE_META[q.weightage] || WEIGHTAGE_META.standard;
            const attempt = mockState
              ? mockState.responses[q.id]
                ? { selected: mockState.responses[q.id] }
                : null
              : progress.attempts?.[q.id];
            const showAnswer = !mockState && (!practiceMode || revealedIds.has(q.id));
            const officialAnswers = getAcceptedAnswerLetters(q.finalAnswer);
            const appearanceTip = formatQuestionAppearanceTooltip(q);

            return (
              <article key={q.id} className="card question-card">
                {/* Metadata Badges */}
                <div className="q-meta-row">
                  <span className="badge badge-primary" title={appearanceTip} style={{ cursor: 'help' }}>
                    {getExamShortName(q.examId)}
                  </span>
                  <span className="badge" title={appearanceTip} style={{ cursor: 'help' }}>
                    {q.year} &middot; {getCanonicalPaperLabel(q)}
                    {q.questionNumber ? ` #${q.questionNumber}` : ''}
                  </span>
                  {q.subject && <span className="badge">{q.subject}</span>}
                  {hasNote && (
                    <span className="badge badge-info" title={progress.notes[q.id].text}>
                      <FileText size={11} />
                      My Note
                    </span>
                  )}
                  {q.weightage === 'high' && (
                    <span className="badge badge-warning">
                      <Sparkles size={11} />
                      High Yield
                    </span>
                  )}
                  {q.weightage === 'medium' && (
                    <span className="badge badge-info">Medium Yield</span>
                  )}
                  {q.keyStatus === 'deleted_by_appsc' ? (
                    <span className="badge badge-warning">
                      <AlertTriangle size={11} />
                      Deleted by APPSC
                    </span>
                  ) : (
                    <span
                      className={`badge ${keyMeta.tone === 'success'
                        ? 'badge-success'
                        : keyMeta.tone === 'info'
                          ? 'badge-info'
                          : ''
                        }`}
                    >
                      {keyMeta.shortLabel}
                    </span>
                  )}
                  {isCrossOverlap && (
                    <span className="badge badge-info" title={appearanceTip} style={{ cursor: 'help' }}>
                      <GitBranch size={11} />
                      Overlap for{' '}
                      {(filters.examIds || []).map((id) => getExamShortName(id)).join(', ')}
                    </span>
                  )}
                  {(Number(q.repeatedCount) >= 2 || (Array.isArray(q.repeatedAppearances) && q.repeatedAppearances.length >= 2)) && (
                    <span
                      className="badge badge-accent"
                      title={appearanceTip}
                      style={{
                        cursor: 'help',
                        background: 'rgba(217, 119, 6, 0.16)',
                        color: '#b45309',
                        borderColor: 'rgba(217, 119, 6, 0.38)',
                        fontWeight: 700,
                      }}
                    >
                      <Repeat size={11} />
                      Repeated &times;{q.repeatedCount || q.repeatedAppearances?.length}:{' '}
                      {(q.repeatedAppearances || []).map((a) => a.label).join(' · ')}
                    </span>
                  )}
                </div>

                {/* Stem */}
                <p className="q-stem">{q.questionText}</p>

                {/* Options (MCQ) or Key-Only / Descriptive Notice */}
                {hasSelectableMcqOptions(q) ? (
                  <div className="options-grid">
                    {q.options.map((opt, idx) => {
                      const letter = getOptionLetter(opt, idx);
                      const isOfficial =
                        showAnswer &&
                        q.keyStatus !== 'deleted_by_appsc' &&
                        officialAnswers.includes(letter);
                      const isAttemptedThis = attempt?.selected === letter;
                      const isWrongAttempt =
                        showAnswer &&
                        isAttemptedThis &&
                        q.keyStatus !== 'deleted_by_appsc' &&
                        officialAnswers.length > 0 &&
                        !officialAnswers.includes(letter);

                      let cls = 'option-btn';
                      if (isOfficial) cls += ' opt-correct';
                      else if (isWrongAttempt) cls += ' opt-wrong';
                      else if (isAttemptedThis) cls += ' opt-selected';

                      return (
                        <button
                          key={idx}
                          type="button"
                          className={cls}
                          onClick={() => handleOptionClick(q, opt, idx)}
                          style={{ cursor: 'pointer' }}
                        >
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div
                    className="xs muted"
                    style={{
                      marginBottom: 10,
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: 'var(--bg-subtle)',
                      border: '1px dashed var(--border)',
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <span>
                      {q.questionType === 'descriptive' || q.keyStatus === 'descriptive_mains'
                        ? 'Descriptive Mains prompt (no A/B/C/D options) — inspect the Model Answer Framework below.'
                        : q.keyStatus === 'deleted_by_appsc'
                          ? 'Question deleted in the APPSC Final Key; no answer choices are shown.'
                          : 'Full option choices are not available in this record; the recorded answer and reference are shown below.'}
                    </span>
                    {q.finalAnswer && q.keyStatus !== 'deleted_by_appsc' && (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className={`btn btn-sm ${attempt?.isCorrect === true ? 'btn-primary' : ''}`}
                          style={attempt?.isCorrect === true ? { background: 'var(--success)', borderColor: 'var(--success)' } : {}}
                          onClick={() => {
                            setSessionPinnedIds((prev) => new Set(prev).add(q.id));
                            onRecordAttempt(q.id, q.finalAnswer, true);
                            setRevealedIds((prev) => new Set(prev).add(q.id));
                          }}
                        >
                          I Recalled Right ✓
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${attempt?.isCorrect === false ? 'btn-accent' : ''}`}
                          onClick={() => {
                            setSessionPinnedIds((prev) => new Set(prev).add(q.id));
                            onRecordAttempt(q.id, 'Missed', false);
                            setRevealedIds((prev) => new Set(prev).add(q.id));
                          }}
                        >
                          Missed It ✗
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Answer & Authoritative Explanation */}
                {showAnswer ? (
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: 8,
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border)',
                      marginBottom: 10,
                      fontSize: '0.86rem',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: 8,
                        marginBottom: 4,
                      }}
                    >
                      {q.keyStatus === 'deleted_by_appsc' ? (
                        <span className="badge badge-warning">
                          <AlertTriangle size={12} />
                          Question Deleted in Official Final Key
                        </span>
                      ) : q.questionType === 'descriptive' || q.keyStatus === 'descriptive_mains' ? (
                        <span className="badge badge-info">
                          <CheckCircle2 size={12} />
                          Model Descriptive Answer Framework
                        </span>
                      ) : q.finalAnswer ? (
                        <span className="badge badge-success">
                          <CheckCircle2 size={12} />
                          Official Key: {q.finalAnswer}
                        </span>
                      ) : null}

                      {q.subject && (
                        <span className="badge badge-info">
                          Topic: {q.subject}
                          {q.topic && q.topic !== q.subject ? ` · ${q.topic}` : ''}
                        </span>
                      )}
                      <span className="badge">
                        Picked from: {getExamShortName(q.examId)} {q.year}
                        {q.stage ? ` (${q.stage})` : ''}
                        {q.pdfOrigin ? ` · ${q.pdfOrigin}` : ''}
                      </span>
                    </div>

                    {q.answerExplanation && (
                      <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.62 }}>
                        <strong style={{ color: 'var(--text)' }}>Quick Explanation: </strong>
                        {q.answerExplanation}
                      </p>
                    )}

                    <OptionExplanations question={q} />
                    {showAnswer && <OptionsSource question={q} />}

                    {(() => {
                      const srcObj = sourceById.get(q.sourceId);
                      const chapText = q.sourceChapter || srcObj?.chapters?.[0] || '';
                      const cardRef = resolveReferenceUrls(
                        srcObj || { id: q.sourceId, title: q.sourceTitle, url: q.sourceUrl },
                        driveConfig,
                        q.sourceUrl,
                        chapText
                      );
                      const bookName = q.sourceTitle || srcObj?.title;
                      if (!bookName && !cardRef.primaryUrl) return null;
                      return (
                        <div
                          className="xs muted"
                          style={{
                            marginTop: 7,
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: 10,
                            alignItems: 'center',
                          }}
                        >
                          <span>
                            <strong>Book / Paperback Chapter:</strong> {bookName}
                            {chapText ? ` — ${chapText}` : ''}
                            {srcObj?.authorOrBody ? ` (${srcObj.authorOrBody})` : ''}
                          </span>
                          {cardRef.primaryUrl && (
                            <a
                              href={cardRef.primaryUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 3,
                                ...(cardRef.isDrivePrimary
                                  ? { color: 'var(--success)', fontWeight: 600 }
                                  : {}),
                              }}
                            >
                              {cardRef.isDrivePrimary ? cardRef.primaryLabel : 'Reference'}{' '}
                              <ExternalLink size={11} />
                            </a>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <div style={{ marginBottom: 10 }}>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => toggleReveal(q.id)}
                    >
                      <Eye size={14} />
                      Reveal Official Key &amp; Explanation
                    </button>
                  </div>
                )}

                {/* Card Footer Actions */}
                <div className="q-footer">
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${isBookmarked ? 'btn-accent' : ''}`}
                      onClick={() => onToggleBookmark(q.id)}
                    >
                      <Bookmark
                        size={14}
                        fill={isBookmarked ? 'currentColor' : 'none'}
                      />
                      {isBookmarked ? 'Bookmarked' : 'Bookmark'}
                    </button>

                    <button
                      type="button"
                      className={`btn btn-sm ${isRevised ? 'btn-primary' : ''}`}
                      onClick={() => onToggleRevised(q.id)}
                    >
                      <CheckCircle2 size={14} />
                      {isRevised ? 'Revised' : 'Mark Revised'}
                    </button>

                    {userRole === 'admin' && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => onEditQuestion(q)}
                      >
                        <Edit3 size={14} />
                        Edit
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => openQuestionInFlow(q)}
                    style={{ color: 'var(--primary)', fontWeight: 600 }}
                  >
                    Syllabus &amp; Source Details
                    <ArrowRight size={14} />
                  </button>
                </div>
              </article>
            );
          })}

          {!mockState && visibleCount < filteredQuestions.length && (
            <div style={{ textAlign: 'center', padding: '10px 0' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
              >
                Load More ({filteredQuestions.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </div>
      )}

      {/* Question Detail Drawer (Guided Prev / Next Flow) */}
      {selectedQuestion && (
        <QuestionDetailDrawer
          question={selectedQuestion}
          currentIndex={selectedIndex}
          totalCount={filteredQuestions.length}
          isRevised={revisedSet.has(selectedQuestion.id)}
          srsEntry={progress?.srs?.[selectedQuestion.id] || null}
          onRateRecall={(rating) => onRateRecall?.(selectedQuestion.id, rating)}
          isBookmarked={bookmarkSet.has(selectedQuestion.id)}
          noteText={progress.notes?.[selectedQuestion.id]?.text || ''}
          onSaveNote={(txt) => onSaveNote?.(selectedQuestion.id, txt)}
          unit={unitById.get(selectedQuestion.syllabusUnitId)}
          source={sourceById.get(selectedQuestion.sourceId)}
          driveConfig={driveConfig}
          clauseHighlight={filters.clauseSearch}
          userRole={userRole}
          onClose={() => setSelectedQuestionId(null)}
          onPrev={() => {
            if (selectedIndex > 0) {
              openQuestionInFlow(filteredQuestions[selectedIndex - 1]);
            }
          }}
          onNext={() => {
            if (selectedIndex >= 0 && selectedIndex + 1 < filteredQuestions.length) {
              openQuestionInFlow(filteredQuestions[selectedIndex + 1]);
            }
          }}
          onMarkRevisedAndNext={() => {
            if (!revisedSet.has(selectedQuestion.id)) {
              onToggleRevised(selectedQuestion.id);
            }
            if (selectedIndex >= 0 && selectedIndex + 1 < filteredQuestions.length) {
              openQuestionInFlow(filteredQuestions[selectedIndex + 1]);
            }
          }}
          onToggleBookmark={() => onToggleBookmark(selectedQuestion.id)}
          onJumpToSyllabusUnit={(examId, unitId) => {
            setSelectedQuestionId(null);
            onJumpToSyllabusUnit(examId, unitId);
          }}
          onJumpToSource={(sourceId) => {
            setSelectedQuestionId(null);
            onJumpToSource(sourceId);
          }}
          onFilterByUnit={(unitId) => {
            setSelectedQuestionId(null);
            updateFilter('syllabusUnitIds', [unitId]);
          }}
          onEditQuestion={(q) => {
            setSelectedQuestionId(null);
            onEditQuestion(q);
          }}
        />
      )}
    </div>
  );
}

function QuestionDetailDrawer({
  question: q,
  currentIndex = -1,
  totalCount = 0,
  isRevised = false,
  srsEntry = null,
  onRateRecall,
  isBookmarked = false,
  noteText = '',
  onSaveNote,
  unit,
  source,
  driveConfig = {},
  userRole,
  onClose,
  onPrev,
  onNext,
  onMarkRevisedAndNext,
  onToggleBookmark,
  onJumpToSyllabusUnit,
  onJumpToSource,
  onFilterByUnit,
  onEditQuestion,
}) {
  const [draftNote, setDraftNote] = useState(noteText);
  const [noteSaved, setNoteSaved] = useState(false);

  useEffect(() => {
    setDraftNote(noteText || '');
    setNoteSaved(false);
  }, [q.id, noteText]);
  useEffect(() => {
    function handleKey(e) {
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === 'ArrowLeft' && currentIndex > 0) onPrev?.();
      else if (e.key === 'ArrowRight' && currentIndex >= 0 && currentIndex + 1 < totalCount) onNext?.();
      else if (e.key === 'Escape') onClose?.();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [currentIndex, totalCount, onPrev, onNext, onClose]);

  const keyMeta =
    KEY_STATUS_META[q.keyStatus] || KEY_STATUS_META.verified_final_key;
  const officialAnswers = getAcceptedAnswerLetters(q.finalAnswer);
  const resolvedRef = resolveReferenceUrls(
    source || { id: q.sourceId, title: q.sourceTitle, url: q.sourceUrl },
    driveConfig,
    q.sourceUrl,
    q.sourceChapter || source?.chapters?.[0] || ''
  );
  const resolvedUrl = resolvedRef.primaryUrl;

  return (
    <div
      className="drawer-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="drawer-panel" role="dialog" aria-modal="true">
        <div className="drawer-header">
          <div style={{ minWidth: 0 }}>
            <div className="xs muted mono">
              {currentIndex >= 0 ? `Q ${currentIndex + 1} / ${totalCount} · ` : ''}
              {q.subject || 'General'}
              {q.topic ? ` → ${q.topic}` : ''}
            </div>
            <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>
              {q.examName || getExamShortName(q.examId)} &middot; {q.year} &middot;{' '}
              <span className="xs mono muted">{q.id}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {userRole === 'admin' && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onEditQuestion(q)}
              >
                <Edit3 size={14} />
                Edit
              </button>
            )}
            <button
              type="button"
              className="btn btn-icon"
              onClick={onClose}
              aria-label="Close details"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="drawer-body">
          {/* Paper & Status */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <span className="badge badge-primary" title={formatQuestionAppearanceTooltip(q)} style={{ cursor: 'help' }}>
              {q.year ? `${getExamShortName(q.examId)} (${q.year}) · ${q.stage}` : q.stage}
            </span>
            {q.paper && <span className="badge" title={formatQuestionAppearanceTooltip(q)} style={{ cursor: 'help' }}>{q.paper}</span>}
            {q.notificationNo && (
              <span className="badge">Notif: {q.notificationNo}</span>
            )}
            {q.keyStatus === 'deleted_by_appsc' ? (
              <span className="badge badge-warning">
                <AlertTriangle size={12} />
                Deleted by APPSC
              </span>
            ) : (
              <span className="badge badge-success">{keyMeta.label}</span>
            )}
            {Number(q.repeatedCount) >= 2 && (
              <span
                className="badge"
                title={formatQuestionAppearanceTooltip(q)}
                style={{
                  cursor: 'help',
                  background: 'rgba(217, 119, 6, 0.16)',
                  color: '#b45309',
                  borderColor: 'rgba(217, 119, 6, 0.38)',
                  fontWeight: 700,
                }}
              >
                <Repeat size={12} />
                Repeated &times;{q.repeatedCount} Across Exams
              </span>
            )}
          </div>

          {Array.isArray(q.repeatedAppearances) && q.repeatedAppearances.length >= 2 && (
            <div className="card card-pad" style={{ background: 'rgba(217, 119, 6, 0.08)', borderColor: 'rgba(217, 119, 6, 0.3)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, marginBottom: 8, color: '#b45309' }}>
                <Repeat size={15} />
                Repeated PYQ — Exams Where This Question Appeared ({q.repeatedAppearances.length})
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {q.repeatedAppearances.map((app, i) => (
                  <span key={i} className="badge badge-warning">
                    {app.label}{app.paper ? ` · ${app.paper}` : ''}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Question & Options */}
          <div>
            <p className="q-stem" style={{ fontSize: '1rem' }}>
              {q.questionText}
            </p>
            {hasSelectableMcqOptions(q) && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {q.options.map((opt, idx) => {
                  const letter = getOptionLetter(opt, idx);
                  const isCorrect =
                    q.keyStatus !== 'deleted_by_appsc' &&
                    officialAnswers.includes(letter);
                  return (
                    <div
                      key={idx}
                      className={`option-btn ${isCorrect ? 'opt-correct' : ''}`}
                      style={{ cursor: 'default' }}
                    >
                      {opt}
                    </div>
                  );
                })}
              </div>
            )}
            <OptionExplanations question={q} />
            <OptionsSource question={q} />
          </div>

          {/* Official Answer & Explanation */}
          <div
            className="card card-pad"
            style={{ background: 'var(--bg-subtle)' }}
          >
            <div style={{ fontWeight: 700, marginBottom: 6, fontSize: '0.9rem' }}>
              {q.keyStatus === 'deleted_by_appsc'
                ? 'Official Key Notice: Deleted Question'
                : `Final Official Key: ${q.finalAnswer || 'Descriptive / N/A'}`}
            </div>
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              {q.answerExplanation || 'No explanation recorded yet.'}
            </p>
          </div>

          {/* Personal Micro-Note (Synced to Google Sheets) */}
          <div className="card card-pad" style={{ borderColor: 'var(--info)' }}>
            <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
              <FileText size={15} style={{ color: 'var(--info)' }} />
              My 1-Line Memory Hook / Quick Note
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <input
                type="text"
                className="input"
                style={{ flex: '1 1 220px', fontSize: '0.83rem' }}
                placeholder="Save Article, Amendment, Formula or date mnemonic..."
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => {
                  onSaveNote?.(draftNote.trim());
                  setNoteSaved(true);
                  setTimeout(() => setNoteSaved(false), 1500);
                }}
              >
                <Save size={13} />
                {noteSaved ? 'Saved ✓' : 'Save Note'}
              </button>
            </div>
          </div>

          {/* Mapped 2026 Syllabus Unit */}
          <div className="card card-pad">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                marginBottom: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                <Layers size={16} style={{ color: 'var(--primary)' }} />
                Mapped 2026 Syllabus Unit
              </div>
              {q.syllabusUnitId && (
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onFilterByUnit(q.syllabusUnitId)}
                  >
                    Similar PYQs
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() =>
                      onJumpToSyllabusUnit(unit?.examId || q.examId, q.syllabusUnitId)
                    }
                  >
                    Open in Syllabus
                  </button>
                </div>
              )}
            </div>

            <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: 4 }}>
              {q.syllabusUnitTitle || unit?.title || 'Unmapped Unit'}
            </div>
            {q.topic && (
              <div className="xs muted" style={{ marginBottom: 6 }}>
                Topic: {q.topic} &middot; Subject: {q.subject}
              </div>
            )}

            {unit?.detailedPoints?.length > 0 ? (
              <ul className="unit-points">
                {unit.detailedPoints.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            ) : unit?.fullText ? (
              <p className="small muted" style={{ margin: '6px 0 0' }}>
                {unit.fullText}
              </p>
            ) : null}
          </div>

          {/* Mapped Authoritative Source */}
          <div className="card card-pad">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                marginBottom: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                <BookOpen size={16} style={{ color: 'var(--primary)' }} />
                Authoritative Source &amp; Origin
              </div>
              {q.sourceId && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onJumpToSource(q.sourceId)}
                >
                  Open Source Card
                </button>
              )}
            </div>

            <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>
              {q.sourceTitle || source?.title || 'Standard Reference'}
              {source?.authorOrBody ? (
                <span className="xs muted" style={{ fontWeight: 400 }}>
                  {' '}({source.authorOrBody})
                </span>
              ) : null}
            </div>
            {(q.sourceChapter || source?.chapters?.[0]) && (
              <div className="small" style={{ marginTop: 4, color: 'var(--text-secondary)' }}>
                <strong>Paperback Chapter / Act Section to Read:</strong>{' '}
                {q.sourceChapter || source.chapters[0]}
              </div>
            )}
            {Array.isArray(source?.chapters) && source.chapters.length > 0 && (
              <div
                style={{
                  marginTop: 6,
                  padding: '6px 9px',
                  borderRadius: 6,
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border)',
                }}
              >
                <div className="xs muted" style={{ fontWeight: 700, marginBottom: 3 }}>
                  Full Chapters in {source.title} (Paperback Guide):
                </div>
                <ul className="unit-points" style={{ margin: 0, fontSize: '0.76rem' }}>
                  {source.chapters.map((c, idx) => (
                    <li key={idx}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
            {resolvedUrl && (
              <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <a
                  href={resolvedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-sm btn-primary"
                  style={{ textDecoration: 'none' }}
                >
                  {resolvedRef.isDrivePrimary
                    ? resolvedRef.primaryLabel
                    : 'Open Official Portal / Reference'}
                  <ExternalLink size={13} />
                </a>
                {resolvedRef.driveFallbackUrl && (
                  <a
                    href={resolvedRef.driveFallbackUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-sm"
                    style={{
                      textDecoration: 'none',
                      borderColor: 'var(--success)',
                      color: 'var(--success)',
                    }}
                  >
                    {resolvedRef.matchedDriveFile ? 'Drive PDF' : 'Drive Backup'}
                    <ExternalLink size={13} />
                  </a>
                )}
              </div>
            )}
            {q.pdfOrigin && (
              <div
                className="xs muted"
                style={{
                  marginTop: 10,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <FileText size={13} />
                <span>
                  PDF Origin: <span className="mono">{q.pdfOrigin}</span>
                </span>
              </div>
            )}
          </div>

          {/* Cross-Exam Overlap */}
          {(q.examCrossRefs?.length > 0 || q.overlapNote) && (
            <div className="card card-pad">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontWeight: 700,
                  marginBottom: 8,
                }}
              >
                <GitBranch size={16} style={{ color: 'var(--info)' }} />
                Cross-Exam Syllabus Overlap
              </div>
              {q.examCrossRefs?.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                  {q.examCrossRefs.map((exId) => (
                    <span key={exId} className="badge badge-info">
                      {getExamShortName(exId)}
                    </span>
                  ))}
                </div>
              )}
              {q.overlapNote && (
                <p className="small" style={{ margin: 0, color: 'var(--text-secondary)' }}>
                  {q.overlapNote}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Sticky Guided Flow Prev / Next Footer */}
        <div
          style={{
            padding: '10px 16px',
            borderTop: '1px solid var(--border)',
            background: 'var(--bg-elevated)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <button
            type="button"
            className="btn btn-sm"
            disabled={currentIndex <= 0}
            onClick={onPrev}
            title="Previous question (Left Arrow)"
          >
            <ChevronLeft size={15} />
            Previous
          </button>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <button
              type="button"
              className={`btn btn-sm ${isBookmarked ? 'btn-accent' : ''}`}
              onClick={onToggleBookmark}
            >
              <Bookmark size={14} fill={isBookmarked ? 'currentColor' : 'none'} />
              {isBookmarked ? 'Bookmarked' : 'Bookmark'}
            </button>

            {onRateRecall && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }} title="Schedule spaced repetition interval">
                {[
                  { id: 'again', label: '1d' },
                  { id: 'hard', label: '3d' },
                  { id: 'good', label: '7d' },
                  { id: 'mastered', label: '15d' },
                ].map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    className={`btn btn-sm ${srsEntry?.rating === lvl.id ? 'btn-primary' : ''}`}
                    style={{ padding: '4px 7px', fontSize: '0.73rem' }}
                    onClick={() => {
                      onRateRecall(lvl.id);
                      if (currentIndex + 1 < totalCount) onNext();
                    }}
                  >
                    Recall {lvl.label}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={onMarkRevisedAndNext}
              style={{ background: 'var(--success)', borderColor: 'var(--success)' }}
            >
              <CheckCircle2 size={14} />
              {currentIndex + 1 < totalCount
                ? isRevised
                  ? 'Revised · Next'
                  : 'Mark Revised & Next'
                : isRevised
                  ? 'Revised ✓'
                  : 'Mark Revised'}
            </button>
          </div>

          <button
            type="button"
            className="btn btn-sm btn-primary"
            disabled={currentIndex < 0 || currentIndex + 1 >= totalCount}
            onClick={onNext}
            title="Next question (Right Arrow)"
          >
            Next
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
