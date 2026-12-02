import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Compass,
  FileText,
  GraduationCap,
  Layers,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  getCanonicalPaperLabel,
  getExamShortName,
  getOptionLetter,
} from '../lib/constants';

const MS_7_DAYS = 7 * 24 * 60 * 60 * 1000;

/**
 * Beginner Command Center, Resume Card, Mistake Revisit Deck,
 * Spaced-Revision Queue (7+ days), and Personal Micro-Notes Vault.
 */
export default function TodayRevisionView({
  questions = [],
  syllabus = { exams: [], commonGsmaUnits: [] },
  progress = {},
  onNavigateTab,
  onExploreFilter,
  onRecordAttempt,
  onToggleRevised,
  onToggleBookmark,
  onSaveNote,
  onResumeSession,
}) {
  const [deckTab, setDeckTab] = useState('mistakes'); // mistakes | bookmarks | due | notes
  const [revealedIds, setRevealedIds] = useState(() => new Set());
  const [draftNotes, setDraftNotes] = useState({});
  const [savedNoticeId, setSavedNoticeId] = useState('');

  const attempts = progress?.attempts || {};
  const notesMap = progress?.notes || {};
  const revisedAtMap = progress?.revisedAt || {};
  const bookmarkSet = useMemo(() => new Set(progress?.bookmarks || []), [progress?.bookmarks]);
  const revisedSet = useMemo(() => new Set(progress?.revised || []), [progress?.revised]);
  const completedSet = useMemo(() => new Set(progress?.completedUnits || []), [progress?.completedUnits]);
  const mockHistory = Array.isArray(progress?.mockHistory) ? progress.mockHistory : [];

  const qById = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);

  // 1. Derive Mistake Queue, Due Revision Queue, Notes List & Subject Accuracy
  const {
    wrongQuestions,
    bookmarkedQuestions,
    dueRevisionQuestions,
    notedEntries,
    weakSubjects,
    basicsReadyCount,
  } = useMemo(() => {
    const now = Date.now();
    const wrong = [];
    const bookmarked = [];
    const due = [];
    const subjAcc = new Map();

    for (const q of questions) {
      const att = attempts[q.id];
      if (att) {
        const sub = q.subject || 'General';
        if (!subjAcc.has(sub)) subjAcc.set(sub, { subject: sub, right: 0, wrong: 0 });
        const sa = subjAcc.get(sub);
        if (att.isCorrect === true) sa.right += 1;
        else if (att.isCorrect === false) {
          sa.wrong += 1;
          wrong.push({ q, att });
        }
      }
      if (bookmarkSet.has(q.id)) {
        bookmarked.push(q);
      }
      if (revisedSet.has(q.id)) {
        const ts = revisedAtMap[q.id] || 0;
        if (!ts || now - ts >= MS_7_DAYS) {
          due.push({ q, revisedAt: ts });
        }
      }
    }

    wrong.sort((a, b) => (b.att?.at || 0) - (a.att?.at || 0));

    const noted = Object.entries(notesMap)
      .filter(([, val]) => Boolean(val?.text?.trim()))
      .map(([id, val]) => ({
        id,
        text: val.text,
        updatedAt: val.updatedAt || 0,
        question: qById.get(id) || null,
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt);

    const weak = Array.from(subjAcc.values())
      .map((s) => {
        const total = s.right + s.wrong;
        const acc = total ? Math.round((s.right / total) * 100) : 0;
        return { ...s, total, acc };
      })
      .filter((s) => s.wrong > 0)
      .sort((a, b) => a.acc - b.acc || b.wrong - a.wrong)
      .slice(0, 6);

    const bCount = Array.from(completedSet).filter((id) => String(id).startsWith('BASIC-')).length;

    return {
      wrongQuestions: wrong,
      bookmarkedQuestions: bookmarked,
      dueRevisionQuestions: due,
      notedEntries: noted,
      weakSubjects: weak,
      basicsReadyCount: bCount,
    };
  }, [questions, attempts, bookmarkSet, revisedSet, revisedAtMap, notesMap, qById, completedSet]);

  function handleSaveInlineNote(entityId) {
    const val = (draftNotes[entityId] ?? notesMap[entityId]?.text ?? '').trim();
    onSaveNote?.(entityId, val);
    setSavedNoticeId(entityId);
    setTimeout(() => setSavedNoticeId((cur) => (cur === entityId ? '' : cur)), 1500);
  }

  function renderNoteEditor(entityId) {
    const curText =
      draftNotes[entityId] !== undefined ? draftNotes[entityId] : notesMap[entityId]?.text || '';
    const isSaved = savedNoticeId === entityId;
    return (
      <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
        <input
          type="text"
          className="input"
          style={{ flex: '1 1 240px', fontSize: '0.8rem', padding: '5px 9px' }}
          placeholder="Add 1-line memory hook / Article / formula note..."
          value={curText}
          onChange={(e) => setDraftNotes((prev) => ({ ...prev, [entityId]: e.target.value }))}
        />
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => handleSaveInlineNote(entityId)}
        >
          <Save size={12} />
          {isSaved ? 'Saved ✓' : 'Save Note'}
        </button>
      </div>
    );
  }

  function renderInteractiveQuestionRow(q, att = null) {
    const isRevealed = revealedIds.has(q.id);
    const official = (q.finalAnswer || '').trim().toUpperCase();
    return (
      <div
        key={q.id}
        style={{
          padding: '12px 14px',
          borderRadius: 10,
          border: '1px solid var(--border)',
          background: 'var(--bg-subtle)',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <span className="badge badge-primary">{getExamShortName(q.examId)}</span>
            <span className="badge">
              {q.year} &middot; {getCanonicalPaperLabel(q)}
            </span>
            {q.subject && <span className="badge badge-info">{q.subject}</span>}
            {att?.isCorrect === false && (
              <span className="badge badge-warning">Your Attempt: {att.selected} (Wrong)</span>
            )}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() =>
                setRevealedIds((prev) => {
                  const next = new Set(prev);
                  if (next.has(q.id)) next.delete(q.id);
                  else next.add(q.id);
                  return next;
                })
              }
            >
              {isRevealed ? 'Hide Answer' : 'Reveal Answer'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${bookmarkSet.has(q.id) ? 'btn-accent' : ''}`}
              onClick={() => onToggleBookmark?.(q.id)}
            >
              <Bookmark size={12} fill={bookmarkSet.has(q.id) ? 'currentColor' : 'none'} />
              {bookmarkSet.has(q.id) ? 'Saved' : 'Bookmark'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${revisedSet.has(q.id) ? 'btn-primary' : ''}`}
              onClick={() => onToggleRevised?.(q.id)}
            >
              <CheckCircle2 size={12} />
              {revisedSet.has(q.id) ? 'Revised' : 'Mark Revised'}
            </button>
          </div>
        </div>

        <div style={{ fontWeight: 600, fontSize: '0.92rem', lineHeight: 1.45 }}>{q.questionText}</div>

        {Array.isArray(q.options) && q.options.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 6 }}>
            {q.options.map((opt, idx) => {
              const letter = getOptionLetter(opt, idx);
              const isAns = isRevealed && official && letter === official;
              return (
                <button
                  key={idx}
                  type="button"
                  className={`btn btn-sm ${isAns ? 'btn-primary' : ''}`}
                  style={{
                    justifyContent: 'flex-start',
                    textAlign: 'left',
                    whiteSpace: 'normal',
                    height: 'auto',
                    padding: '6px 9px',
                    ...(isAns ? { background: 'var(--success)', borderColor: 'var(--success)' } : {}),
                  }}
                  onClick={() => {
                    const correct = official ? letter === official : null;
                    onRecordAttempt?.(q.id, letter, correct);
                    setRevealedIds((prev) => new Set(prev).add(q.id));
                  }}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        )}

        {isRevealed && (
          <div
            className="xs"
            style={{
              padding: '8px 10px',
              borderRadius: 8,
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              lineHeight: 1.5,
            }}
          >
            <div>
              <strong>Official Answer:</strong> {official || 'See explanation'}
              {q.sourceChapter ? ` | Citation: ${q.sourceChapter}` : ''}
            </div>
            {q.explanation && <div className="muted" style={{ marginTop: 3 }}>{q.explanation}</div>}
          </div>
        )}

        {renderNoteEditor(q.id)}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header + Beginner Daily Funnel */}
      <div className="section-header" style={{ marginBottom: 0 }}>
        <div>
          <h2 className="section-title">Today &amp; Mistake Revision Hub</h2>
          <p className="section-subtitle">
            Beginner-friendly daily loop: fix yesterday&apos;s mistakes, review 1-line memory notes, check weak subjects, and launch focused timed mocks.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {progress?.lastSession?.label && (
            <button
              type="button"
              className="btn btn-sm btn-accent"
              onClick={() => onResumeSession?.(progress.lastSession)}
              title="Resume where you left off across desktop/mobile"
            >
              <Play size={13} />
              Resume: {progress.lastSession.label}
            </button>
          )}
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => onNavigateTab?.('basics')}
          >
            <GraduationCap size={14} />
            Start Step 0 Basics ({basicsReadyCount}/7)
          </button>
        </div>
      </div>

      {/* 4-Step Beginner Preparation Strip */}
      <section className="card card-pad">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: 10,
          }}
        >
          <div className="unit-card">
            <div className="badge badge-primary" style={{ marginBottom: 4 }}>1. Basics First</div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Step 0 Prerequisites ({basicsReadyCount}/7)</div>
            <p className="xs muted" style={{ margin: '4px 0 8px' }}>
              Build math, polity, timeline &amp; technical basics before reading big textbooks.
            </p>
            <button type="button" className="btn btn-sm" onClick={() => onNavigateTab?.('basics')}>
              Open Basics
              <ArrowRight size={12} />
            </button>
          </div>

          <div className="unit-card">
            <div className="badge badge-info" style={{ marginBottom: 4 }}>2. Book Order</div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Study Paths &amp; Homework</div>
            <p className="xs muted" style={{ margin: '4px 0 8px' }}>
              Exact Drive PDFs vs paperback chapters per subject + 1-click Homework export.
            </p>
            <button type="button" className="btn btn-sm" onClick={() => onNavigateTab?.('paths')}>
              <Compass size={12} />
              Study Paths
            </button>
          </div>

          <div className="unit-card">
            <div className="badge badge-warning" style={{ marginBottom: 4 }}>3. Daily Drill</div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Topic PYQs &amp; -1/3 Mocks</div>
            <p className="xs muted" style={{ margin: '4px 0 8px' }}>
              Solve 25 topic questions or start a timed 25Q sprint with negative marking.
            </p>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => onExploreFilter?.({ resetOthers: true, filters: { unattemptedOnly: true } })}
            >
              <Target size={12} />
              Practice Unseen PYQs
            </button>
          </div>

          <div className="unit-card">
            <div className="badge badge-accent" style={{ marginBottom: 4 }}>4. Revisit Loop</div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
              {wrongQuestions.length} Mistakes &middot; {notedEntries.length} Notes
            </div>
            <p className="xs muted" style={{ margin: '4px 0 8px' }}>
              Every wrong answer lands here automatically for rapid retry &amp; memory notes.
            </p>
            <button
              type="button"
              className="btn btn-sm"
              disabled={wrongQuestions.length === 0}
              onClick={() =>
                onExploreFilter?.({ resetOthers: true, filters: { wrongOnly: true } })
              }
            >
              <RotateCcw size={12} />
              Drill Mistakes ({wrongQuestions.length})
            </button>
          </div>
        </div>
      </section>

      {/* Weak Subjects + Recent Timed Mock Scores */}
      {(weakSubjects.length > 0 || mockHistory.length > 0) && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: 12,
          }}
        >
          {weakSubjects.length > 0 && (
            <section className="card card-pad">
              <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                <AlertCircle size={16} style={{ color: 'var(--warning)' }} />
                Weakest Subjects by Accuracy (Fix First)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {weakSubjects.map((w) => (
                  <div
                    key={w.subject}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      padding: '6px 9px',
                      borderRadius: 8,
                      background: 'var(--bg-subtle)',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div className="xs" style={{ fontWeight: 700 }}>{w.subject}</div>
                      <div className="xs muted">
                        Accuracy: {w.acc}% ({w.right}/{w.total}) &middot; {w.wrong} wrong
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() =>
                        onExploreFilter?.({
                          resetOthers: true,
                          filters: { subject: w.subject, wrongOnly: true },
                        })
                      }
                    >
                      Fix {w.wrong}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {mockHistory.length > 0 && (
            <section className="card card-pad">
              <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Clock size={16} style={{ color: 'var(--primary)' }} />
                Recent Timed Mini-Mocks (-1/3 Negative Marking)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {mockHistory.slice(0, 5).map((m) => (
                  <div
                    key={m.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                      padding: '7px 10px',
                      borderRadius: 8,
                      background: 'var(--bg-subtle)',
                    }}
                  >
                    <div className="xs">
                      <div style={{ fontWeight: 700 }}>{m.title || 'Timed Mini-Mock'}</div>
                      <div className="muted">
                        Right: {m.correct} | Wrong: {m.wrong} | Skipped: {m.skipped} ({Math.round((m.durationSec || 0) / 60)}m)
                      </div>
                    </div>
                    <span className="badge badge-primary" style={{ fontWeight: 700 }}>
                      Net: {Number(m.netScore || 0).toFixed(2)} / {m.total}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Quick Revision Deck: Wrong Answers | Bookmarked | Due 7d+ | Saved Micro-Notes */}
      <section className="card card-pad">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            marginBottom: 12,
          }}
        >
          <div className="tabs-scroll" style={{ marginBottom: 0 }}>
            {[
              { id: 'mistakes', label: `Wrong Answers (${wrongQuestions.length})` },
              { id: 'bookmarks', label: `Bookmarked Hard (${bookmarkedQuestions.length})` },
              { id: 'due', label: `Due for Revision (${dueRevisionQuestions.length})` },
              { id: 'notes', label: `My Micro-Notes (${notedEntries.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                className={`tab-btn ${deckTab === t.id ? 'active' : ''}`}
                onClick={() => setDeckTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {deckTab === 'mistakes' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {wrongQuestions.length === 0 ? (
              <div className="xs muted" style={{ padding: '14px 4px' }}>
                No active wrong attempts recorded yet. Try <strong>Self-Test</strong> or a{' '}
                <strong>Timed Mini-Mock</strong> in <em>PYQ Practice</em> — any mistake will appear right here automatically for rapid retry and 1-line notes.
              </div>
            ) : (
              wrongQuestions.slice(0, 20).map(({ q, att }) => renderInteractiveQuestionRow(q, att))
            )}
          </div>
        )}

        {deckTab === 'bookmarks' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {bookmarkedQuestions.length === 0 ? (
              <div className="xs muted" style={{ padding: '14px 4px' }}>
                No bookmarked questions yet. Tap <strong>Bookmark</strong> on tricky PYQs during practice to pin them into this quick-revision list.
              </div>
            ) : (
              bookmarkedQuestions.slice(0, 20).map((q) => renderInteractiveQuestionRow(q, attempts[q.id]))
            )}
          </div>
        )}

        {deckTab === 'due' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {dueRevisionQuestions.length === 0 ? (
              <div className="xs muted" style={{ padding: '14px 4px' }}>
                No questions currently overdue for spaced revision (7+ days since last <em>Mark Revised</em>).
              </div>
            ) : (
              dueRevisionQuestions
                .slice(0, 20)
                .map(({ q }) => renderInteractiveQuestionRow(q, attempts[q.id]))
            )}
          </div>
        )}

        {deckTab === 'notes' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {notedEntries.length === 0 ? (
              <div className="xs muted" style={{ padding: '14px 4px' }}>
                No personal micro-notes saved yet. Add short Article/Formula/Date memory hooks inside any PYQ detail card — they sync to your Google Sheet across devices.
              </div>
            ) : (
              notedEntries.map((item) => (
                <div
                  key={item.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: 'var(--bg-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 4 }}>
                    <span className="badge badge-primary">
                      <FileText size={11} />
                      {item.id}
                    </span>
                    {item.question?.subject && (
                      <span className="badge badge-info">{item.question.subject}</span>
                    )}
                  </div>
                  {item.question?.questionText && (
                    <div className="xs muted" style={{ marginBottom: 4 }}>
                      {item.question.questionText}
                    </div>
                  )}
                  <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{item.text}</div>
                  {renderNoteEditor(item.id)}
                </div>
              ))
            )}
          </div>
        )}
      </section>
    </div>
  );
}
