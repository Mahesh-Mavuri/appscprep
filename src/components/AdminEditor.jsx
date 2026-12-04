import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FolderOpen,
  GitCommit,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
  UploadCloud,
  Users,
} from 'lucide-react';
import {
  EXAMS,
  EXAM_MAP,
  KEY_STATUS_META,
  buildSyllabusIndex,
} from '../lib/constants';
import {
  commitQuestionsToGitHub,
  fetchRecentWorkflowRuns,
  loadRepoConfig,
  loadStoredPat,
  saveRepoConfig,
  saveStoredPat,
} from '../lib/githubSync';
import {
  listDriveReferenceFiles,
  loadSheetsConfig,
  mergeProgress,
  pullProgressFromSheets,
  pushProgressToSheets,
  saveSheetsConfig,
} from '../lib/sheetsSync';

function createEmptyQuestion(examId = 'group1') {
  const exam = EXAM_MAP[examId] || EXAMS[0];
  return {
    id: `${examId}-${new Date().getFullYear()}-q-${Math.floor(100 + Math.random() * 900)}`,
    examId: exam.id,
    examName: exam.name,
    notificationNo: '',
    year: 2024,
    stage: 'Prelims',
    paper: '',
    questionNumber: 1,
    questionType: 'mcq',
    questionText: '',
    options: ['A) ', 'B) ', 'C) ', 'D) '],
    finalAnswer: 'A',
    answerExplanation: '',
    keyStatus: 'verified_final_key',
    subject: '',
    topic: '',
    syllabusUnitId: '',
    syllabusUnitTitle: '',
    weightage: 'standard',
    sourceId: '',
    sourceTitle: '',
    sourceChapter: '',
    sourceUrl: '',
    pdfOrigin: '',
    examCrossRefs: [],
    overlapNote: '',
  };
}

