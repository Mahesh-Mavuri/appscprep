import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Compass,
  GitBranch,
  Layers,
  Repeat,
  Sparkles,
} from 'lucide-react';
import {
  EXAMS,
  getExamShortName,
  getPaperUnits,
  getQuestionUnitIds,
  getUnitId,
} from '../lib/constants';

const OVERLAP_CLUSTERS = [
  {
    id: 'ov_gsma',
    title: '10-Unit Common GSMA (Paper-I)',
    exams: ['aee_electrical', 'ipo', 'aswo_bc_welfare', 'eo_grade3', 'group1', 'group2'],
    subjectHint: 'Polity & Governance',
    note: 'Identical 150-mark Paper-I syllabus across AEE Electrical, IPO, ASWO/BC Welfare & EO Grade-III, with 85%+ overlap into Group-I & II Screening.',
    filter: { subject: 'all', examId: 'all', repeatedOnly: false },
  },
  {
    id: 'ov_ap_hist',
    title: 'Social & Cultural History of Andhra Pradesh',
    exams: ['group1', 'group2', 'aswo_bc_welfare', 'aee_electrical', 'ipo', 'eo_grade3'],
    subjectHint: 'History & AP Culture',
    note: 'Direct overlap across Group-I Mains Paper-II Sec-B (50M), Group-II Mains Paper-I Sec-A (75M), and ASWO Paper-II (150M).',
    filter: { subject: 'History & AP Culture', examId: 'all' },
  },
  {
    id: 'ov_polity',
    title: 'Indian Constitution, Governance & 73rd/74th Amendments',
    exams: ['group1', 'group2', 'aswo_bc_welfare', 'aee_electrical', 'ipo', 'eo_grade3'],
    subjectHint: 'Polity & Governance',
    note: 'Shared across Group-I Prelims/Mains, Group-II Mains Paper-I Sec-B (75M), ASWO Paper-III, and GSMA Unit 5.',
    filter: { subject: 'Polity & Governance', examId: 'all' },
  },
  {
    id: 'ov_economy',
    title: 'Indian & Andhra Pradesh Economy, Budget & Survey',
    exams: ['group1', 'group2', 'aee_electrical', 'ipo', 'aswo_bc_welfare'],
    subjectHint: 'Economy',
    note: 'Shared across Group-I Paper-IV (150M), Group-II Mains Paper-II Sec-A (75M), and GSMA Unit 6.',
    filter: { subject: 'Economy', examId: 'all' },
  },
  {
    id: 'ov_society_welfare',
    title: 'Indian Society, Social Justice & Weaker Sections Acts',
    exams: ['group1', 'group2', 'aswo_bc_welfare'],
    subjectHint: 'Indian Society & Welfare',
    note: 'Direct overlap between Group-II Prelims Indian Society (30M), Group-I Polity/Social Justice, and ASWO Paper-II & III.',
    filter: { subject: 'Indian Society & Welfare', examId: 'all' },
  },
  {
    id: 'ov_science_env',
    title: 'Science & Tech, ISRO/DRDO & Environmental Protection',
    exams: ['group1', 'group2', 'aee_electrical', 'ipo', 'aswo_bc_welfare', 'eo_grade3'],
    subjectHint: 'Science & Technology',
    note: 'Shared across Group-I Paper-V (150M), Group-II Mains Paper-II Sec-B (75M), and GSMA Units 2, 7 & 8.',
    filter: { subject: 'Science & Technology', examId: 'all' },
  },
];

