import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { fetchVault, unlockVault } from '../lib/vaultCrypto';

export default function LoginScreen({ theme, onToggleTheme, onUnlocked }) {
  const [vault, setVault] = useState(null);
  const [vaultStatus, setVaultStatus] = useState('loading'); // loading | ready | error
  const [vaultError, setVaultError] = useState('');

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberTab, setRememberTab] = useState(true);

  const [unlocking, setUnlocking] = useState(false);
  const [authError, setAuthError] = useState('');

  async function loadEncryptedVault() {
    setVaultStatus('loading');
    setVaultError('');
    try {
      const data = await fetchVault('./vault.enc.json');
      setVault(data);
      setVaultStatus('ready');
    } catch (err) {
      setVaultError(err.message || 'Failed to load encrypted vault.');
      setVaultStatus('error');
    }
  }

  useEffect(() => {
    loadEncryptedVault();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!vault || vaultStatus !== 'ready') return;
    setAuthError('');
    setUnlocking(true);

    // Yield one frame so the loading spinner paints before PBKDF2 runs
    await new Promise((r) => setTimeout(r, 20));

    try {
      const unlocked = await unlockVault(vault, username, password);
      setPassword('');
      onUnlocked(unlocked, rememberTab);
    } catch (err) {
      setAuthError(err.message || 'Invalid username or passphrase.');
    } finally {
      setUnlocking(false);
    }
  }

  return (
    <div className="login-page">
      <button
        type="button"
        className="btn btn-icon login-theme-btn"
        onClick={onToggleTheme}
        title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        aria-label="Toggle color theme"
      >
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <div className="login-card">
        <div className="login-logo">
          <Lock size={25} />
        </div>

        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <h1 style={{ margin: 0, fontSize: '1.38rem', fontWeight: 800 }}>
            APPSC Prep Vault
          </h1>
          <p className="muted small" style={{ margin: '5px 0 0' }}>
            Client-Side AES-256-GCM Encrypted Study &amp; PYQ Repository
          </p>
        </div>

        {/* Vault Fetch Status */}
        <div style={{ marginBottom: 16 }}>
          {vaultStatus === 'loading' && (
            <div className="alert alert-info">
              <Loader2 size={16} className="spin" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>Fetching encrypted vault (<span className="mono">./vault.enc.json</span>)...</span>
            </div>
          )}

          {vaultStatus === 'error' && (
            <div className="alert alert-danger" style={{ flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{vaultError}</span>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                onClick={loadEncryptedVault}
                style={{ alignSelf: 'flex-start' }}
              >
                <RefreshCw size={14} />
                Retry Fetch
              </button>
            </div>
          )}

          {vaultStatus === 'ready' && vault && (
            <div className="alert alert-success">
              <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 600 }}>Encrypted Vault Locked</div>
                <div className="xs" style={{ opacity: 0.9 }}>
                  Authorized credentials required to decrypt study data.
                </div>
              </div>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label htmlFor="vault-username" className="field-label">
              Username or Email
            </label>
            <input
              id="vault-username"
              type="text"
              className="input"
              placeholder="Authorized username or email"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              disabled={unlocking}
            />
          </div>

          <div>
            <label htmlFor="vault-password" className="field-label">
              Vault Passphrase
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="vault-password"
                type={showPassword ? 'text' : 'password'}
                className="input"
                style={{ paddingRight: 42 }}
                placeholder="Enter your passphrase"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
                disabled={unlocking}
              />
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide passphrase' : 'Show passphrase'}
                style={{
                  position: 'absolute',
                  right: 3,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 32,
                  height: 32,
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={rememberTab}
              onChange={(e) => setRememberTab(e.target.checked)}
              disabled={unlocking}
            />
            <span>Remember decrypted session in this tab (sessionStorage)</span>
          </label>

          {authError && (
            <div className="alert alert-danger">
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', padding: '11px 16px', fontWeight: 600 }}
            disabled={vaultStatus !== 'ready' || unlocking}
          >
            {unlocking ? (
              <>
                <Loader2 size={17} className="spin" />
                Deriving Key &amp; Decrypting...
              </>
            ) : (
              <>
                <KeyRound size={17} />
                Unlock Vault
              </>
            )}
          </button>
        </form>

        <div
          className="xs muted"
          style={{
            marginTop: 18,
            paddingTop: 14,
            borderTop: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <ShieldCheck size={16} style={{ flexShrink: 0, color: 'var(--primary)' }} />
          <span>
            100% browser-side decryption via Web Crypto API. No plaintext data or
            credentials ever leave your device.
          </span>
        </div>
      </div>
    </div>
  );
}
