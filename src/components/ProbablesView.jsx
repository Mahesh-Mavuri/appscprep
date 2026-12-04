import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ExternalLink,
  FileSearch,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  getExamShortName,
  getPaperUnits,
  getStageBucket,
  getUnitId,
  matchSourcesForUnit,
  resolveReferenceUrls,
} from '../lib/constants';

const RECENT_YEARS = 4;

function getSyllabusYear(syllabus) {
  const text = `${syllabus?.note || ''} ${syllabus?.generatedAt || ''}`;
  return text.match(/\b20\d{2}\b/)?.[0] || new Date().getFullYear();
}

function getPrioritySignal(stats, currentYear) {
  if (stats.years.length >= 3 || (stats.paperCount >= 4 && stats.years.length >= 2)) {
    return { label: 'Recurring in past papers', tone: 'success', rank: 3 };
  }
  if (stats.latestYear && stats.latestYear >= currentYear - 2) {
    return { label: 'Recent paper appearance', tone: 'info', rank: 2 };
  }
  if (stats.questionCount > 0) {
    return { label: 'Past-paper evidence', tone: 'neutral', rank: 1 };
  }
  return { label: 'Syllabus-first topic', tone: 'neutral', rank: 0 };
}

function getUnitSourceLinks(source, driveConfig) {
  const links = [];
  const resolved = resolveReferenceUrls(source, driveConfig);
  if (resolved.primaryUrl) {
    links.push({ label: resolved.primaryLabel || source.title, url: resolved.primaryUrl });
  }
  if (resolved.complementUrl) {
    links.push({ label: 'Official complementary source', url: resolved.complementUrl });
  }
  if (resolved.driveFallbackUrl) {
    links.push({ label: 'Drive reference', url: resolved.driveFallbackUrl });
  }
  for (const chapter of source.chapterLinks || []) {
    const chapterResolved = resolveReferenceUrls(
      source,
      driveConfig,
      chapter.url,
      chapter.driveHint || chapter.label
    );
    const url =
      driveConfig?.driveOnlyMode && chapterResolved.isDrivePrimary
        ? chapterResolved.primaryUrl
        : chapter.url || chapterResolved.primaryUrl;
    if (url) links.push({ label: chapter.label, url });
  }
  return links.filter(
    (link, index, list) => list.findIndex((other) => other.url === link.url) === index
  );
}

function getSourceDisplayName(source) {
  const title = source.title || 'Study source';
  if (/press information bureau/i.test(title)) return 'PIB & AP I&PR';
  if (/socio-economic survey/i.test(title)) return 'AP Survey & Budget';
  if (/indian economy.*rbi/i.test(title)) return 'RBI & Economy Reports';
  return title;
}

function buildExamUnits(exam, commonGsmaUnits) {
  const unitsById = new Map();
  for (const paper of exam?.papers || []) {
    const stage = getStageBucket(paper.stage, paper.name);
    for (const unit of getPaperUnits(paper, commonGsmaUnits)) {
      const id = getUnitId(unit);
      if (!id) continue;
      const existing = unitsById.get(id);
      if (existing) {
        if (!existing.papers.some((item) => item.name === paper.name)) {
          existing.papers.push({ name: paper.name, stage, label: paper.stage || paper.name });
        }
        continue;
      }
      unitsById.set(id, {
        ...unit,
        id,
        papers: [{ name: paper.name, stage, label: paper.stage || paper.name }],
      });
    }
  }
  return Array.from(unitsById.values());
}

function getQuestionStats(unit, examId, questionIndex, stageFilter, currentYear) {
  const questions = (questionIndex.get(unit.id) || []).filter((question) => {
    if (question.keyStatus === 'deleted_by_appsc') return false;
    if (question.examId !== examId && !(question.examCrossRefs || []).includes(examId)) {
      return false;
    }
    return stageFilter === 'all' || getStageBucket(question.stage, question.paper) === stageFilter;
  });
  const years = Array.from(new Set(questions.map((question) => question.year).filter(Boolean))).sort(
    (a, b) => b - a
  );
  const papers = new Set(
    questions.map((question) => `${question.year || 'unknown'}:${question.paper || question.stage || ''}`)
  );
  const recentQuestions = questions.filter(
    (question) => question.year && question.year >= currentYear - RECENT_YEARS + 1
  );
  const latestYear = years[0] || null;
  const stats = {
    questions: questions.sort(
      (a, b) =>
        (b.year || 0) - (a.year || 0) ||
        (a.questionNumber || 0) - (b.questionNumber || 0)
    ),
    questionCount: questions.length,
    paperCount: papers.size,
    years,
    latestYear,
    recentCount: recentQuestions.length,
    recentPaperCount: new Set(
      recentQuestions.map(
        (question) => `${question.year || 'unknown'}:${question.paper || question.stage || ''}`
      )
    ).size,
    highWeightageCount: questions.filter((question) => question.weightage === 'high').length,
  };
  stats.signal = getPrioritySignal(stats, currentYear);
  return stats;
}

