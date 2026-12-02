import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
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
      await onUnlocked(unlocked, rememberTab);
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
            APPSC Prep Portal
          </h1>
          <p className="muted small" style={{ margin: '5px 0 0' }}>
            Unified Prelims, Mains, Syllabus &amp; PYQ Revision Workspace
          </p>
        </div>

        {/* Workspace Load Indicator (quiet unless loading or errored) */}
        {vaultStatus === 'loading' && (
          <div style={{ marginBottom: 14 }}>
            <div className="alert alert-info">
              <Loader2 size={16} className="spin" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>Preparing workspace...</span>
            </div>
          </div>
        )}
        {vaultStatus === 'error' && (
          <div style={{ marginBottom: 14 }}>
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
                Retry Connection
              </button>
            </div>
          </div>
        )}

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
              Passphrase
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
            <span>Keep me signed in across refresh</span>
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
                Signing in...
              </>
            ) : (
              <>
                <KeyRound size={17} />
                Sign In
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
            Private on-device session storage. Your credentials never leave your browser.
          </span>
        </div>
      </div>
    </div>
  );
}
