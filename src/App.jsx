import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BookMarked,
  BookOpen,
  Compass,
  Download,
  FileSearch,
  GraduationCap,
  Layers,
  LogOut,
  Moon,
  Settings2,
  Shield,
  Sun,
  User,
} from 'lucide-react';
import AdminEditor from './components/AdminEditor';
import AnalyticsView from './components/AnalyticsView';
import BasicsView from './components/BasicsView';
import LearningPathsView from './components/LearningPathsView';
import LoginScreen from './components/LoginScreen';
import PyqExplorer from './components/PyqExplorer';
import ReferencesView from './components/ReferencesView';
import SourcesView from './components/SourcesView';
import SyllabusView from './components/SyllabusView';
import { loadUserProgress, saveUserProgress } from './lib/constants';
import {
  loadDriveConfig,
  loadSheetsConfig,
  mergeProgress,
  pullProgressFromSheets,
  pushProgressToSheets,
  saveDriveConfig,
  saveSheetsConfig,
} from './lib/sheetsSync';
import {
  clearTabSession,
  loadTabSession,
  saveTabSession,
} from './lib/vaultCrypto';

const THEME_KEY = 'appscprep_theme';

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

  const [session, setSession] = useState(() => loadTabSession());
  const [activeTab, setActiveTab] = useState('explorer');
  const [progress, setProgress] = useState({
    bookmarks: [],
    revised: [],
    completedUnits: [],
    attempts: {},
  });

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
      setDriveConfig(loadDriveConfig(session.user.username));

      // If personal Google Sheets Sync is configured on this device, pull & merge cross-device state
      const sCfg = loadSheetsConfig(session.user.username);
      if (sCfg.webAppUrl && sCfg.syncKey && sCfg.autoSync !== false) {
        pullProgressFromSheets({
          webAppUrl: sCfg.webAppUrl,
          syncKey: sCfg.syncKey,
          username: session.user.username,
        })
          .then((res) => {
            if (res.found && res.progress) {
              const merged = mergeProgress(localProg, res.progress);
              saveUserProgress(session.user.username, merged);
              setProgress(merged);
              if (merged.driveConfig) {
                const nextDrive = { ...loadDriveConfig(session.user.username), ...merged.driveConfig };
                saveDriveConfig(session.user.username, nextDrive);
                setDriveConfig(nextDrive);
              }
              saveSheetsConfig(session.user.username, {
                ...sCfg,
                lastSyncedAt: new Date().toISOString(),
              });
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

  const handleUnlocked = useCallback((unlocked, rememberTab) => {
    setSession(unlocked);
    setActiveTab('explorer');
    setDirtyCount(0);
    if (rememberTab) {
      const res = saveTabSession(unlocked);
      if (!res.saved && res.warning) setSessionWarning(res.warning);
      else setSessionWarning('');
    } else {
      clearTabSession();
      setSessionWarning('');
    }
  }, []);

  const handleLock = useCallback(() => {
    clearTabSession();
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
        if (set.has(qId)) set.delete(qId);
        else set.add(qId);
        return { ...prev, revised: Array.from(set) };
      });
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
      if (loadTabSession()) saveTabSession(nextSession);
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
      if (loadTabSession()) saveTabSession(nextSession);
      return nextSession;
    });
    setDirtyCount((c) => c + 1);
  }, []);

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

  const navItems = [
    { id: 'explorer', label: 'PYQ Explorer', short: 'PYQs', icon: FileSearch },
    { id: 'basics', label: 'Basics', short: 'Basics', icon: GraduationCap },
    { id: 'paths', label: 'Learning Paths', short: 'Paths', icon: Compass },
    { id: 'references', label: 'References', short: 'Refs', icon: BookMarked },
    { id: 'syllabus', label: 'Syllabus', short: 'Syllabus', icon: Layers },
    { id: 'sources', label: 'Sources', short: 'Sources', icon: BookOpen },
    { id: 'analytics', label: 'Preparedness', short: 'Progress', icon: BarChart3 },
    ...(isAdmin
      ? [{ id: 'admin', label: 'Admin & Sync', short: 'Admin', icon: Settings2 }]
      : []),
  ];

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
            onRecordAttempt={handleRecordAttempt}
            onJumpToSyllabusUnit={(examId, unitId) => {
              setSyllabusFocus({ examId, unitId });
              setActiveTab('syllabus');
            }}
            onJumpToSource={(sourceId) => {
              setSourceFocusId(sourceId);
              setActiveTab('sources');
            }}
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
            onJumpToSyllabusUnit={(examId, unitId) => {
              setSyllabusFocus({ examId, unitId });
              setActiveTab('syllabus');
            }}
            onJumpToSource={(sourceId) => {
              setSourceFocusId(sourceId);
              setActiveTab('sources');
            }}
            onExploreFilter={(filterPatch) => {
              setExplorerPreset({
                resetOthers: true,
                filters: filterPatch,
              });
              setActiveTab('explorer');
            }}
          />
        )}

        {activeTab === 'references' && (
          <ReferencesView
            syllabus={syllabus}
            sources={sources}
            questions={questions}
            progress={progress}
            driveConfig={driveConfig}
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
            onJumpToSyllabusUnit={(examId, unitId) => {
              setSyllabusFocus({ examId, unitId });
              setActiveTab('syllabus');
            }}
            onJumpToSource={(sourceId) => {
              setSourceFocusId(sourceId);
              setActiveTab('sources');
            }}
          />
        )}

        {activeTab === 'syllabus' && (
          <SyllabusView
            syllabus={syllabus}
            questions={questions}
            sources={sources}
            progress={progress}
            driveConfig={driveConfig}
            onToggleUnitCompleted={handleToggleUnitCompleted}
            focusTarget={syllabusFocus}
            onClearFocus={() => setSyllabusFocus(null)}
            onSelectUnitForPyqs={(examId, syllabusUnitId) => {
              setExplorerPreset({
                resetOthers: true,
                filters: {
                  examId: examId || 'all',
                  includeOverlap: true,
                  syllabusUnitId,
                },
              });
              setActiveTab('explorer');
            }}
            onJumpToSource={(sourceId) => {
              setSourceFocusId(sourceId);
              setActiveTab('sources');
            }}
          />
        )}

        {activeTab === 'sources' && (
          <SourcesView
            sources={sources}
            questions={questions}
            driveConfig={driveConfig}
            focusSourceId={sourceFocusId}
            onClearFocus={() => setSourceFocusId(null)}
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
            onJumpToSyllabusUnit={(examId, unitId) => {
              setSyllabusFocus({ examId, unitId });
              setActiveTab('syllabus');
            }}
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
              updateProgress((prev) => ({
                ...prev,
                driveConfig: {
                  folderUrl: nextDrive.folderUrl || '',
                  driveOnlyMode: Boolean(nextDrive.driveOnlyMode),
                  sourceMappings: nextDrive.sourceMappings || {},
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