export default function AdminEditor({
  questions,
  syllabus,
  sources,
  dirtyCount,
  username,
  progress,
  driveConfig = { folderUrl: '', files: [], lastLoadedAt: null },
  onReplaceDriveConfig,
  onReplaceProgress,
  editingTarget,
  onClearEditingTarget,
  onUpsertQuestion,
  onDeleteQuestion,
  onMarkSynced,
}) {
  const [subTab, setSubTab] = useState('editor'); // editor | sync
  const [mode, setMode] = useState('new'); // new | edit
  const [pickSearch, setPickSearch] = useState('');
  const [form, setForm] = useState(() => createEmptyQuestion('group1'));
  const [editorMsg, setEditorMsg] = useState('');

  // GitHub PAT & Sync state
  const [patInput, setPatInput] = useState(() => loadStoredPat());
  const [patSaved, setPatSaved] = useState(() => Boolean(loadStoredPat()));
  const [repoCfg, setRepoCfg] = useState(() => loadRepoConfig());
  const [showAdvancedRepo, setShowAdvancedRepo] = useState(false);
  const [commitMsg, setCommitMsg] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState(null);
  const [syncError, setSyncError] = useState('');
  const [workflowRuns, setWorkflowRuns] = useState([]);
  const [checkingRuns, setCheckingRuns] = useState(false);

  // Personal Google Sheets Sync state
  const [sheetsCfg, setSheetsCfg] = useState(() => loadSheetsConfig(username));
  const [sheetsBusy, setSheetsBusy] = useState(false);
  const [sheetsMsg, setSheetsMsg] = useState('');
  const [sheetsErr, setSheetsErr] = useState('');

  // Google Drive Reference Backup Folder state
  const [driveUrlInput, setDriveUrlInput] = useState(driveConfig?.folderUrl || '');
  const [driveOnlyMode, setDriveOnlyMode] = useState(Boolean(driveConfig?.driveOnlyMode));
  const [sourceMappings, setSourceMappings] = useState(driveConfig?.sourceMappings || {});
  const [showDriveMapping, setShowDriveMapping] = useState(false);
  const [driveBusy, setDriveBusy] = useState(false);
  const [driveMsg, setDriveMsg] = useState('');
  const [driveErr, setDriveErr] = useState('');

  useEffect(() => {
    setDriveUrlInput(driveConfig?.folderUrl || '');
    setDriveOnlyMode(Boolean(driveConfig?.driveOnlyMode));
    setSourceMappings(driveConfig?.sourceMappings || {});
  }, [driveConfig]);

  // Multi-user Vault Secret Builder state (browser memory only, never committed)
  const [vaultUsersDraft, setVaultUsersDraft] = useState([
    { username: username || 'mahesh', password: '', role: 'admin', displayName: 'Mahesh Mavuri' },
    { username: 'study1', password: '', role: 'viewer', displayName: 'Study Partner' },
  ]);
  const [vaultCopiedMsg, setVaultCopiedMsg] = useState('');

  async function handleSaveDriveFolder(scanFiles = false) {
    setDriveErr('');
    setDriveMsg('');
    const nextCfg = {
      ...(driveConfig || { files: [], folders: [] }),
      folderUrl: driveUrlInput.trim(),
      driveOnlyMode,
      sourceMappings,
    };
    onReplaceDriveConfig?.(nextCfg);

    if (!scanFiles) {
      setDriveMsg(
        `Saved Google Drive settings${driveOnlyMode ? ' (Drive-Only Mode ON — all references now point exclusively to your Google Drive)' : ''}!`
      );
      return;
    }
    if (!sheetsCfg.webAppUrl?.trim() || !sheetsCfg.syncKey?.trim()) {
      setDriveErr('Save your Apps Script Web App URL & SYNC_KEY above first to scan your Google Drive subfolders automatically.');
      return;
    }
    setDriveBusy(true);
    try {
      const res = await listDriveReferenceFiles({
        webAppUrl: sheetsCfg.webAppUrl,
        syncKey: sheetsCfg.syncKey,
        folderUrlOrId: driveUrlInput.trim(),
      });
      const updated = {
        folderUrl: driveUrlInput.trim() || res.folderUrl || '',
        driveOnlyMode,
        sourceMappings,
        folders: res.folders || [],
        files: res.files || [],
        lastLoadedAt: new Date().toISOString(),
      };
      onReplaceDriveConfig?.(updated);
      setShowDriveMapping(true);
      setDriveMsg(
        `Scanned ${updated.files.length} PDF/file(s) across ${(updated.folders || []).length + 1} folder(s) inside "${res.folderName || 'References'}"! Map or verify any file below.`
      );
    } catch (err) {
      setDriveErr(err.message || 'Could not index Google Drive folder.');
    } finally {
      setDriveBusy(false);
    }
  }

  async function handleSaveAndSyncSheets(direction = 'both') {
    setSheetsErr('');
    setSheetsMsg('');
    if (!sheetsCfg.webAppUrl?.trim() || !sheetsCfg.syncKey?.trim()) {
      setSheetsErr('Enter both your Google Apps Script Web App URL and Sync Key first.');
      return;
    }
    saveSheetsConfig(username, sheetsCfg);
    setSheetsBusy(true);
    try {
      let nextProg = progress || { bookmarks: [], revised: [], completedUnits: [], attempts: {} };
      if (direction === 'pull' || direction === 'both') {
        const pulled = await pullProgressFromSheets({
          webAppUrl: sheetsCfg.webAppUrl,
          syncKey: sheetsCfg.syncKey,
          username,
        });
        if (pulled.found && pulled.progress) {
          nextProg = mergeProgress(nextProg, pulled.progress);
          onReplaceProgress?.(nextProg);
        }
      }
      if (direction === 'push' || direction === 'both') {
        const pushed = await pushProgressToSheets({
          webAppUrl: sheetsCfg.webAppUrl,
          syncKey: sheetsCfg.syncKey,
          username,
          progress: nextProg,
        });
        const nextCfg = { ...sheetsCfg, lastSyncedAt: pushed.savedAt || new Date().toISOString() };
        setSheetsCfg(nextCfg);
        saveSheetsConfig(username, nextCfg);
      }
      setSheetsMsg(
        `Synced cleanly with Google Sheets! (${nextProg.completedUnits?.length || 0} topics prepared, ${nextProg.revised?.length || 0} PYQs revised, ${nextProg.bookmarks?.length || 0} bookmarked)`
      );
    } catch (err) {
      setSheetsErr(err.message || 'Google Sheets sync failed.');
    } finally {
      setSheetsBusy(false);
    }
  }

  const { unitById, unitsByExam } = useMemo(
    () => buildSyllabusIndex(syllabus),
    [syllabus]
  );

  // Pre-load question when jumping from PyqExplorer "Edit" button
  useEffect(() => {
    if (!editingTarget) return;
    setSubTab('editor');
    setMode('edit');
    setForm({
      ...createEmptyQuestion(editingTarget.examId || 'group1'),
      ...editingTarget,
      options:
        Array.isArray(editingTarget.options) && editingTarget.options.length > 0
          ? [...editingTarget.options]
          : ['A) ', 'B) ', 'C) ', 'D) '],
      examCrossRefs: Array.isArray(editingTarget.examCrossRefs)
        ? [...editingTarget.examCrossRefs]
        : [],
    });
    setEditorMsg('');
    onClearEditingTarget?.();
  }, [editingTarget, onClearEditingTarget]);

  const examUnits = useMemo(
    () => unitsByExam.get(form.examId) || [],
    [unitsByExam, form.examId]
  );

  const examPapers = useMemo(() => {
    const ex = (syllabus?.exams || []).find((e) => e.id === form.examId);
    return ex?.papers || [];
  }, [syllabus, form.examId]);

  const matchingQuestions = useMemo(() => {
    const kw = pickSearch.trim().toLowerCase();
    const list = kw
      ? questions.filter((q) =>
          `${q.id} ${q.questionText} ${q.subject} ${q.year}`
            .toLowerCase()
            .includes(kw)
        )
      : questions;
    return list.slice(0, 60);
  }, [questions, pickSearch]);

  function updateField(key, value) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'examId') {
        next.examName = EXAM_MAP[value]?.name || value;
      }
      if (key === 'syllabusUnitId') {
        const u = unitById.get(value);
        if (u) {
          next.syllabusUnitTitle = u.title;
          if (!next.subject && u.subject) next.subject = u.subject;
        }
      }
      if (key === 'sourceId') {
        const s = sources.find((item) => item.id === value);
        if (s) {
          next.sourceTitle = s.title;
          if (!next.sourceUrl && s.url) next.sourceUrl = s.url;
        }
      }
      return next;
    });
  }

  function toggleCrossRef(examId) {
    setForm((prev) => {
      const current = new Set(prev.examCrossRefs || []);
      if (current.has(examId)) current.delete(examId);
      else current.add(examId);
      return { ...prev, examCrossRefs: Array.from(current) };
    });
  }

  function handleSaveQuestion(e) {
    e.preventDefault();
    if (!form.id.trim() || !form.questionText.trim()) {
      setEditorMsg('Question ID and Question Text are required.');
      return;
    }

    const cleaned = {
      ...form,
      id: form.id.trim(),
      year: Number(form.year) || 2024,
      questionNumber: Number(form.questionNumber) || 1,
      options:
        form.questionType === 'descriptive'
          ? []
          : form.options.map((o) => o.trim()).filter(Boolean),
    };

    onUpsertQuestion(cleaned);
    setEditorMsg(
      `Saved "${cleaned.id}" to in-memory vault! Go to "GitHub Sync & Backup" to commit & redeploy.`
    );
  }

  function handleDeleteCurrent() {
    if (!form.id) return;
    if (!window.confirm(`Delete question "${form.id}" from the current session?`)) {
      return;
    }
    onDeleteQuestion(form.id);
    setForm(createEmptyQuestion(form.examId));
    setMode('new');
    setEditorMsg(`Deleted "${form.id}" from in-memory vault.`);
  }

  function handleSavePat() {
    saveStoredPat(patInput);
    setPatSaved(Boolean(patInput.trim()));
  }

  function handleClearPat() {
    setPatInput('');
    saveStoredPat('');
    setPatSaved(false);
  }

  function handleSaveRepoCfg(next) {
    setRepoCfg(next);
    saveRepoConfig(next);
  }

  async function handleCommitToGitHub() {
    setSyncing(true);
    setSyncError('');
    setSyncResult(null);
    try {
      const res = await commitQuestionsToGitHub({
        pat: patInput,
        ...repoCfg,
        questions,
        commitMessage:
          commitMsg ||
          `chore(data): update questions.json (${questions.length} PYQs via Mobile/Admin Editor)`,
      });
      setSyncResult(res);
      onMarkSynced();
    } catch (err) {
      setSyncError(err.message || 'GitHub sync failed.');
    } finally {
      setSyncing(false);
    }
  }

  async function handleCheckRuns() {
    setCheckingRuns(true);
    try {
      const runs = await fetchRecentWorkflowRuns({
        pat: patInput,
        owner: repoCfg.owner,
        repo: repoCfg.repo,
      });
      setWorkflowRuns(runs);
    } finally {
      setCheckingRuns(false);
    }
  }

  function handleExportBackup() {
    const json = JSON.stringify(questions, null, 2) + '\n';
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `questions-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="section-header">
        <div>
          <h2 className="section-title">Admin Editor &amp; GitHub Sync</h2>
          <p className="section-subtitle">
            Edit or add PYQs on mobile/desktop, then commit directly to GitHub to
            trigger vault re-encryption &amp; Pages deploy.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {dirtyCount > 0 && (
            <span className="badge badge-warning">
              {dirtyCount} unsynced {dirtyCount === 1 ? 'edit' : 'edits'}
            </span>
          )}
          <button
            type="button"
            className="btn btn-sm"
            onClick={handleExportBackup}
          >
            <Download size={14} />
            Export Backup JSON
          </button>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="tabs-scroll" style={{ marginBottom: 14 }}>
        <button
          type="button"
          className={`tab-btn ${subTab === 'editor' ? 'active' : ''}`}
          onClick={() => setSubTab('editor')}
        >
          Question Editor ({questions.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${subTab === 'sync' ? 'active' : ''}`}
          onClick={() => setSubTab('sync')}
        >
          GitHub Repo Sync &amp; PAT {dirtyCount > 0 ? `(${dirtyCount})` : ''}
        </button>
      </div>

      {subTab === 'editor' ? (
        <div className="card card-pad">
          {/* Mode Switch + Existing Question Picker */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 10,
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingBottom: 14,
              marginBottom: 14,
              borderBottom: '1px solid var(--border)',
            }}
          >
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className={`btn btn-sm ${mode === 'new' ? 'btn-primary' : ''}`}
                onClick={() => {
                  setMode('new');
                  setForm(createEmptyQuestion(form.examId || 'group1'));
                  setEditorMsg('');
                }}
              >
                <Plus size={14} />
                Add New Question
              </button>
              <button
                type="button"
                className={`btn btn-sm ${mode === 'edit' ? 'btn-primary' : ''}`}
                onClick={() => setMode('edit')}
              >
                Edit Existing
              </button>
            </div>

            {mode === 'edit' && (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 8,
                  flex: '1 1 320px',
                }}
              >
                <div style={{ position: 'relative', flex: '1 1 160px' }}>
                  <Search
                    size={14}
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
                    style={{ paddingLeft: 30 }}
                    placeholder="Find question by ID or keyword..."
                    value={pickSearch}
                    onChange={(e) => setPickSearch(e.target.value)}
                  />
                </div>
                <select
                  className="select"
                  style={{ flex: '1 1 200px' }}
                  value={form.id}
                  onChange={(e) => {
                    const found = questions.find((q) => q.id === e.target.value);
                    if (found) {
                      setForm({
                        ...createEmptyQuestion(found.examId),
                        ...found,
                        options:
                          Array.isArray(found.options) && found.options.length > 0
                            ? [...found.options]
                            : ['A) ', 'B) ', 'C) ', 'D) '],
                        examCrossRefs: Array.isArray(found.examCrossRefs)
                          ? [...found.examCrossRefs]
                          : [],
                      });
                    }
                  }}
                >
                  <option value="">Select a question...</option>
                  {matchingQuestions.map((q) => (
                    <option key={q.id} value={q.id}>
                      [{q.year}] {q.id} — {(q.questionText || '').slice(0, 48)}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {editorMsg && (
            <div className="alert alert-success" style={{ marginBottom: 14 }}>
              <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{editorMsg}</span>
            </div>
          )}

          <form
            onSubmit={handleSaveQuestion}
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <div className="filter-grid">
              <div>
                <label className="field-label">Question ID *</label>
                <input
                  type="text"
                  className="input mono"
                  value={form.id}
                  onChange={(e) => updateField('id', e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="field-label">Exam *</label>
                <select
                  className="select"
                  value={form.examId}
                  onChange={(e) => updateField('examId', e.target.value)}
                >
                  {EXAMS.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="field-label">Year (2011–2026)</label>
                <input
                  type="number"
                  min={2011}
                  max={2027}
                  className="input"
                  value={form.year}
                  onChange={(e) => updateField('year', e.target.value)}
                />
              </div>

              <div>
                <label className="field-label">Notification No.</label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g. 12/2023"
                  value={form.notificationNo}
                  onChange={(e) => updateField('notificationNo', e.target.value)}
                />
              </div>

              <div>
                <label className="field-label">Stage</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Prelims / Mains / CBRT Paper-I"
                  value={form.stage}
                  onChange={(e) => updateField('stage', e.target.value)}
                />
              </div>

              <div>
                <label className="field-label">Paper</label>
                <select
                  className="select"
                  value={form.paper}
                  onChange={(e) => updateField('paper', e.target.value)}
                >
                  <option value="">Select or type custom below...</option>
                  {examPapers.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="field-label">Question # &amp; Type</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    type="number"
                    className="input"
                    value={form.questionNumber}
                    onChange={(e) =>
                      updateField('questionNumber', e.target.value)
                    }
                  />
                  <select
                    className="select"
                    value={form.questionType}
                    onChange={(e) =>
                      updateField('questionType', e.target.value)
                    }
                  >
                    <option value="mcq">MCQ</option>
                    <option value="descriptive">Descriptive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="field-label">Weightage</label>
                <select
                  className="select"
                  value={form.weightage}
                  onChange={(e) => updateField('weightage', e.target.value)}
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="standard">Standard</option>
                </select>
              </div>
            </div>

            <div>
              <label className="field-label">Question Stem *</label>
              <textarea
                className="textarea"
                value={form.questionText}
                onChange={(e) => updateField('questionText', e.target.value)}
                placeholder="Enter exact question stem..."
                required
              />
            </div>

            {form.questionType !== 'descriptive' && (
              <div>
                <label className="field-label">Options (A–D)</label>
                <div className="options-grid" style={{ marginBottom: 0 }}>
                  {form.options.map((opt, idx) => (
                    <input
                      key={idx}
                      type="text"
                      className="input"
                      value={opt}
                      onChange={(e) => {
                        const nextOpts = [...form.options];
                        nextOpts[idx] = e.target.value;
                        updateField('options', nextOpts);
                      }}
                      placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                    />
                  ))}
                </div>
              </div>
            )}

            <div className="filter-grid">
              <div>
                <label className="field-label">Final Official Answer</label>
                <input
                  type="text"
                  className="input"
                  placeholder="A / B / C / D, multiple letters, or Deleted"
                  value={form.finalAnswer}
                  onChange={(e) => updateField('finalAnswer', e.target.value)}
                />
              </div>

              <div>
                <label className="field-label">Key Status</label>
                <select
                  className="select"
                  value={form.keyStatus}
                  onChange={(e) => updateField('keyStatus', e.target.value)}
                >
                  {Object.entries(KEY_STATUS_META).map(([k, meta]) => (
                    <option key={k} value={k}>
                      {meta.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="field-label">Subject</label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g. Polity & Governance"
                  value={form.subject}
                  onChange={(e) => updateField('subject', e.target.value)}
                />
              </div>

              <div>
                <label className="field-label">Topic</label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g. Basic Structure Doctrine"
                  value={form.topic}
                  onChange={(e) => updateField('topic', e.target.value)}
                />
              </div>
            </div>

            <div className="filter-grid">
              <div className="grid-span-2">
                <label className="field-label">2026 Syllabus Unit</label>
                <select
                  className="select"
                  value={form.syllabusUnitId}
                  onChange={(e) =>
                    updateField('syllabusUnitId', e.target.value)
                  }
                >
                  <option value="">Select Syllabus Unit...</option>
                  {examUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.id} — {u.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid-span-2">
                <label className="field-label">Authoritative Source</label>
                <select
                  className="select"
                  value={form.sourceId}
                  onChange={(e) => updateField('sourceId', e.target.value)}
                >
                  <option value="">Select Source...</option>
                  {sources.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="filter-grid">
              <div>
                <label className="field-label">Source Chapter / Section</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Ch 11: Basic Structure..."
                  value={form.sourceChapter}
                  onChange={(e) => updateField('sourceChapter', e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">Reference URL</label>
                <input
                  type="url"
                  className="input"
                  placeholder="https://..."
                  value={form.sourceUrl}
                  onChange={(e) => updateField('sourceUrl', e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">PDF Origin Filename</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Group-I_2023_Final_Key.pdf"
                  value={form.pdfOrigin}
                  onChange={(e) => updateField('pdfOrigin', e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">Overlap Note</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Also appears in Group-II Paper-I..."
                  value={form.overlapNote}
                  onChange={(e) => updateField('overlapNote', e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="field-label">Authoritative Explanation</label>
              <textarea
                className="textarea"
                value={form.answerExplanation}
                onChange={(e) =>
                  updateField('answerExplanation', e.target.value)
                }
                placeholder="2-4 concise authoritative sentences citing article/section/fact..."
              />
            </div>

            <div>
              <label className="field-label">
                Cross-Exam Overlap Refs (examCrossRefs)
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                {EXAMS.map((ex) => (
                  <label key={ex.id} className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={(form.examCrossRefs || []).includes(ex.id)}
                      onChange={() => toggleCrossRef(ex.id)}
                    />
                    <span>{ex.shortName}</span>
                  </label>
                ))}
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: 10,
                paddingTop: 10,
                borderTop: '1px solid var(--border)',
              }}
            >
              <button type="submit" className="btn btn-primary">
                <Save size={15} />
                Save Question to Session
              </button>

              {mode === 'edit' && (
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={handleDeleteCurrent}
                >
                  <Trash2 size={15} />
                  Delete Question
                </button>
              )}
            </div>
          </form>
        </div>
      ) : (
        /* GitHub Sync & PAT Settings */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card card-pad">
            <h3 style={{ margin: '0 0 6px', fontSize: '1.03rem', display: 'flex', gap: 7, alignItems: 'center' }}>
              <KeyRound size={17} style={{ color: 'var(--primary)' }} />
              GitHub Personal Access Token (Stored Only in Browser localStorage)
            </h3>
            <p className="small muted" style={{ margin: '0 0 12px' }}>
              Use a Fine-Grained PAT scoped to{' '}
              <span className="mono">
                {repoCfg.owner}/{repoCfg.repo}
              </span>{' '}
              with <strong>Contents: Read &amp; Write</strong> permission. The
              token never leaves your browser except in HTTPS calls to{' '}
              <span className="mono">api.github.com</span>.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <input
                type="password"
                className="input mono"
                style={{ flex: '1 1 240px' }}
                placeholder="github_pat_..."
                value={patInput}
                onChange={(e) => {
                  setPatInput(e.target.value);
                  setPatSaved(false);
                }}
              />
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleSavePat}
              >
                <Save size={15} />
                Save PAT
              </button>
              {patSaved && (
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={handleClearPat}
                >
                  Clear PAT
                </button>
              )}
            </div>

            {patSaved && (
              <div className="xs" style={{ marginTop: 8, color: 'var(--success)' }}>
                PAT saved in localStorage on this device.
              </div>
            )}

            <div style={{ marginTop: 12 }}>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => setShowAdvancedRepo((s) => !s)}
              >
                {showAdvancedRepo ? 'Hide' : 'Show'} Target Repository Settings
              </button>

              {showAdvancedRepo && (
                <div className="filter-grid" style={{ marginTop: 10 }}>
                  <div>
                    <label className="field-label">Owner</label>
                    <input
                      type="text"
                      className="input mono"
                      value={repoCfg.owner}
                      onChange={(e) =>
                        handleSaveRepoCfg({ ...repoCfg, owner: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="field-label">Repository</label>
                    <input
                      type="text"
                      className="input mono"
                      value={repoCfg.repo}
                      onChange={(e) =>
                        handleSaveRepoCfg({ ...repoCfg, repo: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="field-label">Branch</label>
                    <input
                      type="text"
                      className="input mono"
                      value={repoCfg.branch}
                      onChange={(e) =>
                        handleSaveRepoCfg({ ...repoCfg, branch: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="field-label">Target File Path</label>
                    <input
                      type="text"
                      className="input mono"
                      value={repoCfg.filePath}
                      onChange={(e) =>
                        handleSaveRepoCfg({
                          ...repoCfg,
                          filePath: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="card card-pad">
            <h3 style={{ margin: '0 0 6px', fontSize: '1.03rem', display: 'flex', gap: 7, alignItems: 'center' }}>
              <UploadCloud size={17} style={{ color: 'var(--primary)' }} />
              Commit &amp; Redeploy GitHub Pages
            </h3>
            <p className="small muted" style={{ margin: '0 0 12px' }}>
              Commits all <strong>{questions.length}</strong> questions to{' '}
              <span className="mono">{repoCfg.filePath}</span> on{' '}
              <span className="mono">{repoCfg.branch}</span>, triggering GitHub
              Actions to re-encrypt <span className="mono">vault.enc.json</span>{' '}
              and redeploy GitHub Pages.
            </p>

            <div style={{ marginBottom: 12 }}>
              <label className="field-label">Commit Message</label>
              <input
                type="text"
                className="input"
                placeholder={`chore(data): update ${repoCfg.filePath} (${questions.length} questions)`}
                value={commitMsg}
                onChange={(e) => setCommitMsg(e.target.value)}
              />
            </div>

            {syncError && (
              <div className="alert alert-danger" style={{ marginBottom: 12 }}>
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{syncError}</span>
              </div>
            )}

            {syncResult && (
              <div className="alert alert-success" style={{ marginBottom: 12, flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700 }}>
                  <CheckCircle2 size={16} />
                  Committed to {repoCfg.branch}! GitHub Actions deploy triggered.
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }} className="xs">
                  {syncResult.commitUrl && (
                    <a
                      href={syncResult.commitUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      View Commit ({syncResult.commitSha?.slice(0, 7)}){' '}
                      <ExternalLink size={11} />
                    </a>
                  )}
                  <a
                    href={syncResult.actionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open GitHub Actions <ExternalLink size={11} />
                  </a>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleCommitToGitHub}
                disabled={syncing || !patInput.trim()}
              >
                {syncing ? (
                  <>
                    <Loader2 size={15} className="spin" />
                    Committing to GitHub...
                  </>
                ) : (
                  <>
                    <GitCommit size={15} />
                    Commit &amp; Redeploy GitHub Pages
                  </>
                )}
              </button>

              <button
                type="button"
                className="btn"
                onClick={handleCheckRuns}
                disabled={checkingRuns || !patInput.trim()}
              >
                <RefreshCw size={14} className={checkingRuns ? 'spin' : ''} />
                Check Actions Status
              </button>
            </div>

            {workflowRuns.length > 0 && (
              <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div className="xs muted" style={{ fontWeight: 700 }}>
                  Recent GitHub Actions Runs
                </div>
                {workflowRuns.map((run) => (
                  <a
                    key={run.id}
                    href={run.html_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="badge"
                    style={{
                      justifyContent: 'space-between',
                      padding: '6px 10px',
                      borderRadius: 8,
                      textDecoration: 'none',
                    }}
                  >
                    <span>
                      {run.name} &middot; {run.status}
                      {run.conclusion ? ` (${run.conclusion})` : ''}
                    </span>
                    <ExternalLink size={12} />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Personal Google Sheets Cross-Device Sync Card */}
          <div className="card card-pad">
            <h3 style={{ margin: '0 0 6px', fontSize: '1.03rem', display: 'flex', gap: 7, alignItems: 'center' }}>
              <RefreshCw size={17} style={{ color: 'var(--success)' }} />
              Personal Google Sheets Cross-Device Progress DB
            </h3>
            <p className="small muted" style={{ margin: '0 0 12px' }}>
              Persist &amp; sync your Prepared Topics (Prelims/Mains), Revised PYQs, Bookmarks &amp; Self-Test Attempts globally across Mobile &amp; Desktop into your own Google Sheet. Credentials stay strictly in your browser&apos;s <span className="mono">localStorage</span>. See <span className="mono">docs/google-apps-script/ProgressSync.gs</span> in this repo for the 1-minute Apps Script setup.
            </p>

            <div className="filter-grid" style={{ marginBottom: 12 }}>
              <div>
                <label className="field-label">Apps Script Web App URL</label>
                <input
                  type="url"
                  className="input mono"
                  placeholder="https://script.google.com/macros/s/.../exec"
                  value={sheetsCfg.webAppUrl || ''}
                  onChange={(e) => setSheetsCfg((c) => ({ ...c, webAppUrl: e.target.value }))}
                />
              </div>
              <div>
                <label className="field-label">Private Sync Key (SYNC_KEY property)</label>
                <input
                  type="password"
                  className="input mono"
                  placeholder="Enter your Script SYNC_KEY"
                  value={sheetsCfg.syncKey || ''}
                  onChange={(e) => setSheetsCfg((c) => ({ ...c, syncKey: e.target.value }))}
                />
              </div>
            </div>

            <label className="checkbox-row" style={{ marginBottom: 10 }}>
              <input
                type="checkbox"
                checked={sheetsCfg.autoSync !== false}
                onChange={(e) => {
                  const next = { ...sheetsCfg, autoSync: e.target.checked };
                  setSheetsCfg(next);
                  saveSheetsConfig(username, next);
                }}
              />
              <span>Auto-sync progress to Google Sheets on every check/revision</span>
            </label>

            {sheetsErr && (
              <div className="alert alert-danger" style={{ marginBottom: 10 }}>
                <AlertCircle size={15} />
                <span>{sheetsErr}</span>
              </div>
            )}
            {sheetsMsg && (
              <div className="alert alert-success" style={{ marginBottom: 10 }}>
                <CheckCircle2 size={15} />
                <span>{sheetsMsg}</span>
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handleSaveAndSyncSheets('both')}
                disabled={sheetsBusy}
              >
                <RefreshCw size={14} className={sheetsBusy ? 'spin' : ''} />
                Save &amp; Merge Sync Now
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  saveSheetsConfig(username, { webAppUrl: '', syncKey: '', autoSync: true, lastSyncedAt: null });
                  setSheetsCfg({ webAppUrl: '', syncKey: '', autoSync: true, lastSyncedAt: null });
                  setSheetsMsg('Cleared Google Sheets credentials from this device.');
                }}
              >
                Clear Sheets Config
              </button>
              {sheetsCfg.lastSyncedAt && (
                <span className="xs muted" style={{ alignSelf: 'center' }}>
                  Last synced: {new Date(sheetsCfg.lastSyncedAt).toLocaleString()}
                </span>
              )}
            </div>
          </div>

          {/* Google Drive Reference Backup Folder */}
          <div className="card card-pad">
            <h3 style={{ margin: '0 0 6px', fontSize: '1.03rem', display: 'flex', gap: 7, alignItems: 'center' }}>
              <FolderOpen size={17} style={{ color: 'var(--primary)' }} />
              Google Drive Reference Folder (Always-Available Backup Links)
            </h3>
            <p className="small muted" style={{ margin: '0 0 12px' }}>
              Upload PDFs, standard textbooks, and notes to a folder in your Google Drive, paste its URL here, and every card in <strong>Sources</strong> and <strong>References</strong> will display a direct <strong>Drive Backup / Drive PDF</strong> link whenever an official government portal is down.
            </p>

            <div style={{ marginBottom: 10 }}>
              <label className="field-label">Google Drive Folder URL (or Folder ID)</label>
              <input
                type="url"
                className="input mono"
                placeholder="https://drive.google.com/drive/folders/1AbC..."
                value={driveUrlInput}
                onChange={(e) => setDriveUrlInput(e.target.value)}
              />
            </div>

            <label className="checkbox-row" style={{ marginBottom: 10 }}>
              <input
                type="checkbox"
                checked={driveOnlyMode}
                onChange={(e) => setDriveOnlyMode(e.target.checked)}
              />
              <span>
                <strong>Drive-Only Mode:</strong> Once mapped, point every link across Sources, References, Syllabus &amp; PYQ Drawer exclusively to my Google Drive PDFs/Folder
              </span>
            </label>

            {driveErr && (
              <div className="alert alert-danger" style={{ marginBottom: 10 }}>
                <AlertCircle size={15} />
                <span>{driveErr}</span>
              </div>
            )}
            {driveMsg && (
              <div className="alert alert-success" style={{ marginBottom: 10 }}>
                <CheckCircle2 size={15} />
                <span>{driveMsg}</span>
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handleSaveDriveFolder(false)}
              >
                <Save size={14} />
                Save Drive Settings &amp; Mapping
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => handleSaveDriveFolder(true)}
                disabled={driveBusy}
              >
                <RefreshCw size={14} className={driveBusy ? 'spin' : ''} />
                Scan Drive Subfolders via Apps Script ({driveConfig?.files?.length || 0} PDFs)
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => setShowDriveMapping((s) => !s)}
              >
                {showDriveMapping ? 'Hide Per-Source Mapping' : `Customize Source -> Drive Links (${sources.length})`}
              </button>
            </div>

            {showDriveMapping && (
              <div
                style={{
                  marginTop: 14,
                  paddingTop: 12,
                  borderTop: '1px solid var(--border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div className="xs muted">
                  Pick a scanned PDF from your Google Drive folder or paste a direct Google Drive file/folder link for each source:
                </div>
                {sources.map((src) => (
                  <div
                    key={src.id}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                      gap: 8,
                      alignItems: 'center',
                      padding: '6px 8px',
                      borderRadius: 8,
                      background: 'var(--bg-subtle)',
                    }}
                  >
                    <div className="xs" style={{ fontWeight: 600 }}>
                      {src.title}
                      <div className="muted" style={{ fontWeight: 400 }}>{src.subject}</div>
                    </div>
                    {Array.isArray(driveConfig?.files) && driveConfig.files.length > 0 && (
                      <select
                        className="select"
                        value={sourceMappings[src.id] || ''}
                        onChange={(e) =>
                          setSourceMappings((prev) => ({
                            ...prev,
                            [src.id]: e.target.value,
                          }))
                        }
                      >
                        <option value="">-- Auto-match by filename / Drive Folder --</option>
                        {driveConfig.files.map((df) => (
                          <option key={df.id} value={df.url}>
                            {df.folderPath && df.folderPath !== '/' ? `${df.folderPath}/` : ''}{df.name}
                          </option>
                        ))}
                      </select>
                    )}
                    <input
                      type="url"
                      className="input mono"
                      placeholder="https://drive.google.com/file/d/... or folder URL"
                      value={sourceMappings[src.id] || ''}
                      onChange={(e) =>
                        setSourceMappings((prev) => ({
                          ...prev,
                          [src.id]: e.target.value,
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Multi-User Vault Setup Helper */}
          <div className="card card-pad">
            <h3 style={{ margin: '0 0 6px', fontSize: '1.03rem', display: 'flex', gap: 7, alignItems: 'center' }}>
              <Users size={17} style={{ color: 'var(--primary)' }} />
              Multiple Logins &amp; Vault Encryption Secret Builder (<span className="mono">VAULT_USERS_JSON</span>)
            </h3>
            <p className="small muted" style={{ margin: '0 0 12px' }}>
              Generate an encrypted multi-user JSON secret locally (never saved to git). Copy the generated JSON into GitHub Repository Secret <span className="mono">VAULT_USERS_JSON</span> so multiple users can unlock with independent usernames/passphrases (<span className="mono">admin</span> vs read-only <span className="mono">viewer</span>).
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 10 }}>
              {vaultUsersDraft.map((u, idx) => (
                <div key={idx} className="filter-grid" style={{ alignItems: 'center' }}>
                  <input
                    type="text"
                    className="input mono"
                    placeholder="username"
                    value={u.username}
                    onChange={(e) => setVaultUsersDraft((arr) => arr.map((x, i) => (i === idx ? { ...x, username: e.target.value } : x)))}
                  />
                  <input
                    type="password"
                    className="input"
                    placeholder="Strong passphrase"
                    value={u.password}
                    onChange={(e) => setVaultUsersDraft((arr) => arr.map((x, i) => (i === idx ? { ...x, password: e.target.value } : x)))}
                  />
                  <select
                    className="select"
                    value={u.role}
                    onChange={(e) => setVaultUsersDraft((arr) => arr.map((x, i) => (i === idx ? { ...x, role: e.target.value } : x)))}
                  >
                    <option value="admin">admin (full edit + sync)</option>
                    <option value="viewer">viewer (study &amp; track only)</option>
                  </select>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      type="text"
                      className="input"
                      placeholder="Display Name"
                      value={u.displayName}
                      onChange={(e) => setVaultUsersDraft((arr) => arr.map((x, i) => (i === idx ? { ...x, displayName: e.target.value } : x)))}
                    />
                    {vaultUsersDraft.length > 1 && (
                      <button
                        type="button"
                        className="btn btn-icon"
                        onClick={() => setVaultUsersDraft((arr) => arr.filter((_, i) => i !== idx))}
                        title="Remove user slot"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {vaultCopiedMsg && (
              <div className="alert alert-success" style={{ marginBottom: 10 }}>
                <CheckCircle2 size={15} />
                <span>{vaultCopiedMsg}</span>
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  setVaultUsersDraft((arr) => [
                    ...arr,
                    { username: '', password: '', role: 'viewer', displayName: '' },
                  ])
                }
              >
                <Plus size={14} />
                Add Login Slot
              </button>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={async () => {
                  const clean = vaultUsersDraft.filter((u) => u.username.trim() && u.password);
                  if (clean.length === 0) {
                    setVaultCopiedMsg('Enter at least 1 username + passphrase first.');
                    return;
                  }
                  const json = JSON.stringify(clean);
                  try {
                    await navigator.clipboard.writeText(json);
                    setVaultCopiedMsg(`Copied VAULT_USERS_JSON for ${clean.length} user(s)! Paste it in GitHub -> Settings -> Secrets -> VAULT_USERS_JSON and re-run Actions.`);
                  } catch {
                    setVaultCopiedMsg(json);
                  }
                }}
              >
                <Copy size={14} />
                Copy VAULT_USERS_JSON Secret
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
