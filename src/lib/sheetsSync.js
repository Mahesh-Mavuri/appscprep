/**
 * Cross-device personal Google Sheets synchronization & Google Drive Reference bridge
 * via user-owned Apps Script Web App.
 * Credentials live ONLY in the authenticated user's browser localStorage.
 */

const SHEETS_CFG_KEY_PREFIX = 'appscprep_sheets_cfg_';
const DRIVE_CFG_KEY_PREFIX = 'appscprep_drive_cfg_';
export const DEFAULT_DRIVE_FOLDER_URL =
  'https://drive.google.com/drive/folders/1IpiPVmAK-LeccowG35di8IPGtPpFCWu1?usp=sharing';

export function loadSheetsConfig(username) {
  const empty = { webAppUrl: '', syncKey: '', autoSync: true, lastSyncedAt: null };
  if (!username) return empty;
  try {
    const raw = localStorage.getItem(`${SHEETS_CFG_KEY_PREFIX}${username.trim().toLowerCase()}`);
    return raw ? { ...empty, ...JSON.parse(raw) } : empty;
  } catch {
    return empty;
  }
}

export function saveSheetsConfig(username, cfg) {
  if (!username) return;
  try {
    localStorage.setItem(
      `${SHEETS_CFG_KEY_PREFIX}${username.trim().toLowerCase()}`,
      JSON.stringify(cfg)
    );
  } catch {
    // ignore storage errors
  }
}

export function loadDriveConfig(username) {
  const empty = {
    folderUrl: DEFAULT_DRIVE_FOLDER_URL,
    driveOnlyMode: true,
    sourceMappings: {},
    folders: [],
    files: [],
    lastLoadedAt: null,
  };
  if (!username) return empty;
  try {
    const raw = localStorage.getItem(`${DRIVE_CFG_KEY_PREFIX}${username.trim().toLowerCase()}`);
    return raw ? { ...empty, ...JSON.parse(raw) } : empty;
  } catch {
    return empty;
  }
}

export function saveDriveConfig(username, cfg) {
  if (!username) return;
  try {
    localStorage.setItem(
      `${DRIVE_CFG_KEY_PREFIX}${username.trim().toLowerCase()}`,
      JSON.stringify(cfg)
    );
  } catch {
    // ignore storage errors
  }
}

export function extractDriveFolderId(urlOrId = '') {
  const s = String(urlOrId || '').trim();
  if (!s) return '';
  const m = s.match(/folders\/([a-zA-Z0-9_-]{10,})/) || s.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (m) return m[1];
  return /^[a-zA-Z0-9_-]{15,}$/.test(s) ? s : '';
}

export function validateWebAppUrl(webAppUrl) {
  const trimmed = String(webAppUrl || '').trim();
  if (!trimmed) {
    throw new Error('Google Apps Script Web App URL is required.');
  }
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Invalid Web App URL format.');
  }
  if (parsed.hostname.includes('docs.google.com') || parsed.pathname.includes('/spreadsheets/')) {
    throw new Error('You pasted a Google Sheet URL. Please paste your Apps Script Web App URL ending in `/exec`.');
  }
  if (parsed.pathname.endsWith('/dev')) {
    throw new Error('URL ends with `/dev` (test mode). Deploy as a Web App and paste the production `/exec` URL.');
  }
  if (!parsed.hostname.includes('script.google.com') || !parsed.pathname.includes('/macros/s/') || !parsed.pathname.endsWith('/exec')) {
    throw new Error('Web App URL must look like `https://script.google.com/macros/s/AKfycb.../exec`. Check your deployment URL (and make sure "Who has access" is set to "Anyone").');
  }
  return trimmed;
}

/**
 * JSONP transport for Google Apps Script GET calls — completely bypasses
 * browser CORS / multi-Google-account 302 redirect blocking on `/exec`.
 */