function LinkButton({ label, url }) {
  if (!url) return null;
  return (
    <a className="btn btn-sm" href={url} target="_blank" rel="noreferrer">
      <ExternalLink size={13} />
      {label}
    </a>
  );
}

export default function ProbablesView({
  syllabus,
  questions = [],
  sources = [],
  driveConfig = {},
  onExploreFilter,
  onJumpToSyllabusUnit,
}) {
  const exams = syllabus?.exams || [];
  const commonGsmaUnits = syllabus?.commonGsmaUnits || [];
  const [activeExamId, setActiveExamId] = useState(exams[0]?.id || '');
  const [stageFilter, setStageFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(12);
  const currentYear = new Date().getFullYear();
  const syllabusYear = getSyllabusYear(syllabus);
  const activeExam = exams.find((exam) => exam.id === activeExamId) || exams[0] || null;

  const questionIndex = useMemo(() => {
    const index = new Map();
    for (const question of questions) {
      if (!question.syllabusUnitId) continue;
      const list = index.get(question.syllabusUnitId) || [];
      list.push(question);
      index.set(question.syllabusUnitId, list);
    }
    return index;
  }, [questions]);

  const unitRows = useMemo(() => {
    if (!activeExam) return [];
    return buildExamUnits(activeExam, commonGsmaUnits)
      .filter(
        (unit) =>
          stageFilter === 'all' || unit.papers.some((paper) => paper.stage === stageFilter)
      )
      .map((unit) => {
        const stats = getQuestionStats(
          unit,
          activeExam.id,
          questionIndex,
          stageFilter,
          currentYear
        );
        return {
          unit,
          stats,
          sources: matchSourcesForUnit(unit, activeExam.id, sources),
        };
      })
      .sort(
        (a, b) =>
          b.stats.signal.rank - a.stats.signal.rank ||
          b.stats.years.length - a.stats.years.length ||
          b.stats.recentPaperCount - a.stats.recentPaperCount ||
          b.stats.questionCount - a.stats.questionCount ||
          a.unit.title.localeCompare(b.unit.title)
      );
  }, [activeExam, commonGsmaUnits, currentYear, questionIndex, sources, stageFilter]);

  const subjectOptions = useMemo(
    () => Array.from(new Set(unitRows.map(({ unit }) => unit.subject).filter(Boolean))).sort(),
    [unitRows]
  );

  const filteredRows = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return unitRows.filter(({ unit }) => {
      if (subjectFilter !== 'all' && unit.subject !== subjectFilter) return false;
      if (!keyword) return true;
      const haystack = [
        unit.id,
        unit.title,
        unit.subject,
        unit.fullText,
        ...(unit.detailedPoints || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(keyword);
    });
  }, [search, subjectFilter, unitRows]);

  const statsSummary = useMemo(
    () => ({
      total: unitRows.length,
      recurring: unitRows.filter(({ stats }) => stats.signal.rank === 3).length,
      recent: unitRows.filter(({ stats }) => stats.signal.rank === 2).length,
    }),
    [unitRows]
  );

  const currentAffairsSources = useMemo(
    () =>
      sources.filter(
        (source) =>
          (source.subject === 'Current Affairs' ||
            /socio-economic survey|economic survey|rbi.*report/i.test(source.title || '')) &&
          (!source.exams?.length || source.exams.includes(activeExam?.id))
      ),
    [activeExam?.id, sources]
  );

  const searchKeyword = search.trim().toLowerCase();
  const visibleRows = filteredRows.slice(0, visibleCount);

  return (
    <div>
      <div className="section-header">
        <div>
          <h2 className="section-title">
            <Sparkles size={21} style={{ verticalAlign: '-4px', marginRight: 7 }} />
            Probables &amp; Focus List
          </h2>
          <p className="section-subtitle">
            Syllabus-led revision priorities for the {syllabusYear} syllabus, informed by indexed
            APPSC papers and recent appearances. These are study signals, not guaranteed questions.
          </p>
        </div>
      </div>

      <div className="card card-pad" style={{ marginBottom: 14 }}>
        <div style={{ fontWeight: 700, marginBottom: 8 }}>Choose your target exam</div>
        <div className="tabs-scroll" style={{ marginBottom: 0 }}>
          {exams.map((exam) => (
            <button
              key={exam.id}
              type="button"
              className={`tab-btn ${activeExam?.id === exam.id ? 'active' : ''}`}
              onClick={() => {
                setActiveExamId(exam.id);
                setStageFilter('all');
                setSubjectFilter('all');
                setVisibleCount(12);
              }}
            >
              {exam.shortName || getExamShortName(exam.id)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid kpi-grid" style={{ marginBottom: 14 }}>
        <div className="card kpi-card">
          <span className="muted">Syllabus topics</span>
          <strong>{statsSummary.total}</strong>
        </div>
        <div className="card kpi-card">
          <span className="muted">Recurring in past papers</span>
          <strong>{statsSummary.recurring}</strong>
        </div>
        <div className="card kpi-card">
          <span className="muted">Recent appearances</span>
          <strong>{statsSummary.recent}</strong>
        </div>
        <div className="card kpi-card">
          <span className="muted">Target exam</span>
          <strong style={{ fontSize: '1rem' }}>{activeExam?.shortName || 'Select exam'}</strong>
        </div>
      </div>

      <div className="card card-pad" style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          <CalendarDays size={18} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: 2 }} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontWeight: 700 }}>Current-affairs reading queue</div>
            <p className="small muted" style={{ margin: '4px 0 10px' }}>
              Follow official releases and reports, then connect them to the syllabus themes below.
              Review the latest 12 months; links open live source pages, not predicted articles.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {currentAffairsSources.flatMap((source) =>
                getUnitSourceLinks(source, driveConfig)
                  .slice(0, 3)
                  .map((link) => (
                    <LinkButton
                      key={`${source.id}-${link.url}`}
                      label={`${getSourceDisplayName(source)}: ${link.label}`}
                      url={link.url}
                    />
                  ))
              )}
              {currentAffairsSources.length === 0 && (
                <span className="small muted">No current-affairs source links are configured.</span>
              )}
            </div>
            {currentAffairsSources.some((source) => source.chapters?.length > 0) && (
              <div style={{ marginTop: 10 }}>
                <div className="small" style={{ fontWeight: 700, marginBottom: 6 }}>
                  Syllabus-linked themes to watch
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {currentAffairsSources.flatMap((source) =>
                    (source.chapters || []).map((chapter) => (
                      <span className="badge" key={`${source.id}-${chapter}`}>
                        {chapter}
                      </span>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div
        className="card card-pad"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 10,
          alignItems: 'center',
          marginBottom: 14,
        }}
      >
        <label className="small" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          Stage
          <select
            className="input"
            style={{ width: 'auto', minWidth: 130 }}
            value={stageFilter}
            onChange={(event) => {
              setStageFilter(event.target.value);
              setSubjectFilter('all');
              setVisibleCount(12);
            }}
          >
            <option value="all">All stages</option>
            <option value="prelims">Prelims / Screening</option>
            <option value="mains">Mains / Technical</option>
          </select>
        </label>
        <label className="small" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          Subject
          <select
            className="input"
            style={{ width: 'auto', minWidth: 170, maxWidth: '100%' }}
            value={subjectFilter}
            onChange={(event) => {
              setSubjectFilter(event.target.value);
              setVisibleCount(12);
            }}
          >
            <option value="all">All subjects</option>
            {subjectOptions.map((subject) => (
              <option key={subject} value={subject}>
                {subject}
              </option>
            ))}
          </select>
        </label>
        <label style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: 10,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
            }}
          />
          <input
            type="search"
            className="input"
            style={{ paddingLeft: 32 }}
            placeholder="Search subjects, syllabus points, or concepts..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setVisibleCount(12);
            }}
          />
        </label>
      </div>

      <div style={{ display: 'grid', gap: 12 }}>
        {visibleRows.map(({ unit, stats, sources: unitSources }) => {
          const concepts = unit.detailedPoints?.length
            ? unit.detailedPoints
            : unit.fullText
              ? [unit.fullText]
              : [unit.title];
          const signalClass =
            stats.signal.tone === 'success'
              ? 'badge-success'
              : stats.signal.tone === 'info'
                ? 'badge-info'
                : 'badge-neutral';

          return (
            <article className="card card-pad" key={`${activeExam?.id}-${unit.id}`}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <div style={{ minWidth: 0, flex: '1 1 280px' }}>
                  <div className="small muted">
                    {unit.subject || 'Syllabus'} &middot;{' '}
                    {unit.papers.map((paper) => paper.label).filter(Boolean).join(', ')}
                  </div>
                  <h3 style={{ fontSize: '1.02rem', margin: '5px 0 0' }}>{unit.title}</h3>
                </div>
                <span className={`badge ${signalClass}`}>{stats.signal.label}</span>
              </div>

              <div className="small muted" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
                <span>{stats.questionCount} indexed PYQs</span>
                <span>{stats.paperCount} paper appearances</span>
                <span>{stats.years.length ? `${stats.years.length} exam years` : 'No mapped PYQ year'}</span>
                {stats.latestYear && <span>Last indexed: {stats.latestYear}</span>}
                {stats.highWeightageCount > 0 && (
                  <span>{stats.highWeightageCount} marked high-weightage</span>
                )}
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: 16,
                  marginTop: 14,
                }}
              >
                <section>
                  <h4 style={{ fontSize: '0.92rem', margin: '0 0 6px' }}>
                    <BookOpen size={14} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                    Concepts to study
                  </h4>
                  <ul className="unit-points" style={{ marginTop: 4 }}>
                    {concepts.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </section>

                <section>
                  <h4 style={{ fontSize: '0.92rem', margin: '0 0 6px' }}>
                    Past-paper framing
                  </h4>
                  {stats.questions.length > 0 ? (
                    <ul className="unit-points" style={{ marginTop: 4 }}>
                      {stats.questions.slice(0, 2).map((question) => (
                        <li key={question.id}>
                          <span className="muted">
                            {question.year || 'Year n/a'}
                            {question.questionNumber ? ` · Q${question.questionNumber}` : ''}
                          </span>
                          {' — '}
                          {question.questionText}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="small muted">
                      No directly mapped, non-deleted PYQs are indexed for this syllabus unit yet.
                      Keep it in the revision plan because it remains in the official syllabus.
                    </p>
                  )}
                </section>
              </div>

              {unitSources.length > 0 && (
                <div style={{ marginTop: 14 }}>
                  <div className="small" style={{ fontWeight: 700, marginBottom: 6 }}>
                    Read next
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                    {unitSources.slice(0, 3).map((source) => {
                      const sourceLinks = getUnitSourceLinks(source, driveConfig).slice(0, 2);
                      return sourceLinks.map((link) => (
                        <LinkButton
                          key={`${unit.id}-${source.id}-${link.url}`}
                          label={`${getSourceDisplayName(source)}: ${link.label}`}
                          url={link.url}
                        />
                      ));
                    })}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() =>
                    onExploreFilter?.({
                      examId: activeExam.id,
                      syllabusUnitId: unit.id,
                      includeOverlap: true,
                    })
                  }
                >
                  <FileSearch size={14} />
                  Practice mapped PYQs
                  <ArrowRight size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onJumpToSyllabusUnit?.(activeExam.id, unit.id)}
                >
                  Open syllabus unit
                </button>
              </div>
            </article>
          );
        })}
        {filteredRows.length === 0 && (
          <div className="card card-pad small muted">
            {searchKeyword
              ? 'No syllabus topics match this search and filter combination.'
              : 'No syllabus units are available for this exam.'}
          </div>
        )}
      </div>

      {filteredRows.length > visibleRows.length && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 14 }}>
          <button
            type="button"
            className="btn"
            onClick={() => setVisibleCount((count) => count + 12)}
          >
            Show more topics ({filteredRows.length - visibleRows.length} remaining)
          </button>
        </div>
      )}

      <p className="xs muted" style={{ marginTop: 12 }}>
        Priority labels describe patterns in the indexed past papers only. They are not statistical
        odds or a promise about what APPSC will ask.
      </p>
    </div>
  );
}
