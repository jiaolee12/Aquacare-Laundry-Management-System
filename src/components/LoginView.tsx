import React, { useEffect, useState } from 'react';
import { Check, Copy, KeyRound, Lock, RotateCcw, ShieldCheck } from 'lucide-react';
import { Language, Translations } from '../i18n/translations';
import { User } from '../engine/shopEngine';
import { apiFetch } from '../engine/apiClient';
import { AquaLogo } from './AquaLogo';
import {
  LanguageSelector,
  LiveDateTimeBadge,
  ThemeMode,
  ThemeToggle,
} from './Controls';

interface LoginViewProps {
  t: Translations;
  lang: Language;
  onLangChange: (lang: Language) => void;
  timeZone: string;
  theme: ThemeMode;
  onThemeToggle: () => void;
  onLogin: (user: User, token: string) => void;
}

function generateRecoveryCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const part1 = Array.from(bytes.slice(0, 4), (b) => alphabet[b % alphabet.length]).join('');
  const part2 = Array.from(bytes.slice(4, 8), (b) => alphabet[b % alphabet.length]).join('');
  return `AQUA-${part1}-${part2}`;
}

export const LoginView: React.FC<LoginViewProps> = ({
  t,
  lang,
  onLangChange,
  timeZone,
  theme,
  onThemeToggle,
  onLogin,
}) => {
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [envAdminActive, setEnvAdminActive] = useState(false);
  const [recoveryConfigured, setRecoveryConfigured] = useState(true);
  const [recoveryMode, setRecoveryMode] = useState(false);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [recoveryCopied, setRecoveryCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());

  const isLocked = lockedUntil !== null && now < lockedUntil;

  useEffect(() => {
    let cancelled = false;
    const loadStatus = async () => {
      try {
        const res = await apiFetch('api/auth/status');
        if (!res.ok) throw new Error('status');
        const data = (await res.json()) as {
          needsSetup?: boolean;
          envAdminActive?: boolean;
          recoveryConfigured?: boolean;
        };
        if (!cancelled) {
          const setup = Boolean(data.needsSetup);
          setNeedsSetup(setup);
          setEnvAdminActive(Boolean(data.envAdminActive));
          setRecoveryConfigured(data.recoveryConfigured !== false);
          if (setup) {
            setUsername('admin');
            setRecoveryCode(generateRecoveryCode());
          }
        }
      } catch {
        if (!cancelled) {
          setError(t.errServerError);
        }
      } finally {
        if (!cancelled) {
          setCheckingStatus(false);
        }
      }
    };
    void loadStatus();
    return () => {
      cancelled = true;
    };
  }, [t.errServerError]);

  useEffect(() => {
    if (lockedUntil === null) return;
    const id = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= lockedUntil) {
        setLockedUntil(null);
        setError('');
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [lockedUntil]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked || submitting) return;

    setSubmitting(true);
    setError('');
    try {
      const res = await apiFetch('api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      });
      const data = (await res.json()) as {
        user?: User;
        token?: string;
        error?: string;
        retryAfterMs?: number;
      };

      if (res.ok && data.user && data.token) {
        setPassword('');
        onLogin(data.user, data.token);
        return;
      }

      setPassword('');
      if (res.status === 429) {
        const waitMs = typeof data.retryAfterMs === 'number' ? data.retryAfterMs : 5000;
        setLockedUntil(Date.now() + waitMs);
        setNow(Date.now());
        setError(t.errLockout);
      } else if (data.error === 'ACCOUNT_DISABLED') {
        setError(t.errAccountDisabled);
      } else {
        setError(t.errWrongCreds);
      }
    } catch {
      setError(t.errServerError);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const cleanUser = username.trim();
    const cleanDisplay = displayName.trim();
    const cleanRecovery = recoveryCode.trim();

    if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(cleanUser)) {
      setError(t.setupErrUsernameFormat);
      return;
    }
    if (!cleanDisplay) {
      setError(t.usersDisplayNameLabel);
      return;
    }
    if (password.length < 6) {
      setError(t.setupErrPasswordMin);
      return;
    }
    if (password !== confirmPassword) {
      setError(t.setupErrPasswordMismatch);
      return;
    }
    if (cleanRecovery.length < 6) {
      setError(t.setupErrRecoveryMin);
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await apiFetch('api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: cleanUser,
          displayName: cleanDisplay,
          password,
          recoveryCode: cleanRecovery,
        }),
      });
      const data = (await res.json()) as {
        user?: User;
        token?: string;
        error?: string;
      };

      if (res.ok && data.user && data.token) {
        setPassword('');
        setConfirmPassword('');
        setRecoveryCode('');
        onLogin(data.user, data.token);
        return;
      }

      if (res.status === 409) {
        setNeedsSetup(false);
        setPassword('');
        setConfirmPassword('');
        setRecoveryCode('');
        setError('');
        return;
      }

      if (data.error === 'INVALID_USERNAME') setError(t.setupErrUsernameFormat);
      else if (data.error === 'INVALID_PASSWORD_LENGTH') setError(t.setupErrPasswordMin);
      else if (data.error === 'INVALID_RECOVERY_CODE_LENGTH') setError(t.setupErrRecoveryMin);
      else setError(t.errServerError);
    } catch {
      setError(t.errServerError);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecoverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked || submitting) return;

    const cleanRecovery = recoveryCode.trim();
    const cleanUser = username.trim();

    if (cleanRecovery.length < 4) {
      setError(t.recoveryErrInvalidCode);
      return;
    }
    if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(cleanUser)) {
      setError(t.setupErrUsernameFormat);
      return;
    }
    if (password.length < 6) {
      setError(t.setupErrPasswordMin);
      return;
    }
    if (password !== confirmPassword) {
      setError(t.setupErrPasswordMismatch);
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await apiFetch('api/auth/recover-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recoveryCode: cleanRecovery,
          newUsername: cleanUser,
          newPassword: password,
        }),
      });
      const data = (await res.json()) as {
        user?: User;
        token?: string;
        error?: string;
        retryAfterMs?: number;
      };

      if (res.ok && data.user && data.token) {
        setPassword('');
        setConfirmPassword('');
        setRecoveryCode('');
        onLogin(data.user, data.token);
        return;
      }

      if (res.status === 429) {
        const waitMs = typeof data.retryAfterMs === 'number' ? data.retryAfterMs : 5000;
        setLockedUntil(Date.now() + waitMs);
        setNow(Date.now());
        setError(t.errLockout);
      } else if (data.error === 'RECOVERY_NOT_CONFIGURED') {
        setError(t.recoveryErrNotConfigured);
      } else if (data.error === 'INVALID_RECOVERY_CODE') {
        setError(t.recoveryErrInvalidCode);
      } else if (data.error === 'USERNAME_TAKEN') {
        setError(t.recoveryErrUsernameTaken);
      } else if (data.error === 'INVALID_USERNAME') {
        setError(t.setupErrUsernameFormat);
      } else if (data.error === 'INVALID_PASSWORD_LENGTH') {
        setError(t.setupErrPasswordMin);
      } else {
        setError(t.errServerError);
      }
    } catch {
      setError(t.errServerError);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyRecovery = async () => {
    if (!recoveryCode.trim()) return;
    try {
      await navigator.clipboard.writeText(recoveryCode.trim());
      setRecoveryCopied(true);
      window.setTimeout(() => setRecoveryCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const openRecoveryMode = () => {
    setRecoveryMode(true);
    setError('');
    setPassword('');
    setConfirmPassword('');
    setRecoveryCode('');
    if (!username.trim()) {
      setUsername('admin');
    }
  };

  const closeRecoveryMode = () => {
    setRecoveryMode(false);
    setError('');
    setPassword('');
    setConfirmPassword('');
    setRecoveryCode('');
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] text-slate-800 dark:bg-[#0B1120] dark:text-slate-100 flex flex-col transition-colors">
      <header className="w-full px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 bg-white/80 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex items-center gap-3">
          <AquaLogo size={32} />
          <span className="font-display text-base font-bold tracking-tight text-sky-700 dark:text-sky-400 whitespace-nowrap">
            {t.business}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <LiveDateTimeBadge timeZone={timeZone} className="hidden sm:inline-flex" />
          <LanguageSelector lang={lang} onChange={onLangChange} t={t} />
          <ThemeToggle theme={theme} onToggle={onThemeToggle} t={t} />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col items-center text-center mb-7">
            <AquaLogo size={96} className="mb-4" />
            <h1 className="font-display text-2xl font-bold tracking-tight text-sky-800 dark:text-sky-300">
              {t.business}
            </h1>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200 mt-2">
              {needsSetup ? t.setupTitle : recoveryMode ? t.recoveryTitle : t.signInTitle}
            </p>
            {(needsSetup || recoveryMode) && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed max-w-xs">
                {needsSetup ? t.setupSubtitle : t.recoverySubtitle}
              </p>
            )}
          </div>

          {checkingStatus ? (
            <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              ...
            </div>
          ) : needsSetup ? (
            <form onSubmit={handleSetupSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="setup-display-name"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  {t.usersDisplayNameLabel}
                </label>
                <input
                  id="setup-display-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={t.setupDisplayNamePlaceholder}
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-400"
                />
              </div>

              <div>
                <label
                  htmlFor="setup-username"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  {t.username}
                </label>
                <input
                  id="setup-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-400"
                />
              </div>

              <div>
                <label
                  htmlFor="setup-password"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  {t.password}
                </label>
                <input
                  id="setup-password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.usersPasswordMinHint}
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-400"
                />
              </div>

              <div>
                <label
                  htmlFor="setup-confirm"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  {t.setupConfirmPassword}
                </label>
                <input
                  id="setup-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-400"
                />
              </div>

              <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 space-y-2 dark:border-sky-900/60 dark:bg-sky-950/30">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="setup-recovery"
                    className="text-xs font-bold text-sky-900 dark:text-sky-200"
                  >
                    {t.setupRecoveryLabel}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setRecoveryCode(generateRecoveryCode());
                        setRecoveryCopied(false);
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-white px-2 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-50 dark:border-sky-800 dark:bg-slate-900 dark:text-sky-300 cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>{t.setupGenerateBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyRecovery}
                      className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-white px-2 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-50 dark:border-sky-800 dark:bg-slate-900 dark:text-sky-300 cursor-pointer"
                    >
                      {recoveryCopied ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          <span>{t.setupCopiedBtn}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>{t.setupCopyBtn}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <input
                  id="setup-recovery"
                  type="text"
                  value={recoveryCode}
                  onChange={(e) => {
                    setRecoveryCode(e.target.value);
                    setRecoveryCopied(false);
                  }}
                  placeholder={t.setupRecoveryPlaceholder}
                  required
                  className="w-full rounded-lg border border-sky-200 bg-white px-3 py-2 font-mono text-sm font-semibold text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-sky-800 dark:bg-slate-950 dark:text-slate-100"
                />
                <p className="text-[11px] leading-relaxed text-sky-800/90 dark:text-sky-300/90">
                  {t.setupRecoveryHint}
                </p>
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5"
                >
                  <Lock className="h-3.5 w-3.5 shrink-0" />
                  <span>{error}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-sky-700 disabled:bg-slate-300 disabled:text-slate-500 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>{t.setupCreateAdminBtn}</span>
              </button>
            </form>
          ) : recoveryMode ? (
            <form onSubmit={handleRecoverySubmit} className="space-y-4">
              {!recoveryConfigured && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
                  {t.recoveryNotConfiguredHint}
                </div>
              )}

              <div>
                <label
                  htmlFor="recover-code"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  {t.recoveryCodeLabel}
                </label>
                <input
                  id="recover-code"
                  type="text"
                  value={recoveryCode}
                  onChange={(e) => setRecoveryCode(e.target.value)}
                  disabled={isLocked || submitting}
                  placeholder={t.recoveryCodePlaceholder}
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-400"
                />
              </div>

              <div>
                <label
                  htmlFor="recover-username"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  {t.recoveryNewUsernameLabel}
                </label>
                <input
                  id="recover-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={isLocked || submitting}
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-400"
                />
              </div>

              <div>
                <label
                  htmlFor="recover-password"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  {t.recoveryNewPasswordLabel}
                </label>
                <input
                  id="recover-password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLocked || submitting}
                  placeholder={t.usersPasswordMinHint}
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-400"
                />
              </div>

              <div>
                <label
                  htmlFor="recover-confirm"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  {t.recoveryConfirmPasswordLabel}
                </label>
                <input
                  id="recover-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={isLocked || submitting}
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-400"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-start gap-1.5"
                >
                  <Lock className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={isLocked || submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-sky-700 disabled:bg-slate-300 disabled:text-slate-500 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>{t.recoverySubmitBtn}</span>
              </button>

              <button
                type="button"
                onClick={closeRecoveryMode}
                className="w-full text-center text-xs font-semibold text-sky-700 hover:text-sky-800 dark:text-sky-400 dark:hover:text-sky-300 cursor-pointer"
              >
                {t.recoveryBackToLogin}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  {t.username}
                </label>
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={isLocked || submitting}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-400"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  {t.password}
                </label>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLocked || submitting}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-400"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5"
                >
                  <Lock className="h-3.5 w-3.5 shrink-0" />
                  <span>{error}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={isLocked || submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-sky-700 disabled:bg-slate-300 disabled:text-slate-500 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 cursor-pointer"
              >
                <KeyRound className="h-4 w-4" />
                <span>{t.signInBtn}</span>
              </button>

              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={openRecoveryMode}
                  className="text-xs font-semibold text-sky-700 hover:text-sky-800 hover:underline dark:text-sky-400 dark:hover:text-sky-300 cursor-pointer"
                >
                  {t.forgotCredsLink}
                </button>
              </div>

              {envAdminActive && (
                <p className="text-xs text-center text-slate-500 dark:text-slate-400 pt-1">
                  {t.envAdminNotice}
                </p>
              )}
            </form>
          )}
        </div>
      </main>
    </div>
  );
};
