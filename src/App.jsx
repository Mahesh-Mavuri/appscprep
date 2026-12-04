import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Compass,
  Download,
  FileSearch,
  GraduationCap,
  HelpCircle,
  Layers,
  LogOut,
  Moon,
  RotateCcw,
  Settings2,
  Shield,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react';
import AdminEditor from './components/AdminEditor';
import AnalyticsView from './components/AnalyticsView';
import BasicsView from './components/BasicsView';
import LearningPathsView from './components/LearningPathsView';
import LoginScreen from './components/LoginScreen';
import PyqExplorer from './components/PyqExplorer';
import ProbablesView from './components/ProbablesView';
import SyllabusHubView from './components/SyllabusHubView';
import TodayRevisionView from './components/TodayRevisionView';
import {
  APP_TOUR_STEPS,
  HOMEWORK_MD_PURPOSE,
} from './data/mindmapsAndTours';
import {
  computeNextSrsEntry,
  loadUserProgress,
  saveUserProgress,
} from './lib/constants';
import {
  listDriveReferenceFiles,
  loadDriveConfig,
  loadSheetsConfig,
  mergeProgress,
  pullProgressFromSheets,
  pushProgressToSheets,
  saveDriveConfig,
  saveSheetsConfig,
} from './lib/sheetsSync';
import {
  clearPersistedSession,
  loadPersistedSession,
  savePersistedSession,
} from './lib/vaultCrypto';

