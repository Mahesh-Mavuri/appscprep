import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  ExternalLink,
  FolderOpen,
  PlayCircle,
  Search,
  Sparkles,
} from 'lucide-react';
import { EXAMS, getExamShortName, resolveReferenceUrls } from '../lib/constants';
import MultiSelectFilter from './MultiSelectFilter';

export default function SourcesView({
  sources,
  questions,
  driveConfig = { folderUrl: '', driveOnlyMode: false, sourceMappings: {}, files: [] },
  focusSourceId,
  onClearFocus,
  onSelectSourceForPyqs,
}) {
  const [search, setSearch] = useState('');
  const [examFilters, setExamFilters] = useState([]);
  const [subjectFilters, setSubjectFilters] = useState([]);
  const [highlightedId, setHighlightedId] = useState(null);

  useEffect(() => {
    if (!focusSourceId) return;
    setHighlightedId(focusSourceId);
    setSearch('');
    setExamFilters([]);
    setSubjectFilters([]);
    setTimeout(() => {
      const el = document.getElementById(`source-card-${focusSourceId}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
    onClearFocus?.();
  }, [focusSourceId, onClearFocus]);

  // Cascading: Subject options derive strictly from sources belonging to selected Exams
  const subjectOptions = useMemo(() => {
    const set = new Set();
    sources.forEach((s) => {
      if (
        examFilters.length > 0 &&
        !(Array.isArray(s.exams) && examFilters.some((id) => s.exams.includes(id)))
      ) {
        return;
      }
      if (s.subject) set.add(s.subject);
    });
    return Array.from(set).sort();
  }, [sources, examFilters]);

  // Precompute live PYQ counts, exact chapters tested & recurring concepts per sourceId
  const pyqCountBySource = useMemo(() => {
    const map = new Map();
    for (const q of questions) {
      if (!q.sourceId) continue;
      if (
        examFilters.length > 0 &&
        !examFilters.includes(q.examId) &&
        !(Array.isArray(q.examCrossRefs) && examFilters.some((id) => q.examCrossRefs.includes(id)))
      ) {
        continue;
      }
      if (!map.has(q.sourceId)) {
        map.set(q.sourceId, {
          total: 0,
          byExam: {},
          chaptersMap: new Map(),
          conceptsMap: new Map(),
        });
      }
      const entry = map.get(q.sourceId);
      entry.total += 1;
      if (q.examId) {
        entry.byExam[q.examId] = (entry.byExam[q.examId] || 0) + 1;
      }
      if (q.sourceChapter) {
        const ck = q.sourceChapter.trim();
        entry.chaptersMap.set(ck, (entry.chaptersMap.get(ck) || 0) + 1);
      }
      if (q.topic) {
        const tk = q.topic.trim();
        if (!entry.conceptsMap.has(tk)) {
          entry.conceptsMap.set(tk, { topic: tk, count: 0, years: new Set() });
        }
        const c = entry.conceptsMap.get(tk);
        c.count += 1;
        if (q.year) c.years.add(q.year);
      }
    }
    return map;
  }, [questions, examFilters]);

  const filteredSources = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return sources.filter((src) => {
      if (
        examFilters.length > 0 &&
        !(Array.isArray(src.exams) && examFilters.some((id) => src.exams.includes(id)))
      ) {
        return false;
      }
      if (subjectFilters.length > 0 && !subjectFilters.includes(src.subject)) {
        return false;
      }
      if (kw) {
        const hay = [
          src.id,
          src.title,
          src.authorOrBody,
          src.category,
          src.authority,
          src.subject,
          src.localRef,
          ...(src.chapters || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [sources, search, examFilters, subjectFilters]);

  return (
    <div>
      <div className="section-header">
        <div>
          <h2 className="section-title">Authoritative Sources &amp; Chapters</h2>
          <p className="section-subtitle">
            Bidirectional mapping between prestigious textbooks, statutory bare acts,
            official government portals &amp; APPSC PYQs.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="card card-pad" style={{ marginBottom: 14 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 10,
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
              placeholder="Search textbook, portal, act, chapter..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <MultiSelectFilter
            options={EXAMS.map((ex) => ({ value: ex.id, label: ex.shortName }))}
            selected={examFilters}
            onChange={(vals) => {
              setExamFilters(vals);
              setSubjectFilters([]);
            }}
            placeholder="All Exams"
          />

          <MultiSelectFilter
            options={subjectOptions.map((sub) => ({ value: sub, label: sub }))}
            selected={subjectFilters}
            onChange={setSubjectFilters}
            placeholder="Subjects"
          />
        </div>
      </div>

      {/* Source Cards */}
      <div className="sources-grid">
        {filteredSources.map((src) => {
          const stats = pyqCountBySource.get(src.id) || { total: 0, byExam: {} };
          const isHighlighted = highlightedId === src.id;

          return (
            <article
              key={src.id}
              id={`source-card-${src.id}`}
              className="card card-pad"
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 12,
                borderColor: isHighlighted ? 'var(--primary)' : undefined,
                boxShadow: isHighlighted
                  ? '0 0 0 3px var(--primary-soft)'
                  : undefined,
              }}
            >
              <div>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 6,
                    marginBottom: 8,
                  }}
                >
                  <span className="badge badge-primary">{src.subject}</span>
                  <span className="badge">{src.category}</span>
                  <span className="badge badge-success">
                    <Award size={11} />
                    {src.authority}
                  </span>
                </div>

                <h3 style={{ margin: '0 0 4px', fontSize: '1.03rem' }}>
                  {src.title}
                </h3>
                <div className="small muted" style={{ marginBottom: 10 }}>
                  {src.authorOrBody}
                </div>

                {/* Chapters Covered */}
                {Array.isArray(src.chapters) && src.chapters.length > 0 && (
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: 8,
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border)',
                      marginBottom: 10,
                    }}
                  >
                    <div
                      className="xs"
                      style={{
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.03em',
                        color: 'var(--text-muted)',
                        marginBottom: 5,
                      }}
                    >
                      Chapters / Modules / Sections Covered
                    </div>
                    <ul className="unit-points" style={{ marginTop: 0 }}>
                      {src.chapters.map((ch, idx) => (
                        <li key={idx}>{ch}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {Array.isArray(src.chapterLinks) && src.chapterLinks.length > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 6,
                      marginBottom: 10,
                    }}
                  >
                    {src.chapterLinks.map((cl, cIdx) => {
                      const cRes = resolveReferenceUrls(
                        { ...src, title: cl.label, localRef: cl.driveHint || src.localRef, url: cl.url },
                        driveConfig,
                        cl.url,
                        cl.label
                      );
                      if (!cRes.primaryUrl) return null;
                      return (
                        <a
                          key={cIdx}
                          href={cRes.primaryUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-sm"
                          style={{
                            textDecoration: 'none',
                            fontSize: '0.74rem',
                            padding: '4px 8px',
                            ...(cRes.isDrivePrimary
                              ? { borderColor: 'var(--success)', color: 'var(--success)' }
                              : {}),
                          }}
                        >
                          <BookOpen size={11} />
                          {cRes.isDrivePrimary && cRes.matchedDriveFile?.name
                            ? `${cl.label} (${cRes.matchedDriveFile.name})`
                            : cl.label}
                          <ExternalLink size={11} />
                        </a>
                      );
                    })}
                  </div>
                )}

                {stats.chaptersMap?.size > 0 && (
                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border)',
                      marginBottom: 8,
                    }}
                  >
                    <div
                      className="xs"
                      style={{
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: 'var(--text-muted)',
                        marginBottom: 4,
                      }}
                    >
                      High-Yield Chapters &amp; Previous Concepts Asked ({stats.total} PYQs)
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 6 }}>
                      {Array.from(stats.chaptersMap.entries())
                        .sort((a, b) => b[1] - a[1])
                        .slice(0, 4)
                        .map(([ch, cnt]) => (
                          <span key={ch} className="badge badge-primary" style={{ fontSize: '0.73rem' }}>
                            {ch} ({cnt})
                          </span>
                        ))}
                    </div>
                    {stats.conceptsMap?.size > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                        {Array.from(stats.conceptsMap.values())
                          .sort((a, b) => b.count - a.count)
                          .slice(0, 6)
                          .map((c) => (
                            <button
                              key={c.topic}
                              type="button"
                              className="badge"
                              style={{ cursor: 'pointer', fontSize: '0.72rem' }}
                              title={`Click to view ${c.count} PYQs on "${c.topic}"`}
                              onClick={() =>
                                onSelectSourceForPyqs(
                                  src.id,
                                  examFilters[0] || 'all',
                                  c.topic
                                )
                              }
                            >
                              {c.topic} ({Array.from(c.years).sort((a, b) => b - a).slice(0, 2).join(', ')}) · {c.count}
                            </button>
                          ))}
                      </div>
                    )}
                  </div>
                )}

                {src.localRef && (
                  <div
                    className="xs muted"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      marginBottom: 8,
                    }}
                  >
                    <FolderOpen size={13} />
                    <span>
                      Local Ref: <span className="mono">{src.localRef}</span>
                    </span>
                  </div>
                )}

                {src.examRecallTip && (
                  <div
                    className="xs"
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 6,
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: 'var(--primary-soft)',
                      color: 'var(--text)',
                      marginBottom: 8,
                    }}
                  >
                    <Sparkles size={13} style={{ flexShrink: 0, marginTop: 2, color: 'var(--primary)' }} />
                    <span>
                      <strong>Exam Recall Tip:</strong> {src.examRecallTip}
                    </span>
                  </div>
                )}

                {Array.isArray(src.freeLearningResources) && src.freeLearningResources.length > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 6,
                      marginBottom: 10,
                    }}
                  >
                    {src.freeLearningResources.map((res, idx) => (
                      <a
                        key={idx}
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-sm"
                        style={{
                          textDecoration: 'none',
                          fontSize: '0.75rem',
                          padding: '4px 9px',
                        }}
                      >
                        <PlayCircle size={12} />
                        {res.label}
                      </a>
                    ))}
                  </div>
                )}

                {/* Exam Applicability + Per-Exam PYQ Counts */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {(src.exams || []).map((exId) => {
                    const count = stats.byExam[exId] || 0;
                    return (
                      <button
                        key={exId}
                        type="button"
                        className="badge badge-info"
                        style={{ cursor: 'pointer' }}
                        onClick={() => onSelectSourceForPyqs(src.id, exId)}
                        title={`View ${getExamShortName(exId)} PYQs from this source`}
                      >
                        {getExamShortName(exId)}
                        {count > 0 ? `: ${count}` : ''}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Footer Links & Jump to PYQs */}
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  paddingTop: 10,
                  borderTop: '1px solid var(--border)',
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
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
                              ...(resolved.isDrivePrimary
                                ? { borderColor: 'var(--success)', color: 'var(--success)' }
                                : {}),
                            }}
                          >
                            {resolved.isDrivePrimary ? <FolderOpen size={13} /> : null}
                            {resolved.primaryLabel}
                            <ExternalLink size={13} />
                          </a>
                        )}
                        {resolved.complementUrl && (
                          <a
                            href={resolved.complementUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-sm"
                            style={{ textDecoration: 'none' }}
                          >
                            Complement
                            <ExternalLink size={13} />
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
                              borderColor: 'var(--success)',
                              color: 'var(--success)',
                            }}
                          >
                            <FolderOpen size={13} />
                            {resolved.matchedDriveFile ? 'Drive PDF' : 'Drive Backup'}
                          </a>
                        )}
                      </>
                    );
                  })()}
                </div>

                <button
                  type="button"
                  className={`btn btn-sm ${stats.total > 0 ? 'btn-primary' : ''}`}
                  onClick={() => onSelectSourceForPyqs(src.id, examFilters[0] || 'all')}
                >
                  <BookOpen size={14} />
                  View {stats.total} mapped PYQs
                  <ArrowRight size={13} />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
