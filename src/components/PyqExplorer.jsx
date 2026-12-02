import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Filter,
  GitBranch,
  Layers,
  Repeat,
  RotateCcw,
  Search,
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
  getExamShortName,
  getOptionLetter,
  matchesExam,
  matchesUnit,
  resolveReferenceUrls,
} from '../lib/constants';

const DEFAULT_FILTERS = {
  search: '',
  examId: 'all',
  includeOverlap: true,
  stage: 'all',
  subject: 'all',
  syllabusUnitId: 'all',
  clauseSearch: '',
  sourceId: 'all',
  yearFrom: YEAR_MIN,
  yearTo: YEAR_MAX,
  keyStatus: 'all',
  weightage: 'all',
  progressFilter: 'all',
  repeatedOnly: false,
};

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
  onRecordAttempt,
  onJumpToSyllabusUnit,
  onJumpToSource,
  onEditQuestion,
}) {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [practiceMode, setPracticeMode] = useState(false);
  const [revealedIds, setRevealedIds] = useState(() => new Set());
  const [selectedQuestionId, setSelectedQuestionId] = useState(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Apply external navigation presets (from Syllabus, Sources, Analytics)
  useEffect(() => {
    if (!preset) return;
    setFilters((prev) => ({
      ...(preset.resetOthers ? DEFAULT_FILTERS : prev),
      ...preset.filters,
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

  // Dynamic dropdown options
  const stageOptions = useMemo(() => {
    const set = new Set();
    questions.forEach((q) => {
      if (q.stage) set.add(q.stage);
    });
    return Array.from(set).sort();
  }, [questions]);

  const subjectOptions = useMemo(() => {
    const set = new Set();
    questions.forEach((q) => {
      if (q.subject) set.add(q.subject);
    });
    (syllabus?.exams || []).forEach((ex) => {
      (ex.papers || []).forEach((p) => {
        (p.units || []).forEach((u) => {
          if (u.subject) set.add(u.subject);
        });
      });
    });
    return Array.from(set).sort();
  }, [questions, syllabus]);

  const availableUnits = useMemo(() => {
    let list = [];
    if (filters.examId === 'all') {
      // Combine all units + common GSMA units deduplicated by id
      const seen = new Set();
      for (const cu of syllabus?.commonGsmaUnits || []) {
        const uid = cu.code || cu.id;
        if (uid && !seen.has(uid)) {
          seen.add(uid);
          list.push({ ...cu, id: uid, examShortName: 'Common GSMA' });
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
      list = unitsByExam.get(filters.examId) || [];
    }

    if (filters.subject !== 'all') {
      list = list.filter(
        (u) =>
          (u.subject || '').toLowerCase() === filters.subject.toLowerCase()
      );
    }
    return list;
  }, [filters.examId, filters.subject, syllabus, unitsByExam]);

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
        if (!matchesExam(q, filters.examId, filters.includeOverlap)) {
          return false;
        }
        if (filters.stage !== 'all' && q.stage !== filters.stage) {
          return false;
        }
        if (filters.subject !== 'all' && q.subject !== filters.subject) {
          return false;
        }
        if (!matchesUnit(q, filters.syllabusUnitId, filters.includeOverlap)) {
          return false;
        }
        if (filters.sourceId !== 'all' && q.sourceId !== filters.sourceId) {
          return false;
        }
        const y = Number(q.year);
        if (y && (y < Number(filters.yearFrom) || y > Number(filters.yearTo))) {
          return false;
        }
        if (filters.keyStatus !== 'all' && q.keyStatus !== filters.keyStatus) {
          return false;
        }
        if (filters.weightage !== 'all' && q.weightage !== filters.weightage) {
          return false;
        }
        if (filters.repeatedOnly && !(Number(q.repeatedCount) >= 2)) {
          return false;
        }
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
        // Direct exam matches first when overlap is enabled, then newest year, then questionNumber
        if (filters.examId !== 'all') {
          const aDirect = a.examId === filters.examId ? 0 : 1;
          const bDirect = b.examId === filters.examId ? 0 : 1;
          if (aDirect !== bDirect) return aDirect - bDirect;
        }
        const yd = (Number(b.year) || 0) - (Number(a.year) || 0);
        if (yd !== 0) return yd;
        return (Number(a.questionNumber) || 0) - (Number(b.questionNumber) || 0);
      });
  }, [questions, filters, progress, unitById]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.search) count++;
    if (filters.examId !== 'all') count++;
    if (filters.stage !== 'all') count++;
    if (filters.subject !== 'all') count++;
    if (filters.syllabusUnitId !== 'all') count++;
    if (filters.clauseSearch) count++;
    if (filters.sourceId !== 'all') count++;
    if (filters.yearFrom !== YEAR_MIN || filters.yearTo !== YEAR_MAX) count++;
    if (filters.keyStatus !== 'all') count++;
    if (filters.weightage !== 'all') count++;
    if (filters.progressFilter !== 'all') count++;
    if (filters.repeatedOnly) count++;
    return count;
  }, [filters]);

  const visibleQuestions = useMemo(
    () => filteredQuestions.slice(0, visibleCount),
    [filteredQuestions, visibleCount]
  );

  const selectedQuestion = useMemo(
    () => questions.find((q) => q.id === selectedQuestionId) || null,
    [questions, selectedQuestionId]
  );

  function updateFilter(key, value) {
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'examId') {
        next.syllabusUnitId = 'all';
      }
      return next;
    });
    setVisibleCount(PAGE_SIZE);
  }

  function resetFilters() {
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

  function handleOptionClick(q, optionText, index) {
    if (!practiceMode) return;
    const chosen = getOptionLetter(optionText, index);
    const official = (q.finalAnswer || '').trim().toUpperCase();
    const isCorrect =
      q.keyStatus === 'deleted_by_appsc' || !official
        ? null
        : chosen === official;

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

        {/* Exam Quick Tabs */}
        <div className="tabs-scroll" style={{ marginBottom: 10 }}>
          <button
            type="button"
            className={`tab-btn ${filters.examId === 'all' ? 'active' : ''}`}
            onClick={() => updateFilter('examId', 'all')}
          >
            All Exams ({questions.length})
          </button>
          {EXAMS.map((ex) => (
            <button
              key={ex.id}
              type="button"
              className={`tab-btn ${filters.examId === ex.id ? 'active' : ''}`}
              onClick={() => updateFilter('examId', ex.id)}
            >
              {ex.shortName}
            </button>
          ))}
        </div>

        {filters.examId !== 'all' && (
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={filters.includeOverlap}
              onChange={(e) => updateFilter('includeOverlap', e.target.checked)}
            />
            <span>
              Include overlapping syllabus PYQs from other exams (
              <span className="mono xs">examCrossRefs</span>)
            </span>
          </label>
        )}

        {/* Collapsible Multi-Facet Drawer */}
        {filtersOpen && (
          <div
            style={{
              marginTop: 14,
              paddingTop: 14,
              borderTop: '1px solid var(--border)',
            }}
          >
            <div className="filter-grid">
              <div>
                <label className="field-label">Stage / Paper</label>
                <select
                  className="select"
                  value={filters.stage}
                  onChange={(e) => updateFilter('stage', e.target.value)}
                >
                  <option value="all">All Stages</option>
                  {stageOptions.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="field-label">Subject</label>
                <select
                  className="select"
                  value={filters.subject}
                  onChange={(e) => updateFilter('subject', e.target.value)}
                >
                  <option value="all">All Subjects</option>
                  {subjectOptions.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="field-label">
                  2026 Syllabus Unit ({availableUnits.length})
                </label>
                <select
                  className="select"
                  value={filters.syllabusUnitId}
                  onChange={(e) =>
                    updateFilter('syllabusUnitId', e.target.value)
                  }
                >
                  <option value="all">All Syllabus Units</option>
                  {availableUnits.map((u) => (
                    <option key={`${u.examId}-${u.id}`} value={u.id}>
                      [{u.examShortName}] {u.title}
                    </option>
                  ))}
                </select>
              </div>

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

              <div>
                <label className="field-label">Source / Textbook / Portal</label>
                <select
                  className="select"
                  value={filters.sourceId}
                  onChange={(e) => updateFilter('sourceId', e.target.value)}
                >
                  <option value="all">All Sources ({sources.length})</option>
                  {sources.map((src) => (
                    <option key={src.id} value={src.id}>
                      {src.title}
                    </option>
                  ))}
                </select>
              </div>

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

              <div>
                <label className="field-label">Official Key Status</label>
                <select
                  className="select"
                  value={filters.keyStatus}
                  onChange={(e) => updateFilter('keyStatus', e.target.value)}
                >
                  <option value="all">All Key Statuses</option>
                  {Object.entries(KEY_STATUS_META).map(([k, meta]) => (
                    <option key={k} value={k}>
                      {meta.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="field-label">Weightage &amp; Progress</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <select
                    className="select"
                    value={filters.weightage}
                    onChange={(e) => updateFilter('weightage', e.target.value)}
                  >
                    <option value="all">All Weightages</option>
                    <option value="high">High Weightage</option>
                    <option value="medium">Medium</option>
                    <option value="standard">Standard</option>
                  </select>
                  <select
                    className="select"
                    value={filters.progressFilter}
                    onChange={(e) =>
                      updateFilter('progressFilter', e.target.value)
                    }
                  >
                    <option value="all">All Status</option>
                    <option value="bookmarked">Bookmarked</option>
                    <option value="revised">Revised</option>
                    <option value="unrevised">Unrevised</option>
                    <option value="incorrect">Wrongly Answered</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Empty State */}
      {filteredQuestions.length === 0 ? (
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
          {visibleQuestions.map((q) => {
            const isBookmarked = bookmarkSet.has(q.id);
            const isRevised = revisedSet.has(q.id);
            const isCrossOverlap =
              filters.examId !== 'all' && q.examId !== filters.examId;
            const keyMeta =
              KEY_STATUS_META[q.keyStatus] || KEY_STATUS_META.verified_final_key;
            const weightMeta =
              WEIGHTAGE_META[q.weightage] || WEIGHTAGE_META.standard;
            const attempt = progress.attempts?.[q.id];
            const showAnswer = !practiceMode || revealedIds.has(q.id);
            const officialAns = (q.finalAnswer || '').trim().toUpperCase();

            return (
              <article key={q.id} className="card question-card">
                {/* Metadata Badges */}
                <div className="q-meta-row">
                  <span className="badge badge-primary">
                    {getExamShortName(q.examId)}
                  </span>
                  <span className="badge">
                    {q.year} &middot; {q.stage}
                    {q.questionNumber ? ` #${q.questionNumber}` : ''}
                  </span>
                  {q.subject && <span className="badge">{q.subject}</span>}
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
                      className={`badge ${
                        keyMeta.tone === 'success'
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
                    <span className="badge badge-info">
                      <GitBranch size={11} />
                      Overlap for {getExamShortName(filters.examId)}
                    </span>
                  )}
                  {(Number(q.repeatedCount) >= 2 || (Array.isArray(q.repeatedAppearances) && q.repeatedAppearances.length >= 2)) && (
                    <span
                      className="badge badge-accent"
                      title={
                        Array.isArray(q.repeatedAppearances)
                          ? `Appeared in: ${q.repeatedAppearances.map((a) => a.label).join(', ')}`
                          : 'Repeated across multiple APPSC exams'
                      }
                      style={{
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

                {/* Options (MCQ) */}
                {Array.isArray(q.options) && q.options.length > 0 && (
                  <div className="options-grid">
                    {q.options.map((opt, idx) => {
                      const letter = getOptionLetter(opt, idx);
                      const isOfficial =
                        showAnswer &&
                        q.keyStatus !== 'deleted_by_appsc' &&
                        officialAns === letter;
                      const isAttemptedThis = attempt?.selected === letter;
                      const isWrongAttempt =
                        showAnswer &&
                        isAttemptedThis &&
                        q.keyStatus !== 'deleted_by_appsc' &&
                        officialAns &&
                        letter !== officialAns;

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
                          style={{ cursor: practiceMode ? 'pointer' : 'default' }}
                        >
                          <span>{opt}</span>
                        </button>
                      );
                    })}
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

                      {q.syllabusUnitTitle && (
                        <span className="xs muted">{q.syllabusUnitTitle}</span>
                      )}
                    </div>

                    {q.answerExplanation && (
                      <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)' }}>
                        {q.answerExplanation}
                      </p>
                    )}

                    {(q.sourceTitle || q.sourceUrl) && (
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
                          <strong>Source:</strong> {q.sourceTitle}
                          {q.sourceChapter ? ` — ${q.sourceChapter}` : ''}
                        </span>
                        {q.sourceUrl && (
                          <a
                            href={q.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 3,
                            }}
                          >
                            Reference <ExternalLink size={11} />
                          </a>
                        )}
                      </div>
                    )}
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
                    onClick={() => setSelectedQuestionId(q.id)}
                    style={{ color: 'var(--primary)', fontWeight: 600 }}
                  >
                    Syllabus &amp; Source Details
                    <ArrowRight size={14} />
                  </button>
                </div>
              </article>
            );
          })}

          {visibleCount < filteredQuestions.length && (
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

      {/* Question Detail Drawer */}
      {selectedQuestion && (
        <QuestionDetailDrawer
          question={selectedQuestion}
          unit={unitById.get(selectedQuestion.syllabusUnitId)}
          source={sourceById.get(selectedQuestion.sourceId)}
          driveConfig={driveConfig}
          clauseHighlight={filters.clauseSearch}
          userRole={userRole}
          onClose={() => setSelectedQuestionId(null)}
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
            updateFilter('syllabusUnitId', unitId);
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
  unit,
  source,
  driveConfig = {},
  userRole,
  onClose,
  onJumpToSyllabusUnit,
  onJumpToSource,
  onFilterByUnit,
  onEditQuestion,
}) {
  const keyMeta =
    KEY_STATUS_META[q.keyStatus] || KEY_STATUS_META.verified_final_key;
  const resolvedRef = resolveReferenceUrls(
    source || { id: q.sourceId, title: q.sourceTitle, url: q.sourceUrl },
    driveConfig,
    q.sourceUrl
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
            <div className="xs muted mono">{q.id}</div>
            <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>
              {q.examName || getExamShortName(q.examId)} &middot; {q.year}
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
            <span className="badge badge-primary">{q.stage}</span>
            {q.paper && <span className="badge">{q.paper}</span>}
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
                style={{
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
            {Array.isArray(q.options) && q.options.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {q.options.map((opt, idx) => {
                  const letter = getOptionLetter(opt, idx);
                  const isCorrect =
                    q.keyStatus !== 'deleted_by_appsc' &&
                    (q.finalAnswer || '').trim().toUpperCase() === letter;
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
            </div>
            {q.sourceChapter && (
              <div className="small" style={{ marginTop: 4, color: 'var(--text-secondary)' }}>
                <strong>Chapter / Act Section:</strong> {q.sourceChapter}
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
      </div>
    </div>
  );
}