const THEME_KEY = 'appscprep_theme';
const ACTIVE_TAB_KEY = 'appscprep_active_tab_v1';

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
      if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    } catch {
      // ignore
    }
    return 'light';
  });

  const [session, setSession] = useState(null);
  const [hydratingSession, setHydratingSession] = useState(true);
  const [activeTab, setActiveTab] = useState(() => {
    try {
      return sessionStorage.getItem(ACTIVE_TAB_KEY) || 'today';
    } catch {
      return 'today';
    }
  });
  const [syllabusSubView, setSyllabusSubView] = useState('references');
  const [progress, setProgress] = useState({
    bookmarks: [],
    revised: [],
    completedUnits: [],
    attempts: {},
    notes: {},
    revisedAt: {},
    srs: {},
    mockHistory: [],
    lastSession: null,
  });
  const [tourOpen, setTourOpen] = useState(false);

  // Bidirectional cross-view navigation states
  const [explorerPreset, setExplorerPreset] = useState(null);
  const [syllabusFocus, setSyllabusFocus] = useState(null);
  const [sourceFocusId, setSourceFocusId] = useState(null);
  const [editingTarget, setEditingTarget] = useState(null);
  const [dirtyCount, setDirtyCount] = useState(0);
  const [sessionWarning, setSessionWarning] = useState('');
  const [driveConfig, setDriveConfig] = useState({ folderUrl: '', files: [], lastLoadedAt: null });
  const [installPromptEvt, setInstallPromptEvt] = useState(null);

  useEffect(() => {
    let cancelled = false;
    loadPersistedSession()
      .then((restored) => {
        if (!cancelled && restored) setSession(restored);
      })
      .finally(() => {
        if (!cancelled) setHydratingSession(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!session) return;
    try {
      sessionStorage.setItem(ACTIVE_TAB_KEY, activeTab);
    } catch {
      // ignore storage errors
    }
  }, [activeTab, session]);

  useEffect(() => {
    function onBeforeInstall(e) {
      e.preventDefault();
      setInstallPromptEvt(e);
    }
    function onInstalled() {
      setInstallPromptEvt(null);
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    if (session?.user?.username) {
      const localProg = loadUserProgress(session.user.username);
      setProgress(localProg);
      const localDrive = loadDriveConfig(session.user.username);
      setDriveConfig(localDrive);

      // If personal Google Sheets Sync is configured on this device, pull & merge cross-device state
      const sCfg = loadSheetsConfig(session.user.username);
      if (sCfg.webAppUrl && sCfg.syncKey && sCfg.autoSync !== false) {
        pullProgressFromSheets({
          webAppUrl: sCfg.webAppUrl,
          syncKey: sCfg.syncKey,
          username: session.user.username,
        })
          .then((res) => {
            let activeDrive = localDrive;
            if (res.found && res.progress) {
              const merged = mergeProgress(localProg, res.progress);
              saveUserProgress(session.user.username, merged);
              setProgress(merged);
              if (merged.driveConfig) {
                activeDrive = { ...localDrive, ...merged.driveConfig };
                saveDriveConfig(session.user.username, activeDrive);
                setDriveConfig(activeDrive);
              }
              saveSheetsConfig(session.user.username, {
                ...sCfg,
                lastSyncedAt: new Date().toISOString(),
              });
            }
            if (activeDrive?.folderUrl && (!activeDrive.files || activeDrive.files.length === 0)) {
              listDriveReferenceFiles({
                webAppUrl: sCfg.webAppUrl,
                syncKey: sCfg.syncKey,
                folderUrlOrId: activeDrive.folderUrl,
              })
                .then((dRes) => {
                  const populated = {
                    ...activeDrive,
                    folders: dRes.folders || [],
                    files: dRes.files || [],
                    lastLoadedAt: new Date().toISOString(),
                  };
                  saveDriveConfig(session.user.username, populated);
                  setDriveConfig(populated);
                })
                .catch(() => {});
            }
          })
          .catch(() => {
            // Keep local progress if offline or sheet unavailable
          });
      }
    }
  }, [session?.user?.username]);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleUnlocked = useCallback(async (unlocked, staySignedIn) => {
    await savePersistedSession(unlocked, staySignedIn);
    setSession(unlocked);
    setActiveTab('today');
    setDirtyCount(0);
    setSessionWarning('');
  }, []);

  const handleLock = useCallback(async () => {
    await clearPersistedSession();
    try {
      sessionStorage.removeItem(ACTIVE_TAB_KEY);
    } catch {}
    setSession(null);
    setSessionWarning('');
    setDirtyCount(0);
  }, []);

  const updateProgress = useCallback(
    (updater) => {
      if (!session?.user?.username) return;
      const username = session.user.username;
      setProgress((prev) => {
        const next = updater(prev);
        saveUserProgress(username, next);
        const sCfg = loadSheetsConfig(username);
        if (sCfg.webAppUrl && sCfg.syncKey && sCfg.autoSync !== false) {
          pushProgressToSheets({
            webAppUrl: sCfg.webAppUrl,
            syncKey: sCfg.syncKey,
            username,
            progress: next,
          })
            .then(() => {
              saveSheetsConfig(username, {
                ...sCfg,
                lastSyncedAt: new Date().toISOString(),
              });
            })
            .catch(() => {});
        }
        return next;
      });
    },
    [session?.user?.username]
  );

  const handleToggleBookmark = useCallback(
    (qId) => {
      updateProgress((prev) => {
        const set = new Set(prev.bookmarks);
        if (set.has(qId)) set.delete(qId);
        else set.add(qId);
        return { ...prev, bookmarks: Array.from(set) };
      });
    },
    [updateProgress]
  );

  const handleToggleRevised = useCallback(
    (qId) => {
      updateProgress((prev) => {
        const set = new Set(prev.revised);
        const nextRevisedAt = { ...(prev.revisedAt || {}) };
        if (set.has(qId)) {
          set.delete(qId);
          delete nextRevisedAt[qId];
        } else {
          set.add(qId);
          nextRevisedAt[qId] = Date.now();
        }
        return { ...prev, revised: Array.from(set), revisedAt: nextRevisedAt };
      });
    },
    [updateProgress]
  );

  const handleRateRecall = useCallback(
    (qId, rating = 'good') => {
      if (!qId) return;
      const now = Date.now();
      const srsEntry = computeNextSrsEntry(rating, now);
      updateProgress((prev) => {
        const set = new Set(prev.revised || []);
        set.add(qId);
        return {
          ...prev,
          revised: Array.from(set),
          revisedAt: { ...(prev.revisedAt || {}), [qId]: now },
          srs: { ...(prev.srs || {}), [qId]: srsEntry },
        };
      });
    },
    [updateProgress]
  );

  const handleSaveNote = useCallback(
    (entityId, text) => {
      if (!entityId) return;
      updateProgress((prev) => {
        const nextNotes = { ...(prev.notes || {}) };
        if (!text || !text.trim()) {
          delete nextNotes[entityId];
        } else {
          nextNotes[entityId] = { text: text.trim(), updatedAt: Date.now() };
        }
        return { ...prev, notes: nextNotes };
      });
    },
    [updateProgress]
  );

  const handleSaveMockResult = useCallback(
    (summary) => {
      if (!summary?.id) return;
      updateProgress((prev) => ({
        ...prev,
        mockHistory: [summary, ...(prev.mockHistory || [])].slice(0, 30),
      }));
    },
    [updateProgress]
  );

  const handleTrackLastSession = useCallback(
    (sessionMeta) => {
      if (!sessionMeta) return;
      updateProgress((prev) => ({
        ...prev,
        lastSession: sessionMeta,
      }));
    },
    [updateProgress]
  );

  const handleToggleUnitCompleted = useCallback(
    (unitId) => {
      if (!unitId) return;
      updateProgress((prev) => {
        const set = new Set(prev.completedUnits || []);
        if (set.has(unitId)) set.delete(unitId);
        else set.add(unitId);
        return { ...prev, completedUnits: Array.from(set) };
      });
    },
    [updateProgress]
  );

  const handleRecordAttempt = useCallback(
    (qId, selected, isCorrect) => {
      updateProgress((prev) => ({
        ...prev,
        attempts: {
          ...prev.attempts,
          [qId]: { selected, isCorrect, at: Date.now() },
        },
      }));
    },
    [updateProgress]
  );

  const handleClearWrongAttempts = useCallback(() => {
    const now = Date.now();
    updateProgress((prev) => {
      const nextAttempts = {};
      for (const [qId, att] of Object.entries(prev.attempts || {})) {
        if (att && att.isCorrect !== false) {
          nextAttempts[qId] = att;
        }
      }
      return {
        ...prev,
        attempts: nextAttempts,
        wrongResetAt: now,
      };
    });
  }, [updateProgress]);

  // Admin question mutations update live decrypted session immediately
  const handleUpsertQuestion = useCallback((question) => {
    setSession((prev) => {
      if (!prev) return prev;
      const list = prev.data.questions || [];
      const idx = list.findIndex((q) => q.id === question.id);
      const nextQuestions =
        idx >= 0
          ? list.map((q, i) => (i === idx ? question : q))
          : [question, ...list];
      const nextSession = {
        ...prev,
        data: { ...prev.data, questions: nextQuestions },
      };
      if (sessionStorage.getItem('appscprep_decrypted_session_v1') === '1') {
        savePersistedSession(nextSession, true);
      }
      return nextSession;
    });
    setDirtyCount((c) => c + 1);
  }, []);

  const handleDeleteQuestion = useCallback((questionId) => {
    setSession((prev) => {
      if (!prev) return prev;
      const nextQuestions = (prev.data.questions || []).filter(
        (q) => q.id !== questionId
      );
      const nextSession = {
        ...prev,
        data: { ...prev.data, questions: nextQuestions },
      };
      if (sessionStorage.getItem('appscprep_decrypted_session_v1') === '1') {
        savePersistedSession(nextSession, true);
      }
      return nextSession;
    });
    setDirtyCount((c) => c + 1);
  }, []);

  if (hydratingSession) {
    return (
      <div className="login-page">
        <div className="login-card" style={{ textAlign: 'center', padding: 32 }}>
          <div className="small muted">Restoring your workspace...</div>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <LoginScreen
        theme={theme}
        onToggleTheme={toggleTheme}
        onUnlocked={handleUnlocked}
      />
    );
  }

  const { data, user } = session;
  const isAdmin = user.role === 'admin';
  const questions = data.questions || [];
  const sources = data.sources || [];
  const syllabus = data.syllabus || { commonGsmaUnits: [], exams: [] };

  const wrongCount = Object.values(progress?.attempts || {}).filter(
    (a) => a?.isCorrect === false
  ).length;

  const navItems = [
    { id: 'today', label: `Today & Revise${wrongCount > 0 ? ` (${wrongCount})` : ''}`, short: 'Revise', icon: RotateCcw },
    { id: 'basics', label: 'Basics', short: 'Basics', icon: GraduationCap },
    { id: 'paths', label: 'Study Paths', short: 'Paths', icon: Compass },
    { id: 'probables', label: 'Probables', short: 'Probables', icon: Sparkles },
    { id: 'syllabus_hub', label: 'Syllabus & Books', short: 'Syllabus', icon: Layers },
    { id: 'explorer', label: 'PYQ Practice', short: 'PYQs', icon: FileSearch },
    { id: 'analytics', label: 'Progress', short: 'Progress', icon: BarChart3 },
    ...(isAdmin
      ? [{ id: 'admin', label: 'Admin & Sync', short: 'Admin', icon: Settings2 }]
      : []),
  ];

  const jumpToSyllabusUnit = (examId, unitId) => {
    setSyllabusSubView('clauses');
    setSyllabusFocus({ examId, unitId });
    setActiveTab('syllabus_hub');
  };

  const jumpToSource = (sourceId) => {
    setSyllabusSubView('sources');
    setSourceFocusId(sourceId);
    setActiveTab('syllabus_hub');
  };

  return (
    <div className="app-shell">
      {/* Top Bar */}
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-icon">
              <Shield size={18} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="brand-title">APPSC Prep Vault</div>
              <div className="brand-sub">
                {questions.length} PYQs &middot; 6 Exams &middot;{' '}
                {progress.revised.length} Revised
              </div>
            </div>
          </div>

          <nav className="desktop-nav" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-pill ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(item.id)}
                >
                  <Icon size={16} />
                  {item.label}
                  {item.id === 'admin' && dirtyCount > 0 && (
                    <span className="badge badge-warning">{dirtyCount}</span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="topbar-actions">
            <div className="user-chip" title={`Signed in as ${user.username}`}>
              <User size={13} />
              <span>{user.displayName}</span>
              {isAdmin && (
                <span className="badge badge-primary" style={{ padding: '0 6px' }}>
                  admin
                </span>
              )}
            </div>

            {installPromptEvt && (
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={async () => {
                  installPromptEvt.prompt();
                  await installPromptEvt.userChoice.catch(() => {});
                  setInstallPromptEvt(null);
                }}
                title="Install APPSC Prep Vault as an App on Mobile or Desktop"
              >
                <Download size={14} />
                <span className="xs">Install</span>
              </button>
            )}

            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setTourOpen(true)}
              title="Open Quick App Tour & Study System Overview"
              style={{ padding: '4px 8px' }}
            >
              <HelpCircle size={14} />
              <span className="xs">Tour</span>
            </button>

            <button
              type="button"
              className="btn btn-icon"
              onClick={toggleTheme}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <button
              type="button"
              className="btn btn-sm"
              onClick={handleLock}
              title="Lock Vault & Sign Out"
            >
              <LogOut size={15} />
              <span className="xs">Lock</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-container">
        {sessionWarning && (
          <div className="alert alert-warning" style={{ marginBottom: 14 }}>
            <span>{sessionWarning}</span>
          </div>
        )}

        {activeTab === 'today' && (
          <TodayRevisionView
            questions={questions}
            syllabus={syllabus}
            progress={progress}
            onNavigateTab={(t) => setActiveTab(t)}
            onOpenTour={() => setTourOpen(true)}
            onToggleUnitCompleted={handleToggleUnitCompleted}
            onExploreFilter={(presetPatch) => {
              setExplorerPreset(presetPatch);
              setActiveTab('explorer');
            }}
            onRecordAttempt={handleRecordAttempt}
            onClearWrongAttempts={handleClearWrongAttempts}
            onToggleRevised={handleToggleRevised}
            onRateRecall={handleRateRecall}
            onToggleBookmark={handleToggleBookmark}
            onSaveNote={handleSaveNote}
            onResumeSession={(saved) => {
              if (saved?.filters) {
                setExplorerPreset({ resetOthers: true, filters: saved.filters });
              }
              setActiveTab(saved?.tab || 'explorer');
            }}
          />
        )}

        {activeTab === 'explorer' && (
          <PyqExplorer
            questions={questions}
            syllabus={syllabus}
            sources={sources}
            progress={progress}
            driveConfig={driveConfig}
            userRole={user.role}
            preset={explorerPreset}
            onClearPreset={() => setExplorerPreset(null)}
            onToggleBookmark={handleToggleBookmark}
            onToggleRevised={handleToggleRevised}
            onRateRecall={handleRateRecall}
            onRecordAttempt={handleRecordAttempt}
            onClearWrongAttempts={handleClearWrongAttempts}
            onSaveNote={handleSaveNote}
            onSaveMockResult={handleSaveMockResult}
            onTrackLastSession={handleTrackLastSession}
            onJumpToSyllabusUnit={jumpToSyllabusUnit}
            onJumpToSource={jumpToSource}
            onEditQuestion={(q) => {
              setEditingTarget(q);
              setActiveTab('admin');
            }}
          />
        )}

        {activeTab === 'basics' && (
          <BasicsView
            sources={sources}
            progress={progress}
            driveConfig={driveConfig}
            onToggleUnitCompleted={handleToggleUnitCompleted}
            onExploreSubject={(examId, subject) => {
              setExplorerPreset({
                resetOthers: true,
                filters: {
                  examId: examId || 'all',
                  includeOverlap: true,
                  ...(subject && subject !== 'Science, Geography & Data/Aptitude' ? { subject } : {}),
                },
              });
              setActiveTab('explorer');
            }}
          />
        )}

        {activeTab === 'paths' && (
          <LearningPathsView
            syllabus={syllabus}
            questions={questions}
            sources={sources}
            progress={progress}
            driveConfig={driveConfig}
            onToggleUnitCompleted={handleToggleUnitCompleted}
            onJumpToSyllabusUnit={jumpToSyllabusUnit}
            onJumpToSource={jumpToSource}
            onExploreFilter={(filterPatch) => {
              setExplorerPreset({
                resetOthers: true,
                filters: filterPatch,
              });
              setActiveTab('explorer');
            }}
          />
        )}

        {activeTab === 'probables' && (
          <ProbablesView
            syllabus={syllabus}
            questions={questions}
            sources={sources}
            driveConfig={driveConfig}
            onJumpToSyllabusUnit={jumpToSyllabusUnit}
            onExploreFilter={(filterPatch) => {
              setExplorerPreset({
                resetOthers: true,
                filters: filterPatch,
              });
              setActiveTab('explorer');
            }}
          />
        )}

        {activeTab === 'syllabus_hub' && (
          <SyllabusHubView
            initialSubView={syllabusSubView}
            syllabus={syllabus}
            sources={sources}
            questions={questions}
            progress={progress}
            driveConfig={driveConfig}
            syllabusFocus={syllabusFocus}
            sourceFocusId={sourceFocusId}
            onClearSyllabusFocus={() => setSyllabusFocus(null)}
            onClearSourceFocus={() => setSourceFocusId(null)}
            onFocusSyllabusUnit={(examId, unitId) => {
              setSyllabusFocus({ examId, unitId });
              setSyllabusSubView('clauses');
            }}
            onFocusSourceId={(sourceId) => {
              setSourceFocusId(sourceId);
              setSyllabusSubView('sources');
            }}
            onToggleUnitCompleted={handleToggleUnitCompleted}
            onSelectUnitForPyqs={(examId, syllabusUnitId, searchQuery = '') => {
              setExplorerPreset({
                resetOthers: true,
                filters: {
                  examId: examId || 'all',
                  includeOverlap: true,
                  syllabusUnitId,
                  ...(searchQuery ? { search: searchQuery } : {}),
                },
              });
              setActiveTab('explorer');
            }}
            onSelectSourceForPyqs={(sourceId, examId = 'all', searchQuery = '') => {
              setExplorerPreset({
                resetOthers: true,
                filters: {
                  sourceId,
                  examId: examId || 'all',
                  includeOverlap: true,
                  ...(searchQuery ? { search: searchQuery } : {}),
                },
              });
              setActiveTab('explorer');
            }}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsView
            questions={questions}
            syllabus={syllabus}
            progress={progress}
            onToggleUnitCompleted={handleToggleUnitCompleted}
            onJumpToSyllabusUnit={jumpToSyllabusUnit}
            onExploreFilter={(filterPatch) => {
              setExplorerPreset({
                resetOthers: true,
                filters: filterPatch,
              });
              setActiveTab('explorer');
            }}
          />
        )}

        {activeTab === 'admin' && isAdmin && (
          <AdminEditor
            questions={questions}
            syllabus={syllabus}
            sources={sources}
            dirtyCount={dirtyCount}
            username={user.username}
            progress={progress}
            driveConfig={driveConfig}
            onReplaceDriveConfig={(nextDrive) => {
              saveDriveConfig(user.username, nextDrive);
              setDriveConfig(nextDrive);
              const compactFiles = (nextDrive.files || [])
                .filter((f) => !(f.name || '').toLowerCase().endsWith('.zip'))
                .map((f) => ({ name: f.name, folderPath: f.folderPath, url: f.url }));
              const compactFolders = (nextDrive.folders || []).map((fl) => ({
                name: fl.name,
                path: fl.path,
                url: fl.url,
              }));
              updateProgress((prev) => ({
                ...prev,
                driveConfig: {
                  folderUrl: nextDrive.folderUrl || '',
                  driveOnlyMode: Boolean(nextDrive.driveOnlyMode),
                  sourceMappings: nextDrive.sourceMappings || {},
                  folders: compactFolders,
                  files: compactFiles,
                  lastLoadedAt: nextDrive.lastLoadedAt || null,
                },
              }));
            }}
            onReplaceProgress={(merged) => {
              saveUserProgress(user.username, merged);
              setProgress(merged);
            }}
            editingTarget={editingTarget}
            onClearEditingTarget={() => setEditingTarget(null)}
            onUpsertQuestion={handleUpsertQuestion}
            onDeleteQuestion={handleDeleteQuestion}
            onMarkSynced={() => setDirtyCount(0)}
          />
        )}
      </main>

      {/* Quick App Tour & Study Method Modal */}
      {tourOpen && (
        <div className="drawer-backdrop" onClick={() => setTourOpen(false)}>
          <div
            className="drawer-panel"
            style={{ maxWidth: 680 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="drawer-header">
              <div>
                <h3 style={{ margin: 0, fontSize: '1.08rem' }}>
                  Quick App Tour: Study First, Score Maximum
                </h3>
                <div className="xs muted" style={{ marginTop: 2 }}>
                  Every tab has one simple job so you spend time learning — not figuring out menus.
                </div>
              </div>
              <button
                type="button"
                className="btn btn-icon"
                onClick={() => setTourOpen(false)}
                aria-label="Close app tour"
              >
                <X size={18} />
              </button>
            </div>

            <div className="drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: 'var(--primary-soft)',
                  border: '1px solid var(--border)',
                }}
              >
                <div className="xs" style={{ fontWeight: 700, color: 'var(--primary)' }}>
                  {HOMEWORK_MD_PURPOSE.title}
                </div>
                <div className="xs muted" style={{ marginTop: 4, lineHeight: 1.5 }}>
                  {HOMEWORK_MD_PURPOSE.summary}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {APP_TOUR_STEPS.map((st) => (
                  <div
                    key={st.step}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 8,
                      border: '1px solid var(--border)',
                      background: 'var(--bg-subtle)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <strong style={{ fontSize: '0.9rem' }}>{st.shortName}</strong>
                      <span className="badge badge-primary">{st.tab}</span>
                    </div>
                    <div className="xs muted" style={{ marginTop: 4, lineHeight: 1.45 }}>
                      {st.purpose}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="drawer-footer">
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setTourOpen(false);
                  setActiveTab('today');
                }}
              >
                Open Today &amp; Revise
              </button>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => setTourOpen(false)}
              >
                Got It — Start Studying
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-nav-btn ${
                activeTab === item.id ? 'active' : ''
              }`}
              onClick={() => setActiveTab(item.id)}
            >
              <Icon size={19} />
              <span>{item.short}</span>
              {item.id === 'admin' && dirtyCount > 0 && (
                <span className="mobile-nav-dot" />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
