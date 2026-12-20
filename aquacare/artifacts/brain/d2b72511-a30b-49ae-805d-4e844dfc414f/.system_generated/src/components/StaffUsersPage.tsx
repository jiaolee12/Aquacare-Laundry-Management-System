import React, { useCallback, useEffect, useState } from 'react';
import { KeyRound, ShieldCheck, Trash2, UserPlus, X } from 'lucide-react';
import { Translations } from '../i18n/translations';
import { User, UserRole } from '../engine/shopEngine';
import { apiFetch } from '../engine/apiClient';
import { ConfirmModal } from './Modals';

interface StaffUsersPageProps {
  currentUser: User;
  token: string;
  t: Translations;
  onLogAction: (format: (tr: Translations) => string) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

export const StaffUsersPage: React.FC<StaffUsersPageProps> = ({
  currentUser,
  token,
  t,
  onLogAction,
  onNotify,
}) => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [role, setRole] = useState<UserRole>('Staff');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [resetTarget, setResetTarget] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

  const mapServerError = useCallback(
    (code?: string): string => {
      switch (code) {
        case 'INVALID_USERNAME':
          return t.setupErrUsernameFormat;
        case 'INVALID_PASSWORD_LENGTH':
          return t.setupErrPasswordMin;
        case 'USERNAME_TAKEN':
          return t.usersErrUsernameTaken;
        case 'LAST_ADMIN_REQUIRED':
          return t.usersErrLastAdmin;
        case 'CANNOT_DISABLE_SELF':
        case 'CANNOT_DELETE_SELF':
          return t.usersErrSelfAction;
        case 'ENV_ADMIN_PASSWORD_MANAGED':
        case 'ENV_ADMIN_LOCKED':
          return t.usersErrEnvLocked;
        default:
          return t.errServerError;
      }
    },
    [t]
  );

