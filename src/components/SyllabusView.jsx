import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  ExternalLink,
  FileCheck2,
  GitBranch,
  Layers,
  PlayCircle,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  getExamShortName,
  getPaperUnits,
  getQuestionUnitIds,
  getStageBucket,
  getUnitId,
  matchSourcesForUnit,
  resolveReferenceUrls,
} from '../lib/constants';
import MultiSelectFilter from './MultiSelectFilter';

export default function SyllabusView({
  syllabus,
  questions,
  sources = [],
  progress = { completedUnits: [], revised: [] },
  driveConfig = {},
  onToggleUnitCompleted,
  focusTarget,
  onClearFocus,
  onSelectUnitForPyqs,
  onJumpToSource,
}) {
  const exams = syllabus?.exams || [];
  const commonGsmaUnits = syllabus?.commonGsmaUnits || [];

  const [activeExamTab, setActiveExamTab] = useState(
    exams[0]?.id || 'common_gsma'
  );
  const [stageBucket, setStageBucket] = useState('all'); // all | prelims | mains
  const [stageFilters, setStageFilters] = useState([]);
  const [subjectFilters, setSubjectFilters] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [highlightedUnitId, setHighlightedUnitId] = useState(null);

  useEffect(() => {
    if (!focusTarget) return;
    if (focusTarget.examId) {
      setActiveExamTab(
        focusTarget.examId === 'common_gsma'
          ? 'common_gsma'
          : focusTarget.examId
      );
      setStageBucket('all');
      setStageFilters([]);
      setSubjectFilters([]);
    }
    if (focusTarget.unitId) {
      setHighlightedUnitId(focusTarget.unitId);
      setTimeout(() => {
        const el = document.getElementById(`syllabus-unit-${focusTarget.unitId}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
    }
    onClearFocus?.();
  }, [focusTarget, onClearFocus]);

  const completedSet = useMemo(
    () => new Set(progress?.completedUnits || []),
    [progress?.completedUnits]
  );
  const revisedSet = useMemo(
    () => new Set(progress?.revised || []),
    [progress?.revised]
  );

  // Precompute PYQs grouped per syllabusUnitId + cross-syllabus relatedUnitIds
  const unitStats = useMemo(() => {
    const map = new Map();
    for (const q of questions) {
      const uids = getQuestionUnitIds(q, true);
      for (const uid of uids) {
        if (!map.has(uid)) {
          map.set(uid, {
            total: 0,
            high: 0,
            revised: 0,
            exams: new Set(),
            samplePyqs: [],
          });
        }
        const entry = map.get(uid);
        entry.total += 1;
        if (q.weightage === 'high') entry.high += 1;
        if (revisedSet.has(q.id)) entry.revised += 1;
        if (q.examId) entry.exams.add(q.examId);
        if (entry.samplePyqs.length < 5) entry.samplePyqs.push(q);
      }
    }
    return map;
  }, [questions, revisedSet]);

  const activeExam = useMemo(
    () => exams.find((e) => e.id === activeExamTab) || null,
    [exams, activeExamTab]
  );

  // Dynamic stages & subjects for active exam + stageBucket + selected stages
  const { stageOptions, subjectOptions, examProgressStats } = useMemo(() => {
    if (!activeExam) {
      return {
        stageOptions: [],
        subjectOptions: Array.from(
          new Set(commonGsmaUnits.map((u) => u.subject).filter(Boolean))
        ).sort(),
        examProgressStats: { totalUnits: commonGsmaUnits.length, completedUnits: commonGsmaUnits.filter((u) => completedSet.has(getUnitId(u))).length },
      };
    }
    const stages = new Set();
    const subs = new Set();
    let totalUnits = 0;
    let doneUnits = 0;
    for (const p of activeExam.papers || []) {
      const bucketOk =
        stageBucket === 'all' ||
        getStageBucket(p.stage, p.name) === stageBucket;
      const paperLabel = p.name || p.stage || '';
      if (bucketOk && paperLabel) stages.add(paperLabel);
      const stageOk =
        bucketOk &&
        (stageFilters.length === 0 || stageFilters.includes(paperLabel));
      const pUnits = getPaperUnits(p, commonGsmaUnits);
      for (const u of pUnits) {
        if (stageOk && u.subject) subs.add(u.subject);
        if (bucketOk) {
          totalUnits++;
          if (completedSet.has(getUnitId(u))) doneUnits++;
        }
      }
    }
    return {
      stageOptions: Array.from(stages),
      subjectOptions: Array.from(subs).sort(),
      examProgressStats: { totalUnits, completedUnits: doneUnits },
    };
  }, [activeExam, commonGsmaUnits, completedSet, stageBucket, stageFilters]);

  function findSourcesForUnit(unit, examId) {
    return matchSourcesForUnit(unit, examId, sources);
  }

  const kw = searchTerm.trim().toLowerCase();

  function unitMatchesSearch(unit) {
    if (subjectFilters.length > 0 && !subjectFilters.includes(unit.subject)) {
      return false;
    }
    if (!kw) return true;
    const text = [
      unit.id,
      unit.code,
      unit.title,
      unit.subject,
      unit.fullText,
      ...(unit.detailedPoints || []),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return text.includes(kw);
  }

  const examPct = examProgressStats.totalUnits
    ? Math.round((examProgressStats.completedUnits / examProgressStats.totalUnits) * 100)
    : 0;

  return (
    <div>
      <div className="section-header">
        <div>
          <h2 className="section-title">Exam &rarr; Subject &rarr; Topic Study Hub</h2>
          <p className="section-subtitle">
            Complete clause-by-clause 2026 syllabus paired with authoritative textbooks/portals,
            inline PYQs, and topic completion tracking.
          </p>
        </div>

        <div style={{ position: 'relative', width: '100%', maxWidth: 320 }}>
          <Search
            size={15}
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
            style={{ paddingLeft: 34 }}
            placeholder="Filter syllabus clauses or topics..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Exam Tabs + Common GSMA */}
      <div className="tabs-scroll" style={{ marginBottom: 12 }}>
        {exams.map((ex) => (
          <button
            key={ex.id}
            type="button"
            className={`tab-btn ${activeExamTab === ex.id ? 'active' : ''}`}
            onClick={() => {
              setActiveExamTab(ex.id);
              setStageBucket('all');
              setStageFilters([]);
              setSubjectFilters([]);
              setHighlightedUnitId(null);
            }}
          >
            {ex.shortName || getExamShortName(ex.id)}
          </button>
        ))}
        <button
          type="button"
          className={`tab-btn ${activeExamTab === 'common_gsma' ? 'active' : ''}`}
          onClick={() => {
            setActiveExamTab('common_gsma');
            setStageBucket('all');
            setStageFilters([]);
            setSubjectFilters([]);
            setHighlightedUnitId(null);
          }}
        >
          Shared 10-Unit GSMA ({commonGsmaUnits.length})
        </button>
      </div>

      {/* Stage + Subject Multi-Select Filter Bar */}
      <div className="card card-pad" style={{ marginBottom: 14 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 10,
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, flex: '1 1 320px', alignItems: 'center' }}>
            {activeExam && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {[
                  { id: 'all', label: 'All Stages' },
                  { id: 'prelims', label: 'Prelims / Paper-I' },
                  { id: 'mains', label: 'Mains / Core Papers' },
                ].map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    className={`btn btn-sm ${stageBucket === b.id ? 'btn-primary' : ''}`}
                    onClick={() => {
                      setStageBucket(b.id);
                      setStageFilters([]);
                      setSubjectFilters([]);
                    }}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            )}

            {stageOptions.length > 0 && (
              <div style={{ minWidth: 215 }}>
                <MultiSelectFilter
                  options={stageOptions.map((st) => ({ value: st, label: st }))}
                  selected={stageFilters}
                  onChange={(vals) => {
                    setStageFilters(vals);
                    setSubjectFilters([]);
                  }}
                  placeholder={`All Papers (${stageOptions.length})`}
                />
              </div>
            )}

            <div style={{ minWidth: 200 }}>
              <MultiSelectFilter
                options={subjectOptions.map((sub) => ({ value: sub, label: sub }))}
                selected={subjectFilters}
                onChange={setSubjectFilters}
                placeholder="Subjects"
              />
            </div>
          </div>

          <div style={{ minWidth: 190 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 4 }}>
              <span className="muted">Syllabus Preparedness</span>
              <strong>
                {examProgressStats.completedUnits}/{examProgressStats.totalUnits} ({examPct}%)
              </strong>
            </div>
            <div className="bar-track" style={{ height: 8 }}>
              <div className="bar-fill-primary" style={{ width: `${examPct}%`, background: 'var(--success)' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Common 10-Unit GSMA View */}
      {activeExamTab === 'common_gsma' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="card card-pad">
            <h3 style={{ margin: '0 0 4px', fontSize: '1.05rem' }}>
              Common 10-Unit General Studies &amp; Mental Ability (GSMA)
            </h3>
            <p className="small muted" style={{ margin: 0 }}>
              Shared Paper-I (150 Marks) across AEE Electrical, IPO, ASWO/ATWO/BC
              Welfare Officers, and EO Grade-III, with deep overlap into Group-I &amp;
              Group-II Prelims.
            </p>
          </div>

          {commonGsmaUnits.filter(unitMatchesSearch).map((unit) => {
            const uid = getUnitId(unit);
            const stats = unitStats.get(uid) || { total: 0, high: 0, revised: 0, samplePyqs: [] };
            return (
              <SyllabusUnitCard
                key={uid}
                unit={unit}
                unitId={uid}
                stats={stats}
                isCompleted={completedSet.has(uid)}
                onToggleCompleted={() => onToggleUnitCompleted?.(uid)}
                matchingSources={findSourcesForUnit(unit, 'common_gsma')}
                driveConfig={driveConfig}
                highlighted={highlightedUnitId === uid}
                onSelect={() => onSelectUnitForPyqs('all', uid)}
                onJumpToSource={onJumpToSource}
              />
            );
          })}
        </div>
      ) : activeExam ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Exam Overview Card */}
          <div className="card card-pad">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: 10,
                marginBottom: 8,
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>
                  {activeExam.name}
                </h3>
                {activeExam.appliedPost && (
                  <div className="small muted">{activeExam.appliedPost}</div>
                )}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                {activeExam.notificationNo && (
                  <span className="badge badge-primary">
                    <FileCheck2 size={12} />
                    Notif {activeExam.notificationNo}
                  </span>
                )}
                {activeExam.examDateNote && (
                  <span className="badge badge-warning">
                    <Calendar size={12} />
                    {activeExam.examDateNote}
                  </span>
                )}
              </div>
            </div>

            {activeExam.schemeSummary && (
              <p className="small" style={{ margin: '6px 0 8px', color: 'var(--text-secondary)' }}>
                <strong>Scheme:</strong> {activeExam.schemeSummary}
              </p>
            )}

            {activeExam.overlapsWith?.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                <span className="xs muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <GitBranch size={12} /> Overlaps with:
                </span>
                {activeExam.overlapsWith.map((oid) => (
                  <span key={oid} className="badge badge-info">
                    {getExamShortName(oid)}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Papers & Units */}
          {(activeExam.papers || [])
            .filter(
              (p) =>
                (stageBucket === 'all' ||
                  getStageBucket(p.stage, p.name) === stageBucket) &&
                (stageFilters.length === 0 || stageFilters.includes(p.name || p.stage || ''))
            )
            .map((paper) => {
              const paperUnits = getPaperUnits(paper, commonGsmaUnits);
              const filteredUnits = paperUnits.filter(unitMatchesSearch);
              if ((kw || subjectFilters.length > 0) && filteredUnits.length === 0) return null;

              const doneInPaper = paperUnits.filter((u) => completedSet.has(getUnitId(u))).length;

              return (
                <section key={paper.id} className="card card-pad">
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      gap: 8,
                      paddingBottom: 10,
                      marginBottom: 12,
                      borderBottom: '1px solid var(--border)',
                    }}
                  >
                    <div>
                      <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>
                        {paper.name}
                      </h4>
                      <div className="xs muted" style={{ marginTop: 2 }}>
                        Stage: {paper.stage} &middot; Format: {paper.format} &middot;{' '}
                        Marks: {paper.marks}
                        {paper.negativeMarking
                          ? ` · Negative Marking: ${paper.negativeMarking}`
                          : ''}
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                      {paper.usesCommonGsma && (
                        <span className="badge badge-info">Shared 10-Unit GSMA</span>
                      )}
                      <span className="badge badge-success">
                        Done: {doneInPaper}/{paperUnits.length}
                      </span>
                      <span className="badge">{filteredUnits.length} Shown</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {filteredUnits.map((unit) => {
                      const uid = getUnitId(unit);
                      const stats = unitStats.get(uid) || { total: 0, high: 0, revised: 0, samplePyqs: [] };
                      return (
                        <SyllabusUnitCard
                          key={`${paper.id}-${uid}`}
                          unit={unit}
                          unitId={uid}
                          stats={stats}
                          isCompleted={completedSet.has(uid)}
                          onToggleCompleted={() => onToggleUnitCompleted?.(uid)}
                          matchingSources={findSourcesForUnit(unit, activeExam.id)}
                          driveConfig={driveConfig}
                          highlighted={highlightedUnitId === uid}
                          onSelect={() => onSelectUnitForPyqs(activeExam.id, uid)}
                          onJumpToSource={onJumpToSource}
                        />
                      );
                    })}
                  </div>
                </section>
              );
            })}
        </div>
      ) : null}
    </div>
  );
}

function SyllabusUnitCard({
  unit,
  unitId,
  stats,
  isCompleted,
  onToggleCompleted,
  matchingSources,
  driveConfig = {},
  highlighted,
  onSelect,
  onJumpToSource,
}) {
  const [showInlinePyqs, setShowInlinePyqs] = useState(false);
  const points =
    Array.isArray(unit.detailedPoints) && unit.detailedPoints.length > 0
      ? unit.detailedPoints
      : unit.fullText
      ? [unit.fullText]
      : [];

  const isHighWeight = stats.high > 0 || stats.total >= 3;

  return (
    <div
      id={`syllabus-unit-${unitId}`}
      className="unit-card"
      style={{
        borderColor: highlighted ? 'var(--primary)' : isCompleted ? 'var(--success)' : undefined,
        boxShadow: highlighted ? '0 0 0 3px var(--primary-soft)' : undefined,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 10,
        }}
      >
        <div style={{ flex: '1 1 260px', minWidth: 0 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 5 }}>
            <span className="badge mono">{unitId}</span>
            {unit.subject && (
              <span className="badge badge-primary">{unit.subject}</span>
            )}
            {unit.isCommonGsma && (
              <span className="badge badge-info">Common GSMA</span>
            )}
            {isHighWeight && (
              <span className="badge badge-warning">
                <Sparkles size={11} />
                High-Weightage ({stats.high} high)
              </span>
            )}
            {stats.total > 0 && (
              <span className="badge">
                PYQs Revised: {stats.revised}/{stats.total}
              </span>
            )}
          </div>
          <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{unit.title}</div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <button
            type="button"
            className={`btn btn-sm ${isCompleted ? 'btn-primary' : ''}`}
            style={isCompleted ? { background: 'var(--success)', borderColor: 'var(--success)' } : undefined}
            onClick={onToggleCompleted}
            title="Track whether this syllabus topic is prepared"
          >
            {isCompleted ? <CheckCircle2 size={14} /> : <Circle size={14} />}
            {isCompleted ? 'Prepared' : 'Mark Prepared'}
          </button>

          <button
            type="button"
            className={`btn btn-sm ${stats.total > 0 ? 'btn-primary' : ''}`}
            onClick={onSelect}
            title="Open PYQ Explorer filtered to this syllabus unit"
          >
            <Layers size={14} />
            {stats.total} {stats.total === 1 ? 'PYQ' : 'PYQs'}
            <ArrowRight size={13} />
          </button>
        </div>
      </div>

      {points.length > 0 && (
        <ul className="unit-points">
          {points.map((pt, idx) => (
            <li key={idx}>{pt}</li>
          ))}
        </ul>
      )}

      {/* Matching Authoritative Sources & Video Links for this topic */}
      {matchingSources.length > 0 && (
        <div
          style={{
            marginTop: 8,
            paddingTop: 8,
            borderTop: '1px dashed var(--border)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 6,
            alignItems: 'center',
          }}
        >
          <span className="xs muted" style={{ fontWeight: 600 }}>Sources:</span>
          {matchingSources.slice(0, 3).map((src) => {
            const resolved = resolveReferenceUrls(src, driveConfig);
            return (
              <React.Fragment key={src.id}>
                <button
                  type="button"
                  className="badge badge-info"
                  style={{ cursor: 'pointer' }}
                  onClick={() => onJumpToSource?.(src.id)}
                >
                  <BookOpen size={11} />
                  {src.title}
                </button>
                {resolved.primaryUrl && (
                  <a
                    href={resolved.primaryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="xs"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}
                  >
                    {resolved.isDrivePrimary
                      ? (resolved.matchedDriveFile?.name ? `Drive PDF: ${resolved.matchedDriveFile.name}` : 'My Drive')
                      : 'Portal'} <ExternalLink size={10} />
                  </a>
                )}
                {!resolved.isDrivePrimary && src.freeLearningResources?.[0]?.url && (
                  <a
                    href={src.freeLearningResources[0].url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="xs"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 2, color: 'var(--accent)' }}
                  >
                    <PlayCircle size={11} /> Video
                  </a>
                )}
              </React.Fragment>
            );
          })}
        </div>
      )}

      {/* Quick Inline PYQ Preview */}
      {stats.samplePyqs?.length > 0 && (
        <div style={{ marginTop: 8 }}>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            style={{ padding: '3px 6px', fontSize: '0.78rem' }}
            onClick={() => setShowInlinePyqs((s) => !s)}
          >
            {showInlinePyqs ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            {showInlinePyqs ? 'Hide Sample PYQs' : `Quick-Read Top ${stats.samplePyqs.length} Mapped PYQs`}
          </button>

          {showInlinePyqs && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
              {stats.samplePyqs.map((q) => (
                <div
                  key={q.id}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 8,
                    background: 'var(--bg-subtle)',
                    border: '1px solid var(--border)',
                    fontSize: '0.82rem',
                  }}
                >
                  <div style={{ fontWeight: 600, marginBottom: 3 }}>
                    [{getExamShortName(q.examId)} {q.year} &middot; {q.stage}] {q.questionText}
                  </div>
                  <div className="xs muted">
                    <strong>Key/Framework:</strong> {q.finalAnswer || 'Descriptive'} &mdash; {q.answerExplanation?.slice(0, 180)}
                    {q.answerExplanation?.length > 180 ? '...' : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
