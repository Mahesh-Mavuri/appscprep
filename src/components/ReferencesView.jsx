import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookMarked,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Circle,
  ExternalLink,
  FolderOpen,
  Layers,
  PlayCircle,
  Repeat,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  getPaperUnits,
  getQuestionUnitIds,
  getUnitId,
  matchSourcesForUnit,
  resolveReferenceUrls,
} from '../lib/constants';

/**
 * Portal-level Reference Hierarchy:
 *   Exam Level -> Subject Level -> Topic Level Reference
 * Covers 2026 syllabus clauses, cited PYQ chapters, authoritative textbooks/gov portals,
 * Google Drive backup folder references, free rapid-revision videos, and topic-level tracking.
 */
export default function ReferencesView({
  syllabus,
  sources = [],
  questions = [],
  progress = { completedUnits: [], revised: [] },
  driveConfig = { folderUrl: '', files: [] },
  onToggleUnitCompleted,
  onSelectUnitForPyqs,
  onJumpToSyllabusUnit,
  onJumpToSource,
}) {
  const exams = syllabus?.exams || [];
  const commonUnits = syllabus?.commonGsmaUnits || [];

  const [selectedExamId, setSelectedExamId] = useState(
    exams[0]?.id || 'group1'
  );
  const [selectedSubject, setSelectedSubject] = useState('__ALL__');
  const [statusFilter, setStatusFilter] = useState('all'); // all | pending | prepared
  const [searchTerm, setSearchTerm] = useState('');

  const completedSet = useMemo(
    () => new Set(progress?.completedUnits || []),
    [progress?.completedUnits]
  );
  const revisedSet = useMemo(
    () => new Set(progress?.revised || []),
    [progress?.revised]
  );

  // Build topic-level PYQ stats & deduplicated PYQ reference citations (primary + overlapping relatedUnitIds)
  const pyqByUnit = useMemo(() => {
    const map = new Map();
    for (const q of questions) {
      const uids = getQuestionUnitIds(q, true);
      for (const uid of uids) {
        if (!map.has(uid)) {
          map.set(uid, {
            total: 0,
            high: 0,
            revised: 0,
            repeated: 0,
            byExam: {},
            citationsMap: new Map(),
          });
        }
        const entry = map.get(uid);
        entry.total += 1;
        if (q.weightage === 'high') entry.high += 1;
        if (revisedSet.has(q.id)) entry.revised += 1;
        if (q.isRepeated || (q.repeatCount && q.repeatCount > 1)) {
          entry.repeated += 1;
        }
        if (q.examId) {
          entry.byExam[q.examId] = (entry.byExam[q.examId] || 0) + 1;
        }
        if (q.sourceTitle || q.sourceChapter || q.sourceUrl) {
          const key = `${q.sourceId || ''}|${q.sourceTitle || ''}|${q.sourceChapter || ''}`;
          if (!entry.citationsMap.has(key)) {
            entry.citationsMap.set(key, {
              sourceId: q.sourceId || '',
              sourceTitle: q.sourceTitle || '',
              sourceChapter: q.sourceChapter || '',
              sourceUrl: q.sourceUrl || '',
              count: 0,
            });
          }
          entry.citationsMap.get(key).count += 1;
        }
      }
    }
    return map;
  }, [questions, revisedSet]);

  // Build clean 3-tier hierarchy: Exam -> Subject -> Topic
  const hierarchy = useMemo(() => {
    return exams.map((exam) => {
      const subjectMap = new Map();
      let examTotalTopics = 0;
      let examPreparedTopics = 0;
      let examMappedPyqs = 0;

      for (const paper of exam.papers || []) {
        const units = getPaperUnits(paper, commonUnits);
        for (const u of units) {
          const uid = getUnitId(u);
          if (!uid) continue;
          const subj = u.subject || 'General';
          if (!subjectMap.has(subj)) {
            subjectMap.set(subj, {
              subject: subj,
              papers: new Set(),
              stages: new Set(),
              topics: [],
              preparedCount: 0,
              pyqCount: 0,
              revisedPyqCount: 0,
              matchedSourcesMap: new Map(),
            });
          }
          const subBucket = subjectMap.get(subj);
          if (paper.name) subBucket.papers.add(paper.name);
          if (paper.stage) subBucket.stages.add(paper.stage);

          const isPrepared = completedSet.has(uid);
          const uStats = pyqByUnit.get(uid) || {
            total: 0,
            high: 0,
            revised: 0,
            repeated: 0,
            byExam: {},
            citationsMap: new Map(),
          };
          const topicSources = matchSourcesForUnit(u, exam.id, sources);
          for (const s of topicSources) {
            subBucket.matchedSourcesMap.set(s.id, s);
          }

          const topCitations = Array.from(uStats.citationsMap.values())
            .sort((a, b) => b.count - a.count)
            .slice(0, 6);

          subBucket.topics.push({
            unitId: uid,
            title: u.title,
            subject: subj,
            paperId: paper.id,
            paperName: paper.name,
            stage: paper.stage,
            isCommonGsma: Boolean(u.isCommonGsma),
            detailedPoints: u.detailedPoints || (u.fullText ? [u.fullText] : []),
            isPrepared,
            pyqStats: uStats,
            citations: topCitations,
            matchedSources: topicSources,
          });

          examTotalTopics += 1;
          if (isPrepared) {
            examPreparedTopics += 1;
            subBucket.preparedCount += 1;
          }
          subBucket.pyqCount += uStats.total;
          subBucket.revisedPyqCount += uStats.revised;
          examMappedPyqs += uStats.total;
        }
      }

      const subjects = Array.from(subjectMap.values()).map((sb) => ({
        ...sb,
        papers: Array.from(sb.papers),
        stages: Array.from(sb.stages),
        matchedSources: Array.from(sb.matchedSourcesMap.values()),
        pct: sb.topics.length
          ? Math.round((sb.preparedCount / sb.topics.length) * 100)
          : 0,
      }));

      return {
        exam,
        subjects,
        totalTopics: examTotalTopics,
        preparedTopics: examPreparedTopics,
        pct: examTotalTopics
          ? Math.round((examPreparedTopics / examTotalTopics) * 100)
          : 0,
        mappedPyqs: examMappedPyqs,
      };
    });
  }, [exams, commonUnits, completedSet, pyqByUnit, sources]);

  const activeExamNode = useMemo(
    () => hierarchy.find((h) => h.exam.id === selectedExamId) || hierarchy[0],
    [hierarchy, selectedExamId]
  );

  const activeSubjectNodes = useMemo(() => {
    if (!activeExamNode) return [];
    if (selectedSubject === '__ALL__') return activeExamNode.subjects;
    return activeExamNode.subjects.filter((s) => s.subject === selectedSubject);
  }, [activeExamNode, selectedSubject]);

  const kw = searchTerm.trim().toLowerCase();

  const overallStats = useMemo(() => {
    let total = 0;
    let prepared = 0;
    let subjectTotal = 0;
    for (const h of hierarchy) {
      total += h.totalTopics;
      prepared += h.preparedTopics;
      subjectTotal += h.subjects.length;
    }
    return {
      total,
      prepared,
      subjectTotal,
      pct: total ? Math.round((prepared / total) * 100) : 0,
    };
  }, [hierarchy]);

  function handleSelectExam(examId) {
    setSelectedExamId(examId);
    setSelectedSubject('__ALL__');
    setSearchTerm('');
  }

  return (
    <div>
      {/* Header + Global Portal Summary */}
      <div className="section-header">
        <div>
          <h2 className="section-title">
            Syllabus Reference Hierarchy (Exam &rarr; Subject &rarr; Topic)
          </h2>
          <p className="section-subtitle">
            Structured study references mapped directly to 2026 syllabus clauses,
            textbook chapters, official government portals &amp; topic-level preparedness tracking.
          </p>
        </div>

        <div
          className="card card-pad"
          style={{
            minWidth: 230,
            padding: '10px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <div className="xs muted" style={{ fontWeight: 700, textTransform: 'uppercase' }}>
            Overall Portal Syllabus Preparedness
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <strong style={{ fontSize: '1.15rem', color: 'var(--primary)' }}>
              {overallStats.pct}%
            </strong>
            <span className="xs muted">
              {overallStats.prepared} / {overallStats.total} topics across{' '}
              {hierarchy.length} exams
            </span>
          </div>
          <div
            style={{
              height: 6,
              borderRadius: 999,
              background: 'var(--bg-subtle)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${overallStats.pct}%`,
                height: '100%',
                background: 'var(--success)',
                transition: 'width 0.25s ease',
              }}
            />
          </div>
        </div>
      </div>

      {/* Hierarchy Breadcrumb */}
      {activeExamNode && (
        <div
          className="card"
          style={{
            padding: '10px 14px',
            marginBottom: 14,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 6,
            fontSize: '0.84rem',
          }}
        >
          <span className="muted" style={{ fontWeight: 600 }}>
            Hierarchy:
          </span>
          <span className="badge badge-primary">
            Level 1: {activeExamNode.exam.shortName}
          </span>
          <ChevronRight size={14} className="muted" />
          <button
            type="button"
            className="badge badge-info"
            style={{ cursor: 'pointer', border: 'none' }}
            onClick={() => setSelectedSubject('__ALL__')}
          >
            Level 2:{' '}
            {selectedSubject === '__ALL__'
              ? `All ${activeExamNode.subjects.length} Subjects`
              : selectedSubject}
          </button>
          <ChevronRight size={14} className="muted" />
          <span className="badge">Level 3: Topic References &amp; Tracker</span>
        </div>
      )}

      {/* LEVEL 1: EXAM LEVEL */}
      <div style={{ marginBottom: 18 }}>
        <div
          className="xs muted"
          style={{
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            marginBottom: 8,
          }}
        >
          Level 1 &mdash; Select Exam
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 10,
          }}
        >
          {hierarchy.map((node) => {
            const isActive = activeExamNode?.exam.id === node.exam.id;
            return (
              <button
                key={node.exam.id}
                type="button"
                onClick={() => handleSelectExam(node.exam.id)}
                className="card card-pad"
                style={{
                  textAlign: 'left',
                  cursor: 'pointer',
                  borderColor: isActive ? 'var(--primary)' : undefined,
                  background: isActive ? 'var(--primary-soft)' : undefined,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <strong style={{ fontSize: '0.94rem', color: 'var(--text)' }}>
                    {node.exam.shortName}
                  </strong>
                  <span
                    className={`badge ${
                      node.pct === 100
                        ? 'badge-success'
                        : node.pct > 0
                        ? 'badge-primary'
                        : ''
                    }`}
                  >
                    {node.pct}%
                  </span>
                </div>
                <div className="xs muted">
                  Notif {node.exam.notificationNo} &middot;{' '}
                  {node.subjects.length} Subjects &middot; {node.totalTopics}{' '}
                  Topics
                </div>
                <div
                  style={{
                    height: 5,
                    borderRadius: 999,
                    background: 'var(--bg-subtle)',
                    overflow: 'hidden',
                    marginTop: 2,
                  }}
                >
                  <div
                    style={{
                      width: `${node.pct}%`,
                      height: '100%',
                      background:
                        node.pct === 100 ? 'var(--success)' : 'var(--primary)',
                    }}
                  />
                </div>
                <div className="xs muted">
                  {node.preparedTopics}/{node.totalTopics} topics prepared
                  &middot; {node.mappedPyqs} mapped PYQs
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* LEVEL 2: SUBJECT LEVEL */}
      {activeExamNode && (
        <div style={{ marginBottom: 18 }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              marginBottom: 8,
            }}
          >
            <div
              className="xs muted"
              style={{
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              Level 2 &mdash; Subjects in {activeExamNode.exam.shortName} (
              {activeExamNode.subjects.length})
            </div>
            {selectedSubject !== '__ALL__' && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setSelectedSubject('__ALL__')}
              >
                Show All Subjects
              </button>
            )}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
              gap: 10,
            }}
          >
            {activeExamNode.subjects.map((sub) => {
              const isSelected = selectedSubject === sub.subject;
              return (
                <button
                  key={sub.subject}
                  type="button"
                  onClick={() =>
                    setSelectedSubject(isSelected ? '__ALL__' : sub.subject)
                  }
                  className="card card-pad"
                  style={{
                    textAlign: 'left',
                    cursor: 'pointer',
                    borderColor: isSelected ? 'var(--primary)' : undefined,
                    boxShadow: isSelected
                      ? '0 0 0 2px var(--primary-soft)'
                      : undefined,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 8,
                    }}
                  >
                    <strong style={{ fontSize: '0.9rem', color: 'var(--text)' }}>
                      {sub.subject}
                    </strong>
                    <span
                      className={`badge ${
                        sub.pct === 100
                          ? 'badge-success'
                          : sub.pct > 0
                          ? 'badge-info'
                          : ''
                      }`}
                    >
                      {sub.preparedCount}/{sub.topics.length}
                    </span>
                  </div>
                  <div className="xs muted">
                    {sub.stages.join(' · ')} &middot; {sub.pyqCount} PYQs
                  </div>
                  <div
                    style={{
                      height: 5,
                      borderRadius: 999,
                      background: 'var(--bg-subtle)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${sub.pct}%`,
                        height: '100%',
                        background:
                          sub.pct === 100 ? 'var(--success)' : 'var(--primary)',
                      }}
                    />
                  </div>
                  <div className="xs muted">
                    {sub.matchedSources.length} reference source
                    {sub.matchedSources.length === 1 ? '' : 's'} linked
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* LEVEL 3: TOPIC LEVEL REFERENCES & PROGRESS */}
      {activeExamNode && (
        <div>
          <div className="card card-pad" style={{ marginBottom: 14 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: 10,
                alignItems: 'center',
              }}
            >
              <div style={{ position: 'relative' }}>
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
                  placeholder="Filter topics, syllabus clauses, chapters or books..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <select
                className="select"
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
              >
                <option value="__ALL__">
                  All Subjects in {activeExamNode.exam.shortName}
                </option>
                {activeExamNode.subjects.map((s) => (
                  <option key={s.subject} value={s.subject}>
                    {s.subject} ({s.preparedCount}/{s.topics.length})
                  </option>
                ))}
              </select>

              <select
                className="select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Topic Statuses</option>
                <option value="pending">Pending Topics Only</option>
                <option value="prepared">Prepared Topics Only</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {activeSubjectNodes.map((subNode) => {
              const filteredTopics = subNode.topics.filter((t) => {
                if (statusFilter === 'pending' && t.isPrepared) return false;
                if (statusFilter === 'prepared' && !t.isPrepared) return false;
                if (kw) {
                  const hay = [
                    t.unitId,
                    t.title,
                    t.subject,
                    t.paperName,
                    ...t.detailedPoints,
                    ...t.matchedSources.flatMap((s) => [
                      s.title,
                      s.authorOrBody,
                      ...(s.chapters || []),
                    ]),
                    ...t.citations.flatMap((c) => [
                      c.sourceTitle,
                      c.sourceChapter,
                    ]),
                  ]
                    .filter(Boolean)
                    .join(' ')
                    .toLowerCase();
                  if (!hay.includes(kw)) return false;
                }
                return true;
              });

              if (filteredTopics.length === 0) return null;

              return (
                <section
                  key={subNode.subject}
                  className="card card-pad"
                  style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
                >
                  {/* Subject Level Banner */}
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      paddingBottom: 10,
                      borderBottom: '1px solid var(--border)',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          gap: 8,
                        }}
                      >
                        <BookMarked size={17} style={{ color: 'var(--primary)' }} />
                        <h3 style={{ margin: 0, fontSize: '1.06rem' }}>
                          {subNode.subject}
                        </h3>
                        <span className="badge badge-primary">
                          {subNode.preparedCount}/{subNode.topics.length} Topics
                          Prepared ({subNode.pct}%)
                        </span>
                      </div>
                      <div className="xs muted" style={{ marginTop: 3 }}>
                        Papers: {subNode.papers.join(' · ')} &middot;{' '}
                        {subNode.pyqCount} Mapped PYQs ({subNode.revisedPyqCount}{' '}
                        Revised)
                      </div>
                    </div>

                    {/* Subject-Level Quick Source Pills */}
                    {subNode.matchedSources.length > 0 && (
                      <div
                        style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}
                      >
                        {subNode.matchedSources.map((src) => (
                          <button
                            key={src.id}
                            type="button"
                            className="badge badge-info"
                            style={{ cursor: 'pointer', border: 'none' }}
                            onClick={() => onJumpToSource?.(src.id)}
                            title={`Open ${src.title} in Sources`}
                          >
                            <Award size={11} />
                            {src.title}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Topic Level Cards inside this Subject */}
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 12,
                    }}
                  >
                    {filteredTopics.map((topic) => (
                      <article
                        key={`${activeExamNode.exam.id}-${topic.unitId}`}
                        style={{
                          padding: 14,
                          borderRadius: 12,
                          border: `1px solid ${
                            topic.isPrepared
                              ? 'var(--success)'
                              : 'var(--border)'
                          }`,
                          background: 'var(--bg-subtle)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 10,
                        }}
                      >
                        {/* Topic Header + Progress Toggle */}
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            gap: 10,
                          }}
                        >
                          <div style={{ flex: '1 1 280px' }}>
                            <div
                              style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: 6,
                                marginBottom: 4,
                              }}
                            >
                              <span className="badge mono">{topic.unitId}</span>
                              {topic.isCommonGsma && (
                                <span className="badge badge-info">
                                  Shared Common GSMA
                                </span>
                              )}
                              {topic.pyqStats.total > 0 && (
                                <span className="badge badge-primary">
                                  {topic.pyqStats.total} PYQs (
                                  {topic.pyqStats.revised} revised)
                                </span>
                              )}
                              {topic.pyqStats.repeated > 0 && (
                                <span className="badge badge-warning">
                                  <Repeat size={11} />
                                  {topic.pyqStats.repeated} Repeated Across Exams
                                </span>
                              )}
                            </div>
                            <h4 style={{ margin: '2px 0', fontSize: '0.98rem' }}>
                              {topic.title}
                            </h4>
                            <div className="xs muted">
                              {topic.stage} &mdash; {topic.paperName}
                            </div>
                          </div>

                          <button
                            type="button"
                            className={`btn btn-sm ${
                              topic.isPrepared ? 'btn-primary' : ''
                            }`}
                            style={
                              topic.isPrepared
                                ? {
                                    background: 'var(--success)',
                                    borderColor: 'var(--success)',
                                  }
                                : undefined
                            }
                            onClick={() => onToggleUnitCompleted?.(topic.unitId)}
                          >
                            {topic.isPrepared ? (
                              <>
                                <CheckCircle2 size={14} />
                                Prepared ✓
                              </>
                            ) : (
                              <>
                                <Circle size={14} />
                                Mark Topic Prepared
                              </>
                            )}
                          </button>
                        </div>

                        {/* Verbatim Syllabus Clauses to Cover */}
                        {topic.detailedPoints.length > 0 && (
                          <div
                            style={{
                              padding: '8px 10px',
                              borderRadius: 8,
                              background: 'var(--bg-elevated)',
                              border: '1px solid var(--border)',
                            }}
                          >
                            <div
                              className="xs muted"
                              style={{ fontWeight: 700, marginBottom: 4 }}
                            >
                              Syllabus Clauses to Cover:
                            </div>
                            <ul
                              className="unit-points"
                              style={{ marginTop: 0, marginBottom: 0 }}
                            >
                              {topic.detailedPoints.map((pt, i) => (
                                <li key={i}>{pt}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* PYQ-Cited Specific Chapters & URLs */}
                        {topic.citations.length > 0 && (
                          <div>
                            <div
                              className="xs muted"
                              style={{ fontWeight: 700, marginBottom: 6 }}
                            >
                              Exact Topic Chapters &amp; Official Citations from PYQs:
                            </div>
                            <div
                              style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: 6,
                              }}
                            >
                              {topic.citations.map((cit, idx) => {
                                const matchedSrc = sources.find((s) => s.id === cit.sourceId);
                                const citRes = resolveReferenceUrls(
                                  matchedSrc || { id: cit.sourceId, title: cit.sourceTitle, url: cit.sourceUrl },
                                  driveConfig,
                                  cit.sourceUrl
                                );
                                return citRes.primaryUrl ? (
                                  <a
                                    key={idx}
                                    href={citRes.primaryUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn btn-sm"
                                    style={{
                                      textDecoration: 'none',
                                      fontSize: '0.76rem',
                                      padding: '4px 9px',
                                      ...(citRes.isDrivePrimary
                                        ? { borderColor: 'var(--success)', color: 'var(--success)' }
                                        : {}),
                                    }}
                                  >
                                    <BookOpen size={12} />
                                    {cit.sourceTitle}
                                    {cit.sourceChapter
                                      ? ` — ${cit.sourceChapter}`
                                      : ''}{' '}
                                    ({cit.count}){citRes.isDrivePrimary ? ' · My Drive' : ''}
                                    <ExternalLink size={11} />
                                  </a>
                                ) : (
                                  <span key={idx} className="badge">
                                    {cit.sourceTitle}
                                    {cit.sourceChapter
                                      ? ` — ${cit.sourceChapter}`
                                      : ''}{' '}
                                    ({cit.count})
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Matched Authoritative Textbooks, Portals & Free Videos */}
                        {topic.matchedSources.length > 0 && (
                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 8,
                            }}
                          >
                            <div className="xs muted" style={{ fontWeight: 700 }}>
                              Authoritative Textbooks, Official Portals &amp; Free Web/Video Guides:
                            </div>
                            {topic.matchedSources.map((src) => (
                              <div
                                key={src.id}
                                style={{
                                  padding: '9px 11px',
                                  borderRadius: 8,
                                  background: 'var(--bg-elevated)',
                                  border: '1px solid var(--border)',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: 6,
                                }}
                              >
                                <div
                                  style={{
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: 6,
                                  }}
                                >
                                  <div>
                                    <strong style={{ fontSize: '0.86rem' }}>
                                      {src.title}
                                    </strong>{' '}
                                    <span className="xs muted">
                                      ({src.authorOrBody})
                                    </span>
                                  </div>
                                  <div
                                    style={{
                                      display: 'flex',
                                      flexWrap: 'wrap',
                                      gap: 6,
                                    }}
                                  >
                                    {(() => {
                                      const resolved = resolveReferenceUrls(src, driveConfig);
                                      return (
                                        <>
                                          {resolved.primaryUrl && (
                                            <a
                                              href={resolved.primaryUrl}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="btn btn-sm"
                                              style={{
                                                textDecoration: 'none',
                                                fontSize: '0.73rem',
                                                padding: '3px 8px',
                                                ...(resolved.isDrivePrimary
                                                  ? { borderColor: 'var(--success)', color: 'var(--success)' }
                                                  : {}),
                                              }}
                                            >
                                              {resolved.isDrivePrimary ? <FolderOpen size={11} /> : null}
                                              {resolved.primaryLabel}
                                              <ExternalLink size={11} />
                                            </a>
                                          )}
                                          {resolved.complementUrl && (
                                            <a
                                              href={resolved.complementUrl}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="btn btn-sm"
                                              style={{
                                                textDecoration: 'none',
                                                fontSize: '0.73rem',
                                                padding: '3px 8px',
                                              }}
                                            >
                                              Complement
                                              <ExternalLink size={11} />
                                            </a>
                                          )}
                                          {resolved.driveFallbackUrl && (
                                            <a
                                              href={resolved.driveFallbackUrl}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="btn btn-sm"
                                              title={
                                                resolved.matchedDriveFile
                                                  ? `Open Google Drive PDF: ${resolved.matchedDriveFile.name}`
                                                  : 'Open your Google Drive Reference Folder'
                                              }
                                              style={{
                                                textDecoration: 'none',
                                                fontSize: '0.73rem',
                                                padding: '3px 8px',
                                                borderColor: 'var(--success)',
                                                color: 'var(--success)',
                                              }}
                                            >
                                              <FolderOpen size={11} />
                                              {resolved.matchedDriveFile ? 'Drive PDF' : 'Drive Backup'}
                                            </a>
                                          )}
                                        </>
                                      );
                                    })()}
                                  </div>
                                </div>

                                {Array.isArray(src.chapters) &&
                                  src.chapters.length > 0 && (
                                    <div className="xs muted">
                                      <strong>Key Chapters:</strong>{' '}
                                      {src.chapters.slice(0, 3).join(' • ')}
                                    </div>
                                  )}

                                {src.examRecallTip && (
                                  <div
                                    className="xs"
                                    style={{
                                      display: 'flex',
                                      gap: 5,
                                      alignItems: 'flex-start',
                                      color: 'var(--text)',
                                    }}
                                  >
                                    <Sparkles
                                      size={12}
                                      style={{
                                        color: 'var(--primary)',
                                        marginTop: 2,
                                        flexShrink: 0,
                                      }}
                                    />
                                    <span>{src.examRecallTip}</span>
                                  </div>
                                )}

                                {Array.isArray(src.freeLearningResources) &&
                                  src.freeLearningResources.length > 0 && (
                                    <div
                                      style={{
                                        display: 'flex',
                                        flexWrap: 'wrap',
                                        gap: 6,
                                      }}
                                    >
                                      {src.freeLearningResources.map(
                                        (res, rIdx) => (
                                          <a
                                            key={rIdx}
                                            href={res.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="badge badge-info"
                                            style={{
                                              textDecoration: 'none',
                                              display: 'inline-flex',
                                              alignItems: 'center',
                                              gap: 4,
                                            }}
                                          >
                                            <PlayCircle size={11} />
                                            {res.label}
                                          </a>
                                        )
                                      )}
                                    </div>
                                  )}
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Topic Action Buttons */}
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: 8,
                            paddingTop: 6,
                            borderTop: '1px solid var(--border)',
                          }}
                        >
                          <button
                            type="button"
                            className="btn btn-sm btn-primary"
                            onClick={() =>
                              onSelectUnitForPyqs?.(
                                activeExamNode.exam.id,
                                topic.unitId
                              )
                            }
                          >
                            Practice {topic.pyqStats.total} Topic PYQs
                            <ArrowRight size={13} />
                          </button>

                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() =>
                              onJumpToSyllabusUnit?.(
                                topic.isCommonGsma
                                  ? 'common_gsma'
                                  : activeExamNode.exam.id,
                                topic.unitId
                              )
                            }
                          >
                            <Layers size={13} />
                            Open in Syllabus Hub
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