function jsonpRequest(baseUrl, params = {}, timeoutMs = 12000) {
  return new Promise((resolve, reject) => {
    const cbName = `__appscSyncCb_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
    const url = new URL(baseUrl);
    for (const [k, v] of Object.entries(params)) {
      url.searchParams.set(k, String(v));
    }
    url.searchParams.set('callback', cbName);

    const script = document.createElement('script');
    let settled = false;

    const cleanup = () => {
      try { delete window[cbName]; } catch { window[cbName] = undefined; }
      if (script.parentNode) script.parentNode.removeChild(script);
    };

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(
        new Error(
          'Apps Script timed out or returned HTML instead of JSONP. Confirm: (1) Latest `ProgressSync.gs` is deployed as "New version", (2) "Who has access" = "Anyone", and (3) Script Property `SYNC_KEY` is saved.'
        )
      );
    }, timeoutMs);

    window[cbName] = (data) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cleanup();
      resolve(data);
    };

    script.onerror = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cleanup();
      reject(
        new Error(
          'Failed to reach Apps Script Web App. Verify your `/exec` URL and confirm "Execute as: Me" & "Who has access: Anyone".'
        )
      );
    };

    script.src = url.toString();
    document.head.appendChild(script);
  });
}

/**
 * Merges local and remote progress dictionaries without losing work done on any device.
 */
export function mergeProgress(local = {}, remote = {}) {
  const bookmarks = Array.from(new Set([...(local.bookmarks || []), ...(remote.bookmarks || [])]));
  const revised = Array.from(new Set([...(local.revised || []), ...(remote.revised || [])]));
  const completedUnits = Array.from(
    new Set([...(local.completedUnits || []), ...(remote.completedUnits || [])])
  );

  const wrongResetAt = Math.max(Number(local.wrongResetAt) || 0, Number(remote.wrongResetAt) || 0);
  const attempts = {};
  for (const srcMap of [remote.attempts || {}, local.attempts || {}]) {
    for (const [qId, att] of Object.entries(srcMap)) {
      if (!att) continue;
      if (att.isCorrect === false && (att.at || 0) <= wrongResetAt) continue;
      const prev = attempts[qId];
      if (!prev || (att.at || 0) >= (prev.at || 0)) {
        attempts[qId] = att;
      }
    }
  }

  const notes = { ...(remote.notes || {}) };
  for (const [id, note] of Object.entries(local.notes || {})) {
    const rem = notes[id];
    if (!rem || (note?.updatedAt || 0) >= (rem?.updatedAt || 0)) {
      notes[id] = note;
    }
  }

  const revisedAt = { ...(remote.revisedAt || {}) };
  for (const [qId, ts] of Object.entries(local.revisedAt || {})) {
    if (!revisedAt[qId] || ts > revisedAt[qId]) {
      revisedAt[qId] = ts;
    }
  }

  const srs = { ...(remote.srs || {}) };
  for (const [qId, entry] of Object.entries(local.srs || {})) {
    const rem = srs[qId];
    if (!rem || (entry?.lastAt || 0) >= (rem?.lastAt || 0)) {
      srs[qId] = entry;
    }
  }

  const mockMap = new Map();
  [...(remote.mockHistory || []), ...(local.mockHistory || [])].forEach((m) => {
    if (m?.id) mockMap.set(m.id, m);
  });
  const mockHistory = Array.from(mockMap.values())
    .sort((a, b) => (b.at || 0) - (a.at || 0))
    .slice(0, 30);

  const lastSession =
    (local.lastSession?.at || 0) >= (remote.lastSession?.at || 0)
      ? local.lastSession || remote.lastSession || null
      : remote.lastSession || local.lastSession || null;

  const result = {
    bookmarks,
    revised,
    completedUnits,
    attempts,
    wrongResetAt,
    notes,
    revisedAt,
    srs,
    mockHistory,
    lastSession,
  };
  const mergedDrive = remote.driveConfig || local.driveConfig;
  if (mergedDrive) {
    const localFiles = Array.isArray(local.driveConfig?.files) ? local.driveConfig.files : [];
    const remoteFiles = Array.isArray(remote.driveConfig?.files) ? remote.driveConfig.files : [];
    const localFolders = Array.isArray(local.driveConfig?.folders) ? local.driveConfig.folders : [];
    const remoteFolders = Array.isArray(remote.driveConfig?.folders) ? remote.driveConfig.folders : [];
    result.driveConfig = {
      ...(local.driveConfig || {}),
      ...(remote.driveConfig || {}),
      files: remoteFiles.length >= localFiles.length ? remoteFiles : localFiles,
      folders: remoteFolders.length >= localFolders.length ? remoteFolders : localFolders,
      sourceMappings: {
        ...(local.driveConfig?.sourceMappings || {}),
        ...(remote.driveConfig?.sourceMappings || {}),
      },
    };
  }
  return result;
}

export async function pullProgressFromSheets({ webAppUrl, syncKey, username }) {
  const cleanUrl = validateWebAppUrl(webAppUrl);
  if (!syncKey?.trim()) {
    throw new Error('Private Sync Key (SYNC_KEY property) is required.');
  }
  const params = {
    action: 'pull',
    syncKey: syncKey.trim(),
    userKey: (username || 'mahesh').trim().toLowerCase(),
  };
  // JSONP avoids Chrome Fetch cross-origin redirect (script.google.com -> script.googleusercontent.com) CORS failures
  const data = await jsonpRequest(cleanUrl, params, 60000);
  if (!data?.ok) throw new Error(data?.error || 'Failed to pull progress from Google Sheets');
  return data;
}

export async function pushProgressToSheets({ webAppUrl, syncKey, username, progress }) {
  const cleanUrl = validateWebAppUrl(webAppUrl);
  if (!syncKey?.trim()) {
    throw new Error('Private Sync Key (SYNC_KEY property) is required.');
  }
  const cleanKey = syncKey.trim();
  const cleanUser = (username || 'mahesh').trim().toLowerCase();
  const serialized = JSON.stringify(progress || {});

  // For typical payloads (<5500 chars URI), push directly via JSONP GET with immediate JSON confirmation & zero CORS error
  if (encodeURIComponent(serialized).length < 5500) {
    const data = await jsonpRequest(cleanUrl, {
      action: 'push',
      syncKey: cleanKey,
      userKey: cleanUser,
      payload: serialized,
    });
    if (!data?.ok) throw new Error(data?.error || 'Failed to push progress to Google Sheets');
    return data;
  }

  // Large payloads: deliver POST via no-cors (no preflight/redirect CORS block) then verify via JSONP pull
  await fetch(cleanUrl, {
    method: 'POST',
    mode: 'no-cors',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: 'push',
      syncKey: cleanKey,
      userKey: cleanUser,
      progress,
    }),
  });
  await new Promise((r) => setTimeout(r, 800));
  const check = await jsonpRequest(cleanUrl, {
    action: 'pull',
    syncKey: cleanKey,
    userKey: cleanUser,
  });
  if (!check?.ok) {
    throw new Error(check?.error || 'Push verification failed. Ensure latest ProgressSync.gs is deployed as New Version.');
  }
  return { ok: true, savedAt: check.updatedAt || new Date().toISOString(), viaNoCors: true };
}

export async function listDriveReferenceFiles({ webAppUrl, syncKey, folderUrlOrId }) {
  const cleanUrl = validateWebAppUrl(webAppUrl);
  if (!syncKey?.trim()) {
    throw new Error('Private Sync Key (SYNC_KEY property) is required to list Drive folder files.');
  }
  const folderId = extractDriveFolderId(folderUrlOrId);
  const params = {
    action: 'listDriveFiles',
    syncKey: syncKey.trim(),
    ...(folderId ? { folderId } : {}),
  };
  const data = await jsonpRequest(cleanUrl, params, 60000);
  if (!data?.ok) throw new Error(data?.error || 'Could not read Google Drive folder.');
  return data;
}