  const fetchUsers = useCallback(async () => {
    try {
      const res = await apiFetch('api/users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('fetch_failed');
      const data = (await res.json()) as { users: User[] };
      setUsers(data.users || []);
    } catch {
      onNotify(t.errServerError, true);
    } finally {
      setLoading(false);
    }
  }, [token, onNotify, t.errServerError]);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = displayName.trim();
    const cleanUsername = username.trim();

    if (!cleanName) {
      onNotify(t.usersDisplayNameLabel, true);
      return;
    }
    if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(cleanUsername)) {
      onNotify(t.setupErrUsernameFormat, true);
      return;
    }
    if (password.length < 6) {
      onNotify(t.setupErrPasswordMin, true);
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch('api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          displayName: cleanName,
          username: cleanUsername,
          role,
          password,
        }),
      });
      const data = (await res.json()) as { user?: User; error?: string };
      if (!res.ok || !data.user) {
        onNotify(mapServerError(data.error), true);
        return;
      }

      const created = data.user;
      setUsers((prev) => [...prev, created]);
      setDisplayName('');
      setUsername('');
      setRole('Staff');
      setPassword('');
      const roleText = created.role === 'Admin' ? t.roleAdmin : t.roleStaff;
      onNotify(t.usersAddedMsg(created.displayName, roleText));
      onLogAction((tr) =>
        tr.logUserAdded(created.username, created.role === 'Admin' ? tr.roleAdmin : tr.roleStaff)
      );
    } catch {
      onNotify(t.errServerError, true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateUser = async (
    target: User,
    patch: { role?: UserRole; active?: boolean; password?: string }
  ) => {
    try {
      const res = await apiFetch(`api/users/${target.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as { user?: User; error?: string };
      if (!res.ok || !data.user) {
        onNotify(mapServerError(data.error), true);
        return false;
      }
      const updated = data.user;
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      onNotify(t.usersUpdatedMsg(updated.displayName));
      onLogAction((tr) => tr.logUserUpdated(updated.username));
      return true;
    } catch {
      onNotify(t.errServerError, true);
      return false;
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    if (newPassword.length < 6) {
      onNotify(t.setupErrPasswordMin, true);
      return;
    }
    const ok = await handleUpdateUser(resetTarget, { password: newPassword });
    if (ok) {
      setResetTarget(null);
      setNewPassword('');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    try {
      const res = await apiFetch(`api/users/${target.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        onNotify(mapServerError(data.error), true);
        setDeleteTarget(null);
        return;
      }
      setUsers((prev) => prev.filter((u) => u.id !== target.id));
      setDeleteTarget(null);
      onNotify(t.usersRemovedMsg(target.displayName));
      onLogAction((tr) => tr.logUserRemoved(target.username));
    } catch {
      onNotify(t.errServerError, true);
      setDeleteTarget(null);
    }
  };

  const adminCount = users.filter((u) => u.role === 'Admin' && u.active).length;
  const staffCount = users.filter((u) => u.role === 'Staff' && u.active).length;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
          {t.usersHeading}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{t.usersSubtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.usersTotalCount}
          </p>
          <p className="font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-2">
            {users.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.usersAdminCount}
          </p>
          <p className="font-display text-3xl font-bold text-sky-600 dark:text-sky-400 tabular-nums mt-2">
            {adminCount}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.usersStaffCount}
          </p>
          <p className="font-display text-3xl font-bold text-teal-600 dark:text-teal-400 tabular-nums mt-2">
            {staffCount}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Left: Create Account Form */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 mb-4">
            {t.usersAddFormTitle}
          </h3>

          <form onSubmit={handleAddUser} className="space-y-3.5">
            <div>
              <label
                htmlFor="user-display-name"
                className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
              >
                {t.usersDisplayNameLabel}
              </label>
              <input
                id="user-display-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={t.setupDisplayNamePlaceholder}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="user-username"
                className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
              >
                {t.username}
              </label>
              <input
                id="user-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. maria.staff"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-mono text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                {t.usersColRole}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {(['Staff', 'Admin'] as const).map((r) => {
                  const active = role === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRole(r)}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-400 dark:bg-sky-950/60 dark:text-sky-300'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {r === 'Admin' ? t.roleAdmin : t.roleStaff}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="user-password"
                className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
              >
                {t.password}
              </label>
              <input
                id="user-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t.usersPasswordMinHint}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-sky-700 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="h-4 w-4" />
              <span>{t.usersAddBtn}</span>
            </button>
          </form>
        </div>

        {/* Right: Accounts Table */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800">
                  <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t.usersColAccount}
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t.usersColRole}
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t.usersColStatus}
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                    {t.usersColActions}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {loading ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-12 px-4 text-center text-sm text-slate-500 dark:text-slate-400"
                    >
                      ...
                    </td>
                  </tr>
                ) : (
                  users.map((u) => {
                    const isSelf = u.id === currentUser.id;
                    const envLocked = Boolean(u.isEnvManaged);
                    return (
                      <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {u.displayName}
                            </span>
                            {isSelf && (
                              <span className="text-[11px] font-bold text-sky-600 dark:text-sky-400">
                                · {t.usersYouLabel}
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                            @{u.username}
                            {envLocked && ` · ${t.usersEnvManagedNote}`}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <select
                            aria-label={`${t.usersColRole} ${u.username}`}
                            value={u.role}
                            disabled={envLocked}
                            onChange={(e) => {
                              const nextRole = e.target.value as UserRole;
                              void handleUpdateUser(u, { role: nextRole });
                            }}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 focus:border-sky-600 focus:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                          >
                            <option value="Staff">{t.roleStaff}</option>
                            <option value="Admin">{t.roleAdmin}</option>
                          </select>
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold whitespace-nowrap">
                          <span
                            className={
                              u.active
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-400 dark:text-slate-500'
                            }
                          >
                            {u.active ? t.usersStatusActive : t.usersStatusDisabled}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {!envLocked && (
                              <button
                                type="button"
                                onClick={() => {
                                  setResetTarget(u);
                                  setNewPassword('');
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                              >
                                <KeyRound className="h-3 w-3" />
                                <span>{t.usersResetPwBtn}</span>
                              </button>
                            )}
                            {!isSelf && !envLocked && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void handleUpdateUser(u, { active: !u.active })}
                                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                                >
                                  {u.active ? t.usersDisableBtn : t.usersEnableBtn}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(u)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:bg-slate-800 dark:text-rose-400 dark:hover:bg-rose-950/50 cursor-pointer"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  <span>{t.usersDeleteBtn}</span>
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {resetTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-pw-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  @{resetTarget.username}
                </p>
                <h3
                  id="reset-pw-title"
                  className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5"
                >
                  {t.usersResetPwTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                aria-label={t.closeBtn}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="reset-new-pw"
                  className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  {t.usersNewPwLabel}
                </label>
                <input
                  id="reset-new-pw"
                  type="password"
                  autoFocus
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={t.usersPasswordMinHint}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  {t.cancelBtn}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 cursor-pointer"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>{t.usersSavePwBtn}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <ConfirmModal
          title={t.usersRemoveConfirmTitle}
          body={t.usersRemoveConfirmBody(deleteTarget.displayName, deleteTarget.username)}
          confirmLabel={t.usersConfirmYesRemove}
          cancelLabel={t.cancelBtn}
          onConfirm={() => void handleDeleteConfirm()}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
};
