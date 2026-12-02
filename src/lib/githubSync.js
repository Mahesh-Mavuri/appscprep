/**
 * Direct GitHub REST API sync helper for committing updated data/questions.json
 * from the Admin in-app editor. PAT is stored ONLY in browser localStorage.
 */

const PAT_STORAGE_KEY = 'appscprep_github_pat';
const REPO_CFG_STORAGE_KEY = 'appscprep_github_repo_cfg';

export const DEFAULT_REPO_CONFIG = {
  owner: 'Mahesh-Mavuri',
  repo: 'appscprep',
  branch: 'main',
  filePath: 'data/questions.json',
};

export function loadStoredPat() {
  try {
    return localStorage.getItem(PAT_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveStoredPat(pat) {
  try {
    if (!pat) {
      localStorage.removeItem(PAT_STORAGE_KEY);
    } else {
      localStorage.setItem(PAT_STORAGE_KEY, pat.trim());
    }
  } catch {
    // ignore
  }
}

export function loadRepoConfig() {
  try {
    const raw = localStorage.getItem(REPO_CFG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_REPO_CONFIG };
    return { ...DEFAULT_REPO_CONFIG, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_REPO_CONFIG };
  }
}

export function saveRepoConfig(cfg) {
  try {
    localStorage.setItem(REPO_CFG_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

function utf8ToBase64(text) {
  const bytes = new TextEncoder().encode(text);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function ghHeaders(pat) {
  return {
    Authorization: `Bearer ${pat.trim()}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  };
}

/**
 * Fetches current file SHA and commits updated questions.json to GitHub main branch.
 */
export async function commitQuestionsToGitHub({
  pat,
  owner = DEFAULT_REPO_CONFIG.owner,
  repo = DEFAULT_REPO_CONFIG.repo,
  branch = DEFAULT_REPO_CONFIG.branch,
  filePath = DEFAULT_REPO_CONFIG.filePath,
  questions,
  commitMessage,
}) {
  if (!pat || !pat.trim()) {
    throw new Error('Please enter and save your GitHub Personal Access Token (PAT) first.');
  }

  const encodedPath = filePath
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  const apiUrl = `https://api.github.com/repos/${encodeURIComponent(
    owner.trim()
  )}/${encodeURIComponent(repo.trim())}/contents/${encodedPath}`;

  // 1. Fetch current SHA
  let existingSha;
  const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch.trim())}`, {
    method: 'GET',
    headers: ghHeaders(pat),
  });

  if (getRes.status === 200) {
    const meta = await getRes.json();
    existingSha = meta.sha;
  } else if (getRes.status !== 404) {
    const errBody = await getRes.json().catch(() => ({}));
    throw new Error(
      `GitHub read failed (${getRes.status}): ${errBody.message || getRes.statusText}`
    );
  }

  // 2. Commit updated JSON
  const formattedJson = JSON.stringify(questions, null, 2) + '\n';
  const payload = {
    message:
      commitMessage?.trim() ||
      `chore(data): update ${filePath} (${questions.length} questions)`,
    content: utf8ToBase64(formattedJson),
    branch: branch.trim(),
    ...(existingSha ? { sha: existingSha } : {}),
  };

  const putRes = await fetch(apiUrl, {
    method: 'PUT',
    headers: ghHeaders(pat),
    body: JSON.stringify(payload),
  });

  const putBody = await putRes.json().catch(() => ({}));
  if (!putRes.ok) {
    throw new Error(
      `GitHub commit failed (${putRes.status}): ${putBody.message || putRes.statusText}`
    );
  }

  return {
    commitSha: putBody.commit?.sha,
    commitUrl: putBody.commit?.html_url,
    contentSha: putBody.content?.sha,
    actionsUrl: `https://github.com/${owner.trim()}/${repo.trim()}/actions`,
  };
}

/**
 * Fetches latest GitHub Actions workflow runs for deployment status feedback.
 */
export async function fetchRecentWorkflowRuns({
  pat,
  owner = DEFAULT_REPO_CONFIG.owner,
  repo = DEFAULT_REPO_CONFIG.repo,
}) {
  if (!pat || !pat.trim()) return [];
  const url = `https://api.github.com/repos/${encodeURIComponent(
    owner.trim()
  )}/${encodeURIComponent(repo.trim())}/actions/runs?per_page=3`;
  const res = await fetch(url, { headers: ghHeaders(pat) });
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data.workflow_runs) ? data.workflow_runs : [];
}
