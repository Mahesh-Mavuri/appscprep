import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Circle,
  GitBranch,
  Layers,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  EXAMS,
  KEY_STATUS_META,
  YEAR_MAX,
  YEAR_MIN,
  getExamShortName,
  getPaperUnits,
  getQuestionUnitIds,
  getUnitId,
  matchesExam,
} from '../lib/constants';

export default function AnalyticsView({
  questions,
  syllabus,
  progress,
  onToggleUnitCompleted,
  onJumpToSyllabusUnit,
  onExploreFilter,
}) {
  const [selectedExam, setSelectedExam] = useState('all');
  const [includeOverlap, setIncludeOverlap] = useState(true);
  const [stageTrackerFilter, setStageTrackerFilter] = useState('all'); // all | prelims | mains

  const scopedQuestions = useMemo(() => {
    if (selectedExam === 'all') return questions;
    return questions.filter((q) =>
      matchesExam(q, selectedExam, includeOverlap)
    );
  }, [questions, selectedExam, includeOverlap]);

  const kpis = useMemo(() => {
    const total = scopedQuestions.length;
    const verified = scopedQuestions.filter(
      (q) =>
        q.keyStatus === 'verified_final_key' ||
        q.keyStatus === 'verified_web_corroborated'
    ).length;
    const highWeight = scopedQuestions.filter(
      (q) => q.weightage === 'high'
    ).length;
    const multiExam = scopedQuestions.filter(
      (q) => Array.isArray(q.examCrossRefs) && q.examCrossRefs.length >= 2
    ).length;

    const revisedSet = new Set(progress.revised || []);
    const revisedInScope = scopedQuestions.filter((q) =>
      revisedSet.has(q.id)
    ).length;

    return {
      total,
      verified,
      verifiedPct: total ? Math.round((verified / total) * 100) : 0,
      highWeight,
      highPct: total ? Math.round((highWeight / total) * 100) : 0,
      multiExam,
      revisedInScope,
      revisedPct: total ? Math.round((revisedInScope / total) * 100) : 0,
    };
  }, [scopedQuestions, progress.revised]);

  // 0. Exam -> Stage (Prelims/Mains) -> Subject -> Topic Preparedness Tracker
  const prepTracker = useMemo(() => {
    const completedSet = new Set(progress?.completedUnits || []);
    const revisedSet = new Set(progress?.revised || []);
    const commonUnits = syllabus?.commonGsmaUnits || [];
    const exams = syllabus?.exams || [];

    const classifyStageBucket = (stageStr = '') => {
      const s = stageStr.toLowerCase();
      if (s.includes('prelim') || s.includes('screen') || s.includes('paper-i')) return 'prelims';
      return 'mains';
    };

    const qByUnit = new Map();
    for (const q of questions) {
      for (const uid of getQuestionUnitIds(q, true)) {
        if (!qByUnit.has(uid)) qByUnit.set(uid, { total: 0, revised: 0 });
        const st = qByUnit.get(uid);
        st.total++;
        if (revisedSet.has(q.id)) st.revised++;
      }
    }

    const examSummaries = exams.map((ex) => {
      let totalUnits = 0;
      let doneUnits = 0;
      let pTotal = 0;
      let pDone = 0;
      let mTotal = 0;
      let mDone = 0;
      const subjectMap = new Map();
      const topicRows = [];

      for (const p of ex.papers || []) {
        const bucket = classifyStageBucket(p.stage);
        const units = getPaperUnits(p, commonUnits);
        for (const u of units) {
          const uid = getUnitId(u);
          const isDone = completedSet.has(uid);
          const pyqStat = qByUnit.get(uid) || { total: 0, revised: 0 };
          totalUnits++;
          if (isDone) doneUnits++;
          if (bucket === 'prelims') {
            pTotal++;
            if (isDone) pDone++;
          } else {
            mTotal++;
            if (isDone) mDone++;
          }

          const sub = u.subject || 'General';
          if (!subjectMap.has(sub)) {
            subjectMap.set(sub, { subject: sub, totalUnits: 0, doneUnits: 0, pyqs: 0, pyqsRevised: 0 });
          }
          const sEntry = subjectMap.get(sub);
          sEntry.totalUnits++;
          if (isDone) sEntry.doneUnits++;
          sEntry.pyqs += pyqStat.total;
          sEntry.pyqsRevised += pyqStat.revised;

          topicRows.push({
            unitId: uid,
            title: u.title,
            subject: sub,
            stage: p.stage,
            stageBucket: bucket,
            isDone,
            pyqTotal: pyqStat.total,
            pyqRevised: pyqStat.revised,
          });
        }
      }

      const exQuestions = questions.filter((q) => matchesExam(q, ex.id, includeOverlap));
      const exRevised = exQuestions.filter((q) => revisedSet.has(q.id)).length;

      return {
        examId: ex.id,
        shortName: ex.shortName || getExamShortName(ex.id),
        totalUnits,
        doneUnits,
        pct: totalUnits ? Math.round((doneUnits / totalUnits) * 100) : 0,
        prelimsPct: pTotal ? Math.round((pDone / pTotal) * 100) : null,
        prelimsDone: pDone,
        prelimsTotal: pTotal,
        mainsPct: mTotal ? Math.round((mDone / mTotal) * 100) : null,
        mainsDone: mDone,
        mainsTotal: mTotal,
        pyqTotal: exQuestions.length,
        pyqRevised: exRevised,
        subjects: Array.from(subjectMap.values()),
        topics: topicRows,
      };
    });

    const activeSummary =
      selectedExam === 'all'
        ? null
        : examSummaries.find((e) => e.examId === selectedExam) || null;

    return { examSummaries, activeSummary };
  }, [syllabus, questions, progress?.completedUnits, progress?.revised, selectedExam, includeOverlap]);

  // 1. Top Subjects
  const subjectStats = useMemo(() => {
    const map = new Map();
    for (const q of scopedQuestions) {
      const sub = q.subject || 'Other';
      if (!map.has(sub)) map.set(sub, { subject: sub, total: 0, high: 0 });
      const entry = map.get(sub);
      entry.total += 1;
      if (q.weightage === 'high') entry.high += 1;
    }
    return Array.from(map.values())
      .sort((a, b) => b.high - a.high || b.total - a.total)
      .slice(0, 10);
  }, [scopedQuestions]);

  const maxSubjectTotal = Math.max(1, ...subjectStats.map((s) => s.total));

  // 2. Top Syllabus Units
  const unitStats = useMemo(() => {
    const map = new Map();
    for (const q of scopedQuestions) {
      if (!q.syllabusUnitId) continue;
      if (!map.has(q.syllabusUnitId)) {
        map.set(q.syllabusUnitId, {
          unitId: q.syllabusUnitId,
          title: q.syllabusUnitTitle || q.syllabusUnitId,
          subject: q.subject,
          total: 0,
          high: 0,
        });
      }
      const entry = map.get(q.syllabusUnitId);
      entry.total += 1;
      if (q.weightage === 'high') entry.high += 1;
    }
    return Array.from(map.values())
      .sort((a, b) => b.high - a.high || b.total - a.total)
      .slice(0, 8);
  }, [scopedQuestions]);

  const maxUnitTotal = Math.max(1, ...unitStats.map((u) => u.total));

  // 3. 15-Year Timeline (2011-2026)
  const yearTimeline = useMemo(() => {
    const counts = new Map();
    for (let y = YEAR_MIN; y <= YEAR_MAX; y++) counts.set(y, 0);
    for (const q of scopedQuestions) {
      const y = Number(q.year);
      if (counts.has(y)) counts.set(y, counts.get(y) + 1);
    }
    return Array.from(counts.entries()).map(([year, count]) => ({
      year,
      count,
    }));
  }, [scopedQuestions]);

  const maxYearCount = Math.max(1, ...yearTimeline.map((y) => y.count));

  // 4. Key Status Breakdown
  const keyBreakdown = useMemo(() => {
    const counts = {
      verified_final_key: 0,
      verified_web_corroborated: 0,
      deleted_by_appsc: 0,
      descriptive_mains: 0,
    };
    for (const q of scopedQuestions) {
      if (counts[q.keyStatus] !== undefined) {
        counts[q.keyStatus] += 1;
      } else {
        counts.verified_final_key += 1;
      }
    }
    const total = scopedQuestions.length || 1;
    return [
      {
        key: 'verified_final_key',
        label: KEY_STATUS_META.verified_final_key.label,
        count: counts.verified_final_key,
        pct: Math.round((counts.verified_final_key / total) * 100),
        color: 'var(--success)',
      },
      {
        key: 'verified_web_corroborated',
        label: KEY_STATUS_META.verified_web_corroborated.label,
        count: counts.verified_web_corroborated,
        pct: Math.round((counts.verified_web_corroborated / total) * 100),
        color: 'var(--info)',
      },
      {
        key: 'deleted_by_appsc',
        label: KEY_STATUS_META.deleted_by_appsc.label,
        count: counts.deleted_by_appsc,
        pct: Math.round((counts.deleted_by_appsc / total) * 100),
        color: 'var(--accent)',
      },
      {
        key: 'descriptive_mains',
        label: KEY_STATUS_META.descriptive_mains.label,
        count: counts.descriptive_mains,
        pct: Math.round((counts.descriptive_mains / total) * 100),
        color: '#64748b',
      },
    ];
  }, [scopedQuestions]);

  // 5. Cross-Exam Overlap ROI (Topics appearing across 3-6 exams)
  const crossExamRoi = useMemo(() => {
    const map = new Map();
    for (const q of questions) {
      const topicKey = q.topic || q.subject;
      if (!topicKey) continue;
      if (!map.has(topicKey)) {
        map.set(topicKey, {
          topic: topicKey,
          subject: q.subject,
          exams: new Set(),
          count: 0,
          highCount: 0,
        });
      }
      const entry = map.get(topicKey);
      entry.count += 1;
      if (q.weightage === 'high') entry.highCount += 1;
      if (q.examId) entry.exams.add(q.examId);
      if (Array.isArray(q.examCrossRefs)) {
        q.examCrossRefs.forEach((eid) => entry.exams.add(eid));
      }
    }
    return Array.from(map.values())
      .map((item) => ({
        ...item,
        examList: Array.from(item.exams),
        examSpan: item.exams.size,
      }))
      .filter((item) => item.examSpan >= 2)
      .sort(
        (a, b) =>
          b.examSpan - a.examSpan ||
          b.highCount - a.highCount ||
          b.count - a.count
      )
      .slice(0, 10);
  }, [questions]);

  return (
    <div>
      <div className="section-header">
        <div>
          <h2 className="section-title">High-Weightage Heatmap &amp; Analytics</h2>
          <p className="section-subtitle">
            15-year PYQ coverage, official key verification, high-yield units &amp;
            cross-exam overlap ROI.
          </p>
        </div>
      </div>

      {/* Exam Scope Selector */}
      <div className="card card-pad" style={{ marginBottom: 14 }}>
        <div className="tabs-scroll" style={{ marginBottom: selectedExam !== 'all' ? 10 : 0 }}>
          <button
            type="button"
            className={`tab-btn ${selectedExam === 'all' ? 'active' : ''}`}
            onClick={() => setSelectedExam('all')}
          >
            All 6 Exams
          </button>
          {EXAMS.map((ex) => (
            <button
              key={ex.id}
              type="button"
              className={`tab-btn ${selectedExam === ex.id ? 'active' : ''}`}
              onClick={() => setSelectedExam(ex.id)}
            >
              {ex.shortName}
            </button>
          ))}
        </div>

        {selectedExam !== 'all' && (
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={includeOverlap}
              onChange={(e) => setIncludeOverlap(e.target.checked)}
            />
            <span>Include cross-exam overlapping syllabus PYQs</span>
          </label>
        )}
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="card kpi-card">
          <div className="kpi-value">{kpis.total}</div>
          <div className="kpi-label">Scoped PYQs</div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-value" style={{ color: 'var(--success)' }}>
            {kpis.verifiedPct}%
          </div>
          <div className="kpi-label">
            Official / Corroborated Keys ({kpis.verified})
          </div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-value" style={{ color: 'var(--accent)' }}>
            {kpis.highWeight}
          </div>
          <div className="kpi-label">
            High-Weightage PYQs ({kpis.highPct}%)
          </div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-value" style={{ color: 'var(--primary)' }}>
            {kpis.revisedPct}%
          </div>
          <div className="kpi-label">
            Your Revision Progress ({kpis.revisedInScope}/{kpis.total})
          </div>
        </div>
      </div>

      {/* Preparedness Tracker: Exam -> Prelims/Mains -> Subject -> Topic */}
      <section className="card card-pad" style={{ marginBottom: 14 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            marginBottom: 12,
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '1.03rem', display: 'flex', gap: 7, alignItems: 'center' }}>
              <Target size={17} style={{ color: 'var(--primary)' }} />
              Exam, Prelims/Mains, Subject &amp; Topic Preparedness Tracker
            </h3>
            <p className="xs muted" style={{ margin: '2px 0 0' }}>
              Click any exam card to drill into Prelims vs Mains, Subject readiness, and individual Topic completion.
            </p>
          </div>
          {prepTracker.activeSummary && (
            <div style={{ display: 'flex', gap: 6 }}>
              {['all', 'prelims', 'mains'].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`tab-btn ${stageTrackerFilter === st ? 'active' : ''}`}
                  style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                  onClick={() => setStageTrackerFilter(st)}
                >
                  {st === 'all' ? 'All Stages' : st === 'prelims' ? 'Prelims / Paper-I' : 'Mains / Paper-II & III'}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Exam-Level Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 10,
          }}
        >
          {prepTracker.examSummaries.map((ex) => {
            const isActive = selectedExam === ex.examId;
            return (
              <div
                key={ex.examId}
                onClick={() => setSelectedExam(ex.examId)}
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: `1px solid ${isActive ? 'var(--primary)' : 'var(--border)'}`,
                  background: isActive ? 'var(--primary-soft)' : 'var(--bg-subtle)',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <strong style={{ fontSize: '0.9rem' }}>{ex.shortName}</strong>
                  <span className="badge badge-primary">{ex.pct}% Topics</span>
                </div>
                <div className="bar-track" style={{ height: 7, marginBottom: 6 }}>
                  <div className="bar-fill-primary" style={{ width: `${ex.pct}%`, background: 'var(--success)' }} />
                </div>
                <div className="xs muted" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {ex.prelimsPct !== null && (
                    <span>Prelims/P-I: <strong>{ex.prelimsPct}%</strong> ({ex.prelimsDone}/{ex.prelimsTotal})</span>
                  )}
                  {ex.mainsPct !== null && (
                    <span>Mains/Subj: <strong>{ex.mainsPct}%</strong> ({ex.mainsDone}/{ex.mainsTotal})</span>
                  )}
                </div>
                <div className="xs muted" style={{ marginTop: 3 }}>
                  PYQs Revised: <strong>{ex.pyqRevised}/{ex.pyqTotal}</strong>
                </div>
              </div>
            );
          })}
        </div>

        {/* Drilldown: Subject & Topic Checklist for selected Exam */}
        {prepTracker.activeSummary && (
          <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
              {/* Subject Readiness */}
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 8 }}>
                  {prepTracker.activeSummary.shortName} &mdash; Subject Readiness
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {prepTracker.activeSummary.subjects.map((sub) => {
                    const subPct = sub.totalUnits ? Math.round((sub.doneUnits / sub.totalUnits) * 100) : 0;
                    return (
                      <div key={sub.subject} style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid var(--border)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                          <span style={{ fontWeight: 600 }}>{sub.subject}</span>
                          <span className="muted">
                            Topics {sub.doneUnits}/{sub.totalUnits} ({subPct}%) &middot; PYQs {sub.pyqsRevised}/{sub.pyqs}
                          </span>
                        </div>
                        <div className="bar-track" style={{ height: 6 }}>
                          <div className="bar-fill-primary" style={{ width: `${subPct}%`, background: 'var(--success)' }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Topic-Level Checklist */}
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 8 }}>
                  Topic / Unit Readiness ({stageTrackerFilter === 'all' ? 'All Stages' : stageTrackerFilter.toUpperCase()})
                </div>
                <div style={{ maxHeight: 280, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6, paddingRight: 4 }}>
                  {prepTracker.activeSummary.topics
                    .filter((t) => stageTrackerFilter === 'all' || t.stageBucket === stageTrackerFilter)
                    .map((t) => (
                      <div
                        key={`${t.stage}-${t.unitId}`}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          padding: '6px 9px',
                          borderRadius: 8,
                          border: '1px solid var(--border)',
                          fontSize: '0.8rem',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => onToggleUnitCompleted?.(t.unitId)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 7,
                            background: 'none',
                            border: 'none',
                            padding: 0,
                            color: 'var(--text)',
                            cursor: 'pointer',
                            textAlign: 'left',
                            minWidth: 0,
                            flex: 1,
                          }}
                        >
                          {t.isDone ? (
                            <CheckCircle2 size={15} style={{ color: 'var(--success)', flexShrink: 0 }} />
                          ) : (
                            <Circle size={15} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                          )}
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={t.title}>
                            {t.title}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="badge badge-info"
                          style={{ cursor: 'pointer', flexShrink: 0 }}
                          onClick={() => onJumpToSyllabusUnit?.(prepTracker.activeSummary.examId, t.unitId)}
                          title="Open syllabus clauses, sources & PYQs for this topic"
                        >
                          <Layers size={10} />
                          {t.pyqRevised}/{t.pyqTotal}
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Charts Grid */}
      <div className="analytics-grid">
        {/* Subject Weightage */}
        <section className="card card-pad">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 12,
            }}
          >
            <h3 style={{ margin: 0, fontSize: '1rem', display: 'flex', gap: 7, alignItems: 'center' }}>
              <BarChart3 size={17} style={{ color: 'var(--primary)' }} />
              Top High-Weightage Subjects
            </h3>
            <span className="xs muted">Amber = High Yield</span>
          </div>

          {subjectStats.length === 0 ? (
            <p className="muted small">No data for current selection.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {subjectStats.map((row) => {
                const totalPct = Math.round((row.total / maxSubjectTotal) * 100);
                const highRatio = row.total
                  ? Math.round((row.high / row.total) * 100)
                  : 0;
                return (
                  <div
                    key={row.subject}
                    className="bar-row"
                    style={{ cursor: 'pointer' }}
                    onClick={() =>
                      onExploreFilter({
                        examId: selectedExam,
                        includeOverlap,
                        subject: row.subject,
                      })
                    }
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.84rem',
                      }}
                    >
                      <span style={{ fontWeight: 600 }}>{row.subject}</span>
                      <span className="muted">
                        {row.total} PYQs ({row.high} high)
                      </span>
                    </div>
                    <div className="bar-track">
                      <div
                        className="bar-fill-primary"
                        style={{ width: `${totalPct}%`, display: 'flex' }}
                      >
                        {row.high > 0 && (
                          <div
                            className="bar-fill-high"
                            style={{ width: `${highRatio}%` }}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Top Syllabus Units */}
        <section className="card card-pad">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 12,
            }}
          >
            <h3 style={{ margin: 0, fontSize: '1rem', display: 'flex', gap: 7, alignItems: 'center' }}>
              <Sparkles size={17} style={{ color: 'var(--accent)' }} />
              Highest-Yield Syllabus Units
            </h3>
            <span className="xs muted">Click to drill down</span>
          </div>

          {unitStats.length === 0 ? (
            <p className="muted small">No mapped syllabus units yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {unitStats.map((u) => {
                const pct = Math.round((u.total / maxUnitTotal) * 100);
                return (
                  <div
                    key={u.unitId}
                    className="bar-row"
                    style={{ cursor: 'pointer' }}
                    onClick={() =>
                      onExploreFilter({
                        examId: selectedExam,
                        includeOverlap,
                        syllabusUnitId: u.unitId,
                      })
                    }
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 8,
                        fontSize: '0.82rem',
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 600,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        title={u.title}
                      >
                        {u.title}
                      </span>
                      <span className="muted" style={{ flexShrink: 0 }}>
                        {u.total} ({u.high} high)
                      </span>
                    </div>
                    <div className="bar-track">
                      <div
                        className="bar-fill-primary"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 15-Year Timeline */}
        <section className="card card-pad">
          <h3 style={{ margin: '0 0 6px', fontSize: '1rem' }}>
            15-Year PYQ Coverage Timeline (2011–2026)
          </h3>
          <p className="xs muted" style={{ margin: '0 0 8px' }}>
            Click any year bar to filter PYQ Explorer to that year.
          </p>

          <div className="timeline-bars">
            {yearTimeline.map((item) => {
              const heightPct = item.count
                ? Math.max(8, Math.round((item.count / maxYearCount) * 100))
                : 2;
              return (
                <div
                  key={item.year}
                  className="timeline-col"
                  style={{ cursor: item.count ? 'pointer' : 'default' }}
                  onClick={() => {
                    if (!item.count) return;
                    onExploreFilter({
                      examId: selectedExam,
                      includeOverlap,
                      yearFrom: item.year,
                      yearTo: item.year,
                    });
                  }}
                  title={`${item.year}: ${item.count} PYQs`}
                >
                  <span className="xs muted" style={{ fontSize: '0.66rem' }}>
                    {item.count > 0 ? item.count : ''}
                  </span>
                  <div
                    className="timeline-bar"
                    style={{
                      height: `${heightPct}%`,
                      opacity: item.count > 0 ? 1 : 0.2,
                    }}
                  />
                  <span className="timeline-year">
                    {String(item.year).slice(-2)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Key Verification Breakdown */}
        <section className="card card-pad">
          <h3 style={{ margin: '0 0 10px', fontSize: '1rem', display: 'flex', gap: 7, alignItems: 'center' }}>
            <CheckCircle2 size={17} style={{ color: 'var(--success)' }} />
            Official Key Verification Breakdown
          </h3>

          <div className="stacked-bar" style={{ marginBottom: 14 }}>
            {keyBreakdown.map((seg) =>
              seg.count > 0 ? (
                <div
                  key={seg.key}
                  style={{
                    width: `${(seg.count / (scopedQuestions.length || 1)) * 100}%`,
                    background: seg.color,
                  }}
                  title={`${seg.label}: ${seg.count} (${seg.pct}%)`}
                />
              ) : null
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {keyBreakdown.map((seg) => (
              <div
                key={seg.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '0.86rem',
                  cursor: seg.count > 0 ? 'pointer' : 'default',
                }}
                onClick={() => {
                  if (!seg.count) return;
                  onExploreFilter({
                    examId: selectedExam,
                    includeOverlap,
                    keyStatus: seg.key,
                  });
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 999,
                      background: seg.color,
                      display: 'inline-block',
                    }}
                  />
                  {seg.label}
                </span>
                <span style={{ fontWeight: 600 }}>
                  {seg.count}{' '}
                  <span className="muted" style={{ fontWeight: 400 }}>
                    ({seg.pct}%)
                  </span>
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Cross-Exam Overlap ROI */}
      <section className="card card-pad" style={{ marginTop: 14 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            marginBottom: 12,
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '1.02rem', display: 'flex', gap: 7, alignItems: 'center' }}>
              <GitBranch size={17} style={{ color: 'var(--info)' }} />
              Cross-Exam Overlap ROI (Prepare Once, Score Across 3–6 Exams)
            </h3>
            <p className="xs muted" style={{ margin: '2px 0 0' }}>
              Topics appearing across multiple APPSC exam syllabi &amp; PYQs.
            </p>
          </div>
        </div>

        {crossExamRoi.length === 0 ? (
          <p className="muted small">No multi-exam overlap data yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {crossExamRoi.map((item) => (
              <div
                key={item.topic}
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div style={{ minWidth: 0, flex: '1 1 240px' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                    {item.topic}
                  </div>
                  <div className="xs muted" style={{ marginBottom: 6 }}>
                    {item.subject} &middot; {item.count} PYQs ({item.highCount}{' '}
                    high weightage)
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    {item.examList.map((eid) => (
                      <span key={eid} className="badge badge-info">
                        {getExamShortName(eid)}
                      </span>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="badge badge-warning">
                    {item.examSpan} Exams ROI
                  </span>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() =>
                      onExploreFilter({
                        examId: 'all',
                        search: item.topic,
                      })
                    }
                  >
                    Explore
                    <ArrowUpRight size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
