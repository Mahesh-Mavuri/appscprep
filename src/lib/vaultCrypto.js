/**
 * Client-side AES-256-GCM + PBKDF2-SHA256 vault decryption using Web Crypto API.
 * Mirrors scripts/encrypt-vault.mjs format (`appscprep-vault-v1`).
 */

const SESSION_KEY = 'appscprep_decrypted_session_v1';

export function base64ToBytes(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function sha256Hex(input) {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function deriveWrappingKey(username, password, saltB64, iterations) {
  const normalizedUser = username.trim().toLowerCase();
  const secret = `${normalizedUser}:${password}`;
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: base64ToBytes(saltB64),
      iterations: Number(iterations) || 250000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );
}

async function aesGcmDecryptBytes(cryptoKey, cipherPayload) {
  if (!cipherPayload?.iv || !cipherPayload?.data) {
    throw new Error('Malformed encrypted payload');
  }
  const iv = base64ToBytes(cipherPayload.iv);
  const ciphertextWithTag = base64ToBytes(cipherPayload.data);
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    ciphertextWithTag
  );
  return new Uint8Array(decrypted);
}

/**
 * Fetches public/vault.enc.json relative to the app base path.
 */
export async function fetchVault(url = './vault.enc.json') {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(
      `Unable to load encrypted vault (${response.status} ${response.statusText}). Run "npm run encrypt" or deploy via GitHub Actions.`
    );
  }
  const vault = await response.json();
  if (
    !vault ||
    vault.format !== 'appscprep-vault-v1' ||
    !Array.isArray(vault.keySlots) ||
    !vault.payload?.iv ||
    !vault.payload?.data
  ) {
    throw new Error('Encrypted vault file is corrupted or has an unsupported format.');
  }
  return vault;
}

/**
 * Decrypts vault using user credentials -> returns { data, user }.
 */
export async function unlockVault(vault, username, password) {
  const cleanUser = (username || '').trim();
  if (!cleanUser || !password) {
    throw new Error('Please enter both username and passphrase.');
  }
  if (!globalThis.crypto?.subtle) {
    throw new Error(
      'Web Crypto API is unavailable. Please access this app over HTTPS or localhost.'
    );
  }

  const slotId = await sha256Hex(cleanUser.toLowerCase());
  const slot = vault.keySlots.find((s) => s.id === slotId);
  if (!slot) {
    throw new Error('Invalid username or passphrase.');
  }

  try {
    const kek = await deriveWrappingKey(
      cleanUser,
      password,
      slot.salt,
      slot.iterations
    );

    // 1. Unwrap 256-bit DEK
    const rawDek = await aesGcmDecryptBytes(kek, slot.wrappedKey);
    const dek = await crypto.subtle.importKey(
      'raw',
      rawDek,
      { name: 'AES-GCM' },
      false,
      ['decrypt']
    );

    // 2. Decrypt user profile (encrypted object in v1, with plain-object fallback)
    let profile;
    if (slot.profile?.iv && slot.profile?.data) {
      const profileBytes = await aesGcmDecryptBytes(kek, slot.profile);
      profile = JSON.parse(new TextDecoder().decode(profileBytes));
    } else if (slot.profile && typeof slot.profile === 'object') {
      profile = slot.profile;
    } else {
      profile = { username: cleanUser, role: 'viewer', displayName: cleanUser };
    }

    // 3. Decrypt study vault payload
    const payloadBytes = await aesGcmDecryptBytes(dek, vault.payload);
    const parsed = JSON.parse(new TextDecoder().decode(payloadBytes));

    return {
      data: {
        version: parsed.version || 1,
        generatedAt: parsed.generatedAt || vault.createdAt || null,
        meta: parsed.meta || {},
        syllabus: parsed.syllabus || { commonGsmaUnits: [], exams: [] },
        sources: Array.isArray(parsed.sources) ? parsed.sources : [],
        questions: Array.isArray(parsed.questions) ? parsed.questions : [],
      },
      user: {
        username: profile.username || cleanUser,
        role: profile.role || 'viewer',
        displayName: profile.displayName || profile.username || cleanUser,
      },
    };
  } catch {
    throw new Error('Invalid username or passphrase.');
  }
}

export function saveTabSession(session) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return { saved: true };
  } catch (err) {
    return {
      saved: false,
      warning:
        'Session unlocked, but payload exceeds browser sessionStorage quota so auto-unlock on refresh is skipped.',
      error: err,
    };
  }
}

export function loadTabSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.data || !parsed?.user) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearTabSession() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore storage errors
  }
}