export default function LearningPathsView({
  syllabus,
  questions,
  sources = [],
  progress = { completedUnits: [], revised: [] },
  onToggleUnitCompleted,
  onJumpToSyllabusUnit,
  onJumpToSource,
  onExploreFilter,
}) {
  const exams = syllabus?.exams || [];
  const commonUnits = syllabus?.commonGsmaUnits || [];
  const [selectedExamId, setSelectedExamId] = useState(exams[0]?.id || 'group1');
  const [stageMode, setStageMode] = useState('all'); // all | prelims | mains
  const [expandedSubjects, setExpandedSubjects] = useState(() => new Set());

  const completedSet = useMemo(
    () => new Set(progress?.completedUnits || []),
    [progress?.completedUnits]
  );
  const revisedSet = useMemo(
    () => new Set(progress?.revised || []),
    [progress?.revised]
  );

  // Index PYQs & overlapping exams per syllabusUnitId + relatedUnitIds
  const { unitStats, unitToExams } = useMemo(() => {
    const uStats = new Map();
    for (const q of questions) {
      for (const uid of getQuestionUnitIds(q, true)) {
        if (!uStats.has(uid)) {
          uStats.set(uid, { total: 0, high: 0, repeated: 0, revised: 0 });
        }
        const entry = uStats.get(uid);
        entry.total += 1;
        if (q.weightage === 'high') entry.high += 1;
        if ((q.repeatedCount || 0) >= 2) entry.repeated += 1;
        if (revisedSet.has(q.id)) entry.revised += 1;
      }
    }

    // Map each unit ID / shared subject to all APPSC exams where it appears
    const uExams = new Map();
    for (const cu of commonUnits) {
      const uid = getUnitId(cu);
      uExams.set(uid, ['aee_electrical', 'ipo', 'aswo_bc_welfare', 'eo_grade3', 'group1', 'group2']);
    }
    for (const ex of exams) {
      for (const p of ex.papers || []) {
        for (const u of getPaperUnits(p, commonUnits)) {
          const uid = getUnitId(u);
          if (!uExams.has(uid)) uExams.set(uid, []);
          const list = uExams.get(uid);
          if (!list.includes(ex.id)) list.push(ex.id);
        }
      }
    }
    return { unitStats: uStats, unitToExams: uExams };
  }, [questions, revisedSet, exams, commonUnits]);

  const activeExam = useMemo(
    () => exams.find((e) => e.id === selectedExamId) || exams[0] || null,
    [exams, selectedExamId]
  );

  // Build exam roadmap: Exam Stats -> Ordered Subject Modules -> Ordered Topics
  const roadmap = useMemo(() => {
    if (!activeExam) return { examPct: 0, doneUnits: 0, totalUnits: 0, subjects: [] };
    const subjectBuckets = new Map();
    let totalUnits = 0;
    let doneUnits = 0;

    const getStageBucket = (stageStr = '') => {
      const s = stageStr.toLowerCase();
      return s.includes('prelim') || s.includes('screen') || s.includes('paper-i')
        ? 'prelims'
        : 'mains';
    };

    for (const paper of activeExam.papers || []) {
      const stageBucket = getStageBucket(paper.stage);
      if (stageMode !== 'all' && stageBucket !== stageMode) continue;

      for (const unit of getPaperUnits(paper, commonUnits)) {
        const uid = getUnitId(unit);
        const sub = unit.subject || 'General';
        const stats = unitStats.get(uid) || { total: 0, high: 0, repeated: 0, revised: 0 };
        const isDone = completedSet.has(uid);
        totalUnits += 1;
        if (isDone) doneUnits += 1;

        if (!subjectBuckets.has(sub)) {
          subjectBuckets.set(sub, {
            subject: sub,
            totalUnits: 0,
            doneUnits: 0,
            pyqCount: 0,
            highCount: 0,
            repeatedCount: 0,
            pyqRevised: 0,
            overlapExams: new Set(),
            topics: [],
          });
        }
        const bucket = subjectBuckets.get(sub);
        bucket.totalUnits += 1;
        if (isDone) bucket.doneUnits += 1;
        bucket.pyqCount += stats.total;
        bucket.highCount += stats.high;
        bucket.repeatedCount += stats.repeated;
        bucket.pyqRevised += stats.revised;

        // Cross-exam overlap by unit ID & matching subject across other exams
        const sharedByUnit = unitToExams.get(uid) || [];
        const matchedCluster = OVERLAP_CLUSTERS.find(
          (c) => c.subjectHint.toLowerCase() === sub.toLowerCase()
        );
        const overlapList = Array.from(
          new Set([
            ...sharedByUnit.filter((id) => id !== activeExam.id),
            ...(matchedCluster ? matchedCluster.exams.filter((id) => id !== activeExam.id) : []),
          ])
        );
        overlapList.forEach((id) => bucket.overlapExams.add(id));

        const matchingSource = (sources || []).find(
          (src) =>
            (src.exams || []).includes(activeExam.id) &&
            (src.subject || '').toLowerCase() === sub.toLowerCase()
        ) || (sources || []).find((src) => (src.exams || []).includes(activeExam.id));

        bucket.topics.push({
          unitId: uid,
          title: unit.title,
          paperName: paper.name,
          stage: paper.stage,
          stageBucket,
          isCommonGsma: Boolean(unit.isCommonGsma),
          isDone,
          stats,
          overlapExams: overlapList,
          source: matchingSource || null,
          priorityScore: stats.high * 3 + stats.repeated * 4 + stats.total + overlapList.length * 2,
        });
      }
    }

    const subjects = Array.from(subjectBuckets.values())
      .map((b) => ({
        ...b,
        pct: b.totalUnits ? Math.round((b.doneUnits / b.totalUnits) * 100) : 0,
        overlapList: Array.from(b.overlapExams),
        roiScore: b.highCount * 3 + b.repeatedCount * 4 + b.pyqCount + b.overlapExams.size * 10,
        topics: b.topics.sort((a, b2) => b2.priorityScore - a.priorityScore),
      }))
      .sort((a, b) => b.roiScore - a.roiScore);

    return {
      examPct: totalUnits ? Math.round((doneUnits / totalUnits) * 100) : 0,
      doneUnits,
      totalUnits,
      subjects,
    };
  }, [activeExam, stageMode, commonUnits, unitStats, completedSet, unitToExams, sources]);

  function toggleSubject(sub) {
    setExpandedSubjects((prev) => {
      const next = new Set(prev);
      if (next.has(sub)) next.delete(sub);
      else next.add(sub);
      return next;
    });
  }

  return (
    <div>
      <div className="section-header">
        <div>
          <h2 className="section-title">Learning Paths &amp; Overlap Roadmap</h2>
          <p className="section-subtitle">
            Priority-ordered Exam &rarr; Subject &rarr; Topic study paths ranked by PYQ weightage
            and cross-exam syllabus overlap.
          </p>
        </div>
      </div>

      {/* Exam-Level Quick Progress Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
          gap: 10,
          marginBottom: 14,
        }}
      >
        {exams.map((ex) => {
          const allUnits = (ex.papers || []).flatMap((p) => getPaperUnits(p, commonUnits));
          const done = allUnits.filter((u) => completedSet.has(getUnitId(u))).length;
          const pct = allUnits.length ? Math.round((done / allUnits.length) * 100) : 0;
          const active = ex.id === activeExam?.id;
          return (
            <button
              key={ex.id}
              type="button"
              onClick={() => {
                setSelectedExamId(ex.id);
                setExpandedSubjects(new Set());
              }}
              className="card card-pad"
              style={{
                textAlign: 'left',
                cursor: 'pointer',
                borderColor: active ? 'var(--primary)' : undefined,
                background: active ? 'var(--primary-soft)' : undefined,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <strong style={{ fontSize: '0.88rem' }}>{ex.shortName}</strong>
                <span className="badge badge-primary">{pct}%</span>
              </div>
              <div className="bar-track" style={{ height: 6, marginBottom: 4 }}>
                <div className="bar-fill-primary" style={{ width: `${pct}%`, background: 'var(--success)' }} />
              </div>
              <div className="xs muted">
                {done}/{allUnits.length} Topics &middot; Notif {ex.notificationNo}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Exam Learning Path Header */}
      {activeExam && (
        <div className="card card-pad" style={{ marginBottom: 14 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 7 }}>
                <Compass size={17} style={{ color: 'var(--primary)' }} />
                {activeExam.name} &mdash; Guided Learning Path
              </h3>
              <div className="xs muted" style={{ marginTop: 2 }}>
                {roadmap.doneUnits}/{roadmap.totalUnits} Topics Prepared ({roadmap.examPct}%) &middot; Sorted highest-ROI subjects &amp; topics first
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {[
                { id: 'all', label: 'All Stages' },
                { id: 'prelims', label: 'Prelims / Paper-I' },
                { id: 'mains', label: 'Mains / Paper-II & III' },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  className={`tab-btn ${stageMode === st.id ? 'active' : ''}`}
                  style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                  onClick={() => setStageMode(st.id)}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Subject-Level Roadmap Cards -> Expand to Topic-Level Checklist */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
        {roadmap.subjects.map((sub, idx) => {
          const isOpen = expandedSubjects.has(sub.subject) || idx === 0 && expandedSubjects.size === 0;
          return (
            <section key={sub.subject} className="card card-pad">
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div style={{ flex: '1 1 250px', minWidth: 0 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 4 }}>
                    <span className="badge badge-primary">Step {idx + 1}</span>
                    {sub.highCount > 0 && (
                      <span className="badge badge-warning">
                        <Sparkles size={11} />
                        {sub.highCount} High-Yield PYQs
                      </span>
                    )}
                    {sub.repeatedCount > 0 && (
                      <span className="badge badge-accent">
                        <Repeat size={11} />
                        {sub.repeatedCount} Repeated Across Exams
                      </span>
                    )}
                    {sub.overlapList.length > 0 && (
                      <span className="badge badge-info">
                        <GitBranch size={11} />
                        Overlaps {sub.overlapList.map((id) => getExamShortName(id)).join(', ')}
                      </span>
                    )}
                  </div>

                  <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>{sub.subject}</div>
                  <div className="xs muted" style={{ marginTop: 2 }}>
                    Topics: {sub.doneUnits}/{sub.totalUnits} ({sub.pct}%) &middot; PYQs Revised: {sub.pyqRevised}/{sub.pyqCount}
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() =>
                      onExploreFilter({
                        examId: activeExam.id,
                        includeOverlap: true,
                        subject: sub.subject,
                      })
                    }
                  >
                    <Layers size={13} />
                    Study {sub.pyqCount} PYQs
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => toggleSubject(sub.subject)}
                  >
                    {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    {isOpen ? 'Hide Topics' : `Topics (${sub.totalUnits})`}
                  </button>
                </div>
              </div>

              <div className="bar-track" style={{ height: 6, marginTop: 8 }}>
                <div className="bar-fill-primary" style={{ width: `${sub.pct}%`, background: 'var(--success)' }} />
              </div>

              {/* Topic-Level Path inside Subject */}
              {isOpen && (
                <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {sub.topics.map((t, tIdx) => (
                    <div
                      key={`${t.stage}-${t.unitId}`}
                      style={{
                        padding: '9px 11px',
                        borderRadius: 8,
                        border: `1px solid ${t.isDone ? 'var(--success)' : 'var(--border)'}`,
                        background: 'var(--bg-subtle)',
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, flex: '1 1 250px', minWidth: 0 }}>
                        <button
                          type="button"
                          onClick={() => onToggleUnitCompleted?.(t.unitId)}
                          style={{
                            background: 'none',
                            border: 'none',
                            padding: 2,
                            cursor: 'pointer',
                            color: t.isDone ? 'var(--success)' : 'var(--text-muted)',
                            marginTop: 1,
                          }}
                          aria-label="Toggle topic completion"
                        >
                          {t.isDone ? <CheckCircle2 size={17} /> : <Circle size={17} />}
                        </button>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>
                            {tIdx + 1}. {t.title}
                          </div>
                          <div className="xs muted" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 3 }}>
                            <span>{t.stage}</span>
                            <span>PYQs: {t.stats.revised}/{t.stats.total} ({t.stats.high} high)</span>
                            {t.overlapExams.length > 0 && (
                              <span style={{ color: 'var(--info)' }}>
                                Also in: {t.overlapExams.map((id) => getExamShortName(id)).join(', ')}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => onJumpToSyllabusUnit?.(activeExam.id, t.unitId)}
                        >
                          Syllabus &amp; Notes
                        </button>
                        {t.source && (
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => onJumpToSource?.(t.source.id)}
                          >
                            <BookOpen size={12} />
                            Source
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          onClick={() =>
                            onExploreFilter({
                              examId: activeExam.id,
                              includeOverlap: true,
                              syllabusUnitId: t.unitId,
                            })
                          }
                        >
                          PYQs
                          <ArrowRight size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Cross-Exam Syllabus Overlap Matrix */}
      <section className="card card-pad">
        <div style={{ marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontSize: '1.03rem', display: 'flex', gap: 7, alignItems: 'center' }}>
            <GitBranch size={17} style={{ color: 'var(--info)' }} />
            Accessible Overlapping Syllabus Matrix Across APPSC Exams
          </h3>
          <p className="xs muted" style={{ margin: '2px 0 0' }}>
            Master these shared clusters once to unlock simultaneous progress across 3 to 6 applied exams.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 }}>
          {OVERLAP_CLUSTERS.map((cl) => (
            <div key={cl.id} className="unit-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.92rem', marginBottom: 4 }}>{cl.title}</div>
                <p className="xs muted" style={{ margin: '0 0 8px' }}>{cl.note}</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {cl.exams.map((eid) => (
                    <span key={eid} className="badge badge-info">
                      {getExamShortName(eid)}
                    </span>
                  ))}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                style={{ alignSelf: 'flex-start' }}
                onClick={() => onExploreFilter(cl.filter)}
              >
                Open Unified PYQs
                <ArrowRight size={13} />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
