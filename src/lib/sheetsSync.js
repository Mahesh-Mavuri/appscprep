/**
 * Cross-device personal Google Sheets synchronization via user-owned Apps Script Web App.
 * Credentials (Web App URL & syncKey) live ONLY in the authenticated user's browser localStorage,
 * never in the GitHub repository or build bundle.
 */

const SHEETS_CFG_KEY_PREFIX = 'appscprep_sheets_cfg_';

export function loadSheetsConfig(username) {
  if (!username) return { webAppUrl: '', syncKey: '', autoSync: true, lastSyncedAt: null };
  try {
    const raw = localStorage.getItem(`${SHEETS_CFG_KEY_PREFIX}${username.trim().toLowerCase()}`);
    if (!raw) return { webAppUrl: '', syncKey: '', autoSync: true, lastSyncedAt: null };
    return {
      webAppUrl: '',
      syncKey: '',
      autoSync: true,
      lastSyncedAt: null,
      ...JSON.parse(raw),
    };
  } catch {
    return { webAppUrl: '', syncKey: '', autoSync: true, lastSyncedAt: null };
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

/**
 * Merges local and remote progress dictionaries without losing work done on any device.
 */
export function mergeProgress(local = {}, remote = {}) {
  const bookmarks = Array.from(new Set([...(local.bookmarks || []), ...(remote.bookmarks || [])]));
  const revised = Array.from(new Set([...(local.revised || []), ...(remote.revised || [])]));
  const completedUnits = Array.from(
    new Set([...(local.completedUnits || []), ...(remote.completedUnits || [])])
  );

  const attempts = { ...(remote.attempts || {}) };
  for (const [qId, att] of Object.entries(local.attempts || {})) {
    const rem = attempts[qId];
    if (!rem || (att?.at || 0) >= (rem?.at || 0)) {
      attempts[qId] = att;
    }
  }

  return { bookmarks, revised, completedUnits, attempts };
}

export async function pullProgressFromSheets({ webAppUrl, syncKey, username }) {
  if (!webAppUrl?.trim() || !syncKey?.trim()) {
    throw new Error('Google Apps Script Web App URL and Sync Key are required.');
  }
  const url = new URL(webAppUrl.trim());
  url.searchParams.set('action', 'pull');
  url.searchParams.set('syncKey', syncKey.trim());
  url.searchParams.set('userKey', (username || 'mahesh').trim().toLowerCase());

  const res = await fetch(url.toString(), { method: 'GET', cache: 'no-store' });
  if (!res.ok) throw new Error(`Sheets sync HTTP ${res.status}`);
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Failed to pull progress from Google Sheets');
  return data;
}

export async function pushProgressToSheets({ webAppUrl, syncKey, username, progress }) {
  if (!webAppUrl?.trim() || !syncKey?.trim()) {
    throw new Error('Google Apps Script Web App URL and Sync Key are required.');
  }
  // Use text/plain to avoid CORS preflight failures on Google Apps Script Web Apps
  const res = await fetch(webAppUrl.trim(), {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: 'push',
      syncKey: syncKey.trim(),
      userKey: (username || 'mahesh').trim().toLowerCase(),
      progress,
    }),
  });
  if (!res.ok) throw new Error(`Sheets push HTTP ${res.status}`);
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Failed to push progress to Google Sheets');
  return data;
}
