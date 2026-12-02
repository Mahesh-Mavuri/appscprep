import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Encrypts merged canonical data/*.json into public/vault.enc.json using AES-256-GCM
 * with PBKDF2-SHA256 key-wrapping slots so multiple predefined authorized users
 * can decrypt the same vault using their own credentials without storing passwords in plaintext.
 *
 * Env vars:
 *   VAULT_USERS_JSON: JSON array of [{ "username": "mahesh", "password": "...", "role": "admin", "displayName": "Mahesh Mavuri" }]
 *   OR VAULT_USERNAME + VAULT_PASSWORD (single admin fallback for local dev/CI)
 */

const DATA_DIR = path.resolve('data');
const OUT_FILE = path.resolve('public/vault.enc.json');
const PBKDF2_ITERATIONS = 250000;

function deriveWrappingKey(username, password, salt) {
  const secret = `${username.trim().toLowerCase()}:${password}`;
  return crypto.pbkdf2Sync(secret, salt, PBKDF2_ITERATIONS, 32, 'sha256');
}

function aesGcmEncrypt(key, plaintextBuffer) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintextBuffer), cipher.final()]);
  const authTag = cipher.getAuthTag();
  // Web Crypto AES-GCM expects ciphertext || authTag appended together
  return {
    iv: iv.toString('base64'),
    data: Buffer.concat([ciphertext, authTag]).toString('base64'),
  };
}

function loadUsersFromEnv() {
  if (process.env.VAULT_USERS_JSON) {
    const parsed = JSON.parse(process.env.VAULT_USERS_JSON);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new Error('VAULT_USERS_JSON must be a non-empty JSON array');
    }
    return parsed;
  }
  const username = process.env.VAULT_USERNAME || 'mahesh';
  const password = process.env.VAULT_PASSWORD || process.env.ADMIN_PASS;
  if (!password) {
    throw new Error(
      'Missing credentials for vault encryption. Set VAULT_USERS_JSON or VAULT_PASSWORD environment variable.'
    );
  }
  return [
    {
      username,
      password,
      role: 'admin',
      displayName: process.env.VAULT_DISPLAY_NAME || 'Mahesh Mavuri',
    },
  ];
}

function main() {
  const users = loadUsersFromEnv();
  const syllabus = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'syllabus.json'), 'utf8'));
  const sources = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'sources.json'), 'utf8'));
  const questions = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'questions.json'), 'utf8'));
  const meta = fs.existsSync(path.join(DATA_DIR, 'meta.json'))
    ? JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'meta.json'), 'utf8'))
    : {};

  const payloadObj = {
    version: 1,
    generatedAt: new Date().toISOString(),
    meta,
    syllabus,
    sources,
    questions,
  };

  const payloadBuf = Buffer.from(JSON.stringify(payloadObj), 'utf8');
  const dek = crypto.randomBytes(32); // Data Encryption Key
  const encryptedPayload = aesGcmEncrypt(dek, payloadBuf);

  const keySlots = users.map((u) => {
    if (!u.username || !u.password) {
      throw new Error('Each user in VAULT_USERS_JSON must have username and password');
    }
    const salt = crypto.randomBytes(16);
    const kek = deriveWrappingKey(u.username, u.password, salt);
    const wrappedDek = aesGcmEncrypt(kek, dek);
    const usernameHash = crypto
      .createHash('sha256')
      .update(u.username.trim().toLowerCase())
      .digest('hex');

    const profileJson = Buffer.from(
      JSON.stringify({
        username: u.username.trim(),
        role: u.role || 'viewer',
        displayName: u.displayName || u.username,
      }),
      'utf8'
    );
    const wrappedProfile = aesGcmEncrypt(kek, profileJson);

    return {
      id: usernameHash,
      kdf: 'PBKDF2-SHA256',
      iterations: PBKDF2_ITERATIONS,
      salt: salt.toString('base64'),
      wrappedKey: wrappedDek,
      profile: wrappedProfile,
    };
  });

  const vault = {
    format: 'appscprep-vault-v1',
    cipher: 'AES-256-GCM',
    createdAt: new Date().toISOString(),
    stats: {
      exams: syllabus.exams?.length || 0,
      questions: questions.length || 0,
      sources: sources.length || 0,
    },
    keySlots,
    payload: encryptedPayload,
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(vault));
  console.log(
    `[encrypt-vault] Encrypted ${questions.length} questions, ${sources.length} sources across ${keySlots.length} user slot(s) -> ${OUT_FILE} (${(fs.statSync(OUT_FILE).size / 1024).toFixed(1)} KB)`
  );
}

main();
