import { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  RotateCcw,
  Search,
  ShieldOff,
  Users,
} from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input, Textarea } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/Toast';
import {
  MIN_ADMIN_PASSWORD_LENGTH,
  VALID_ADMIN_USER_STATUS_FILTERS,
} from '../../lib/admin';
import {
  formatAdminDate,
  formatAdminDateTime,
  formatStatusLabel,
  getStatusTextTone,
  type AdminUserDetailData,
  type AdminUserItem,
  type AdminUserStatusFilter,
  type AdminUsersResponse,
} from './types';

export function AdminUsersSection() {
  const { apiFetch, accountBundle } = useAuth();
  const { pushToast } = useToast();

  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<AdminUserStatusFilter>('all');
  const [registeredFrom, setRegisteredFrom] = useState('');
  const [registeredTo, setRegisteredTo] = useState('');
  const [page, setPage] = useState(1);
  const [showFullEmails, setShowFullEmails] = useState(false);

  const [data, setData] = useState<AdminUsersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // User Detail Modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailData, setDetailData] = useState<AdminUserDetailData | null>(null);
  const [revealedEmail, setRevealedEmail] = useState<string | null>(null);
  const [revealingEmail, setRevealingEmail] = useState(false);

  // Disable / Restore Confirmation Modal
  const [actionModal, setActionModal] = useState<{
    mode: 'disable' | 'restore';
    user: AdminUserItem;
  } | null>(null);
  const [actionReason, setActionReason] = useState('');
  const [actionSubmitting, setActionSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Admin Password Reset / Direct Change Modal
  const [passwordModalUser, setPasswordModalUser] = useState<AdminUserItem | null>(null);
  const [passwordModalMode, setPasswordModalMode] = useState<'reset_email' | 'direct'>(
    'reset_email'
  );
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPasswordText, setShowPasswordText] = useState(false);
  const [passwordReason, setPasswordReason] = useState('');
  const [revokeSessions, setRevokeSessions] = useState(true);
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const currentAdminId = accountBundle?.account.id ?? '';

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('pageSize', '20');
      if (appliedSearch.trim()) params.set('search', appliedSearch.trim());
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (registeredFrom) params.set('registeredFrom', registeredFrom);
      if (registeredTo) params.set('registeredTo', registeredTo);
      if (showFullEmails) params.set('includeEmail', 'true');

      const res = await apiFetch<AdminUsersResponse>(`/api/admin/users?${params.toString()}`);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load user directory.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, appliedSearch, page, registeredFrom, registeredTo, showFullEmails, statusFilter]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const openUserDetail = async (userId: string) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    setDetailData(null);
    setRevealedEmail(null);
    try {
      const detail = await apiFetch<AdminUserDetailData>(`/api/admin/users/${userId}`);
      setDetailData(detail);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Unable to load account details.');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleRevealDetailEmail = async (userId: string) => {
    if (revealedEmail) {
      setRevealedEmail(null);
      return;
    }
    setRevealingEmail(true);
    try {
      const res = await apiFetch<{ userId: string; email: string; emailMasked: string }>(
        `/api/admin/users/${userId}/reveal-email`,
        { method: 'POST' }
      );
      setRevealedEmail(res.email);
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not reveal email',
        description: err instanceof Error ? err.message : 'Unable to fetch user email right now.',
      });
    } finally {
      setRevealingEmail(false);
    }
  };

  const handleCopyEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      pushToast({ tone: 'success', title: 'Email copied' });
    } catch {
      pushToast({ tone: 'info', title: 'Copy manually', description: email });
    }
  };

  const openPasswordModal = (
    user: AdminUserItem,
    initialMode: 'reset_email' | 'direct' = 'reset_email'
  ) => {
    setPasswordModalUser(user);
    setPasswordModalMode(initialMode);
    setNewPassword('');
    setConfirmNewPassword('');
    setShowPasswordText(false);
    setPasswordReason('');
    setRevokeSessions(true);
    setPasswordError(null);
  };

  const closePasswordModal = () => {
    if (passwordSubmitting) return;
    setPasswordModalUser(null);
    setPasswordModalMode('reset_email');
    setNewPassword('');
    setConfirmNewPassword('');
    setPasswordReason('');
    setPasswordError(null);
  };

  const submitPasswordResetEmail = async () => {
    if (!passwordModalUser) return;
    const trimmedReason = passwordReason.trim();
    if (trimmedReason.length < 3) {
      setPasswordError('Provide a clear administrative reason (at least 3 characters).');
      return;
    }

    setPasswordSubmitting(true);
    setPasswordError(null);
    try {
      const res = await apiFetch<{
        userId: string;
        resetEmailSent: boolean;
        emailMasked: string;
      }>(`/api/admin/users/${passwordModalUser.userId}/password-reset-email`, {
        method: 'POST',
        body: JSON.stringify({ reason: trimmedReason }),
      });
      pushToast({
        tone: 'success',
        title: 'Password reset email sent',
        description: `Sent a password reset link to ${res.emailMasked} and recorded it in the audit trail.`,
      });
      setPasswordModalUser(null);
      setPasswordReason('');
      if (detailOpen && detailData?.user.userId === passwordModalUser.userId) {
        void openUserDetail(passwordModalUser.userId);
      }
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : 'Unable to send password reset email right now.'
      );
    } finally {
      setPasswordSubmitting(false);
    }
  };

  const submitPasswordChange = async () => {
    if (!passwordModalUser) return;
    if (newPassword.length < MIN_ADMIN_PASSWORD_LENGTH) {
      setPasswordError(
        `New password must be at least ${MIN_ADMIN_PASSWORD_LENGTH} characters long.`
      );
      return;
    }
    if (!newPassword.trim()) {
      setPasswordError('New password cannot be blank whitespace.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }
    const trimmedReason = passwordReason.trim();
    if (trimmedReason.length < 3) {
      setPasswordError('Provide a clear administrative reason (at least 3 characters).');
      return;
    }

    setPasswordSubmitting(true);
    setPasswordError(null);
    try {
      await apiFetch(`/api/admin/users/${passwordModalUser.userId}/password`, {
        method: 'POST',
        body: JSON.stringify({
          newPassword,
          reason: trimmedReason,
          revokeSessions,
        }),
      });
      pushToast({
        tone: 'success',
        title: 'Password updated',
        description: `Password updated for ${passwordModalUser.username ? `@${passwordModalUser.username}` : passwordModalUser.emailMasked} and logged in the audit trail.`,
      });
      setPasswordModalUser(null);
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordReason('');
      if (detailOpen && detailData?.user.userId === passwordModalUser.userId) {
        void openUserDetail(passwordModalUser.userId);
      }
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Unable to update user password.');
    } finally {
      setPasswordSubmitting(false);
    }
  };

  const openActionModal = (mode: 'disable' | 'restore', user: AdminUserItem) => {
    setActionModal({ mode, user });
    setActionReason('');
    setActionError(null);
  };

  const submitAccountAction = async () => {
    if (!actionModal) return;
    const trimmedReason = actionReason.trim();
    if (trimmedReason.length < 3) {
      setActionError('Provide a clear administrative reason (at least 3 characters).');
      return;
    }

    setActionSubmitting(true);
    setActionError(null);
    try {
      const endpoint =
        actionModal.mode === 'disable'
          ? `/api/admin/users/${actionModal.user.userId}/disable`
          : `/api/admin/users/${actionModal.user.userId}/restore`;

      await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify({ reason: trimmedReason }),
      });

      pushToast({
        tone: 'success',
        title: actionModal.mode === 'disable' ? 'Account disabled' : 'Account restored',
        description: `${actionModal.user.username ? `@${actionModal.user.username}` : actionModal.user.emailMasked} standing updated and logged.`,
      });
      setActionModal(null);
      await loadUsers();
      if (detailOpen && detailData?.user.userId === actionModal.user.userId) {
        void openUserDetail(actionModal.user.userId);
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Administrative action failed.');
    } finally {
      setActionSubmitting(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setAppliedSearch('');
    setStatusFilter('all');
    setRegisteredFrom('');
    setRegisteredTo('');
    setPage(1);
  };

  const canRestoreUser = (user: AdminUserItem) =>
    user.userId !== currentAdminId &&
    user.accountStatus !== 'active' &&
    user.accountStatus !== 'deleted' &&
    user.ageVerificationStatus !== 'underage_blocked';

  const canDisableUser = (user: AdminUserItem) =>
    user.userId !== currentAdminId &&
    user.accountStatus !== 'disabled' &&
    user.accountStatus !== 'deleted';

  const canChangePassword = (user: AdminUserItem) =>
    user.accountStatus !== 'deleted' &&
    (user.role !== 'admin' || user.userId === currentAdminId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
            User Management
          </h1>
          <p className="text-sm text-muted mt-1">
            Inspect account standing, view member emails when needed, update user passwords, and
            enforce restrictions. Private galleries and direct messages are never exposed here.
          </p>
        </div>
        <Button
          type="button"
          variant={showFullEmails ? 'primary' : 'secondary'}
          size="sm"
          icon={showFullEmails ? <EyeOff className="w-3.5 h-3.5" /> : <Mail className="w-3.5 h-3.5" />}
          onClick={() => setShowFullEmails((prev) => !prev)}
          aria-pressed={showFullEmails}
        >
          {showFullEmails ? 'Hide Full Emails' : 'Show Full Emails'}
        </Button>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-hairline bg-surface p-4 sm:p-5 space-y-4">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5">
            <label htmlFor="admin-user-search" className="block text-xs font-medium text-muted mb-1">
              Search user
            </label>
            <div className="flex gap-2">
              <input
                id="admin-user-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Username, display name, email, or user ID"
                className="w-full min-h-10 px-3.5 py-2 text-sm rounded-lg bg-canvas text-ink placeholder:text-muted border border-hairline-strong focus:border-cobalt"
              />
              <Button type="submit" variant="primary" size="md" icon={<Search className="w-4 h-4" />}>
                Search
              </Button>
            </div>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="admin-user-status" className="block text-xs font-medium text-muted mb-1">
              Account status
            </label>
            <select
              id="admin-user-status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as AdminUserStatusFilter);
                setPage(1);
              }}
              className="w-full min-h-10 px-3 py-2 text-sm rounded-lg bg-canvas text-ink border border-hairline-strong focus:border-cobalt"
            >
              {VALID_ADMIN_USER_STATUS_FILTERS.map((st) => (
                <option key={st} value={st}>
                  {st === 'all' ? 'All statuses' : formatStatusLabel(st)}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="admin-reg-from" className="block text-xs font-medium text-muted mb-1">
              Registered from
            </label>
            <input
              id="admin-reg-from"
              type="date"
              value={registeredFrom}
              onChange={(e) => {
                setRegisteredFrom(e.target.value);
                setPage(1);
              }}
              className="w-full min-h-10 px-3 py-2 text-sm rounded-lg bg-canvas text-ink border border-hairline-strong focus:border-cobalt"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="admin-reg-to" className="block text-xs font-medium text-muted mb-1">
              Registered to
            </label>
            <input
              id="admin-reg-to"
              type="date"
              value={registeredTo}
              onChange={(e) => {
                setRegisteredTo(e.target.value);
                setPage(1);
              }}
              className="w-full min-h-10 px-3 py-2 text-sm rounded-lg bg-canvas text-ink border border-hairline-strong focus:border-cobalt"
            />
          </div>

          <div className="md:col-span-1 flex items-end">
            <Button
              type="button"
              variant="ghost"
              size="md"
              className="w-full"
              onClick={handleResetFilters}
            >
              Reset
            </Button>
          </div>
        </form>
      </div>

      {error ? (
        <Alert tone="danger" title="Could not load users">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span>{error}</span>
            <Button variant="secondary" size="sm" onClick={() => void loadUsers()}>
              Retry
            </Button>
          </div>
        </Alert>
      ) : null}

      {/* Table / Responsive Card List */}
      <div className="rounded-2xl border border-hairline bg-surface overflow-hidden">
        {loading && !data ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : data && data.items.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<Users className="w-5 h-5" />}
              title="No matching accounts"
              description="Adjust your search term, status filter, or registration dates to see results."
              action={
                <Button variant="secondary" onClick={handleResetFilters}>
                  Clear Filters
                </Button>
              }
            />
          </div>
        ) : data ? (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-hairline bg-subtle/50 text-xs font-medium text-muted">
                    <th className="py-3 px-4">Account</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Standing</th>
                    <th className="py-3 px-4">Moderation</th>
                    <th className="py-3 px-4">Created</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline text-sm">
                  {data.items.map((user) => (
                    <tr key={user.userId} className="hover:bg-subtle/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-medium text-ink">
                          {user.displayName || (user.username ? `@${user.username}` : 'Incomplete profile')}
                        </div>
                        <div className="text-xs text-muted font-mono">
                          {user.username ? `@${user.username}` : 'no-username'} ·{' '}
                          <span className={showFullEmails && user.email ? 'text-ink' : undefined}>
                            {showFullEmails && user.email ? user.email : user.emailMasked}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-ink-secondary">
                        {formatStatusLabel(user.role)}
                      </td>
                      <td className="py-3 px-4">
                        <div className={`text-xs font-semibold ${getStatusTextTone(user.accountStatus)}`}>
                          {formatStatusLabel(user.accountStatus)}
                        </div>
                        <div className="text-[11px] text-muted">
                          {user.ageVerificationStatus === 'underage_blocked'
                            ? 'Ineligible (18+)'
                            : user.onboardingCompleted
                              ? '18+ verified'
                              : 'Onboarding pending'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs font-mono tabular-nums text-muted">
                        <div>
                          {user.warningCount} warning{user.warningCount === 1 ? '' : 's'}
                        </div>
                        <div>
                          {user.openReportCount} open / {user.totalReportCount} total reports
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs font-mono tabular-nums text-muted whitespace-nowrap">
                        <div>{formatAdminDate(user.createdAt)}</div>
                        <div className="text-[11px]">Active: {formatAdminDate(user.lastActiveAt)}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={<Eye className="w-3.5 h-3.5" />}
                            onClick={() => void openUserDetail(user.userId)}
                          >
                            View
                          </Button>
                          {canChangePassword(user) ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              icon={<KeyRound className="w-3.5 h-3.5" />}
                              onClick={() => openPasswordModal(user)}
                            >
                              Password
                            </Button>
                          ) : null}
                          {canDisableUser(user) ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              icon={<ShieldOff className="w-3.5 h-3.5 text-danger" />}
                              onClick={() => openActionModal('disable', user)}
                            >
                              Disable
                            </Button>
                          ) : null}
                          {canRestoreUser(user) ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              icon={<RotateCcw className="w-3.5 h-3.5 text-consent" />}
                              onClick={() => openActionModal('restore', user)}
                            >
                              Restore
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-hairline">
              {data.items.map((user) => (
                <div key={user.userId} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium text-ink truncate">
                        {user.displayName || (user.username ? `@${user.username}` : 'Incomplete profile')}
                      </div>
                      <div className="text-xs text-muted font-mono truncate">
                        {user.username ? `@${user.username}` : 'no-username'} ·{' '}
                        <span className={showFullEmails && user.email ? 'text-ink' : undefined}>
                          {showFullEmails && user.email ? user.email : user.emailMasked}
                        </span>
                      </div>
                    </div>
                    <span className={`text-xs font-semibold shrink-0 ${getStatusTextTone(user.accountStatus)}`}>
                      {formatStatusLabel(user.accountStatus)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted font-mono tabular-nums">
                    <span>{formatStatusLabel(user.role)}</span>
                    <span>·</span>
                    <span>{user.warningCount} warnings</span>
                    <span>·</span>
                    <span>{user.openReportCount} open reports</span>
                    <span>·</span>
                    <span>Joined {formatAdminDate(user.createdAt)}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Eye className="w-3.5 h-3.5" />}
                      onClick={() => void openUserDetail(user.userId)}
                    >
                      Details
                    </Button>
                    {canChangePassword(user) ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={<KeyRound className="w-3.5 h-3.5" />}
                        onClick={() => openPasswordModal(user)}
                      >
                        Password
                      </Button>
                    ) : null}
                    {canDisableUser(user) ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={<ShieldOff className="w-3.5 h-3.5 text-danger" />}
                        onClick={() => openActionModal('disable', user)}
                      >
                        Disable
                      </Button>
                    ) : null}
                    {canRestoreUser(user) ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={<RotateCcw className="w-3.5 h-3.5 text-consent" />}
                        onClick={() => openActionModal('restore', user)}
                      >
                        Restore
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination Footer */}
            <div className="px-4 py-3 border-t border-hairline bg-subtle/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-muted">
              <span className="font-mono tabular-nums">
                Page {data.pagination.page} of {data.pagination.totalPages} ·{' '}
                {data.pagination.totalCount.toLocaleString()} total account
                {data.pagination.totalCount === 1 ? '' : 's'}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1 || loading}
                  icon={<ChevronLeft className="w-3.5 h-3.5" />}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= data.pagination.totalPages || loading}
                  icon={<ChevronRight className="w-3.5 h-3.5" />}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        ) : null}
      </div>

      {/* User Detail Modal */}
      <Modal
        open={detailOpen}
        onClose={() => {
          setDetailOpen(false);
          setRevealedEmail(null);
        }}
        title="Account Details"
        description="Basic profile standing and administrative audit summary. Private galleries and direct messages are not accessible here."
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2">
            {detailData && canChangePassword(detailData.user) ? (
              <Button
                variant="secondary"
                icon={<Mail className="w-3.5 h-3.5" />}
                onClick={() => {
                  const target = detailData.user;
                  setDetailOpen(false);
                  setRevealedEmail(null);
                  openPasswordModal(target, 'reset_email');
                }}
              >
                Send Reset Email
              </Button>
            ) : null}
            {detailData && canChangePassword(detailData.user) ? (
              <Button
                variant="ghost"
                icon={<KeyRound className="w-3.5 h-3.5" />}
                onClick={() => {
                  const target = detailData.user;
                  setDetailOpen(false);
                  setRevealedEmail(null);
                  openPasswordModal(target, 'direct');
                }}
              >
                Set Password
              </Button>
            ) : null}
            <Button
              variant="secondary"
              onClick={() => {
                setDetailOpen(false);
                setRevealedEmail(null);
              }}
            >
              Close
            </Button>
          </div>
        }
      >
        {detailLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : detailError ? (
          <Alert tone="danger" title="Unable to load details">
            {detailError}
          </Alert>
        ) : detailData ? (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-muted">Display Name</div>
                <div className="font-medium text-ink mt-0.5">
                  {detailData.user.displayName || 'Not set'}
                </div>
              </div>
              <div>
                <div className="text-muted">Username</div>
                <div className="font-mono text-ink mt-0.5">
                  {detailData.user.username ? `@${detailData.user.username}` : 'Not set'}
                </div>
              </div>
              <div className="col-span-2">
                <div className="text-muted">Account Email</div>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="font-mono text-ink break-all">
                    {revealedEmail ?? detailData.user.emailMasked}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    loading={revealingEmail}
                    icon={
                      revealedEmail ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )
                    }
                    onClick={() => void handleRevealDetailEmail(detailData.user.userId)}
                  >
                    {revealedEmail ? 'Hide Email' : 'Show Email'}
                  </Button>
                  {revealedEmail ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      icon={<Copy className="w-3.5 h-3.5" />}
                      onClick={() => void handleCopyEmail(revealedEmail)}
                    >
                      Copy
                    </Button>
                  ) : null}
                </div>
              </div>
              <div>
                <div className="text-muted">Role & Standing</div>
                <div className="mt-0.5 font-medium">
                  <span className="text-ink">{formatStatusLabel(detailData.user.role)}</span>
                  <span className="text-muted mx-1.5">·</span>
                  <span className={getStatusTextTone(detailData.user.accountStatus)}>
                    {formatStatusLabel(detailData.user.accountStatus)}
                  </span>
                </div>
              </div>
              <div>
                <div className="text-muted">Created</div>
                <div className="font-mono tabular-nums text-ink mt-0.5">
                  {formatAdminDateTime(detailData.user.createdAt)}
                </div>
              </div>
              <div>
                <div className="text-muted">Last Active</div>
                <div className="font-mono tabular-nums text-ink mt-0.5">
                  {formatAdminDateTime(detailData.user.lastActiveAt)}
                </div>
              </div>
              <div>
                <div className="text-muted">Age Eligibility</div>
                <div className="text-ink mt-0.5">
                  {formatStatusLabel(detailData.user.ageVerificationStatus)}
                </div>
              </div>
              <div>
                <div className="text-muted">Reports & Warnings</div>
                <div className="font-mono tabular-nums text-ink mt-0.5">
                  {detailData.user.warningCount} warnings · {detailData.user.openReportCount} open /{' '}
                  {detailData.user.totalReportCount} reports
                </div>
              </div>
            </div>

            {detailData.user.restrictionReason ? (
              <Alert tone="warning" title="Recorded Standing Note">
                {detailData.user.restrictionReason}
              </Alert>
            ) : null}

            <div className="space-y-2 border-t border-hairline pt-4">
              <h3 className="text-xs font-semibold text-ink">Recent Moderation Actions</h3>
              {detailData.moderationHistory.length === 0 ? (
                <p className="text-xs text-muted">No moderation actions recorded for this account.</p>
              ) : (
                <ul className="space-y-2">
                  {detailData.moderationHistory.slice(0, 6).map((item) => (
                    <li
                      key={item.id}
                      className="text-xs border-b border-hairline pb-2 last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-ink">
                          {formatStatusLabel(item.actionType)}
                        </span>
                        <span className="font-mono text-[11px] text-muted">
                          {formatAdminDateTime(item.createdAt)}
                        </span>
                      </div>
                      <div className="text-muted mt-0.5">
                        {item.reason}
                        {item.moderatorUsername ? ` — @${item.moderatorUsername}` : ''}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Disable / Restore Confirmation Modal */}
      <Modal
        open={Boolean(actionModal)}
        onClose={() => !actionSubmitting && setActionModal(null)}
        title={
          actionModal?.mode === 'disable' ? 'Disable Account' : 'Restore Eligible Account'
        }
        description={
          actionModal?.mode === 'disable'
            ? 'Disabling immediately blocks authentication, terminates active sessions, disconnects live WebSockets, and creates an immutable audit record.'
            : 'Restoring returns an eligible disabled, suspended, or restricted account to active standing and creates an immutable audit record.'
        }
        footer={
          <>
            <Button
              variant="secondary"
              disabled={actionSubmitting}
              onClick={() => setActionModal(null)}
            >
              Cancel
            </Button>
            <Button
              variant={actionModal?.mode === 'disable' ? 'destructive' : 'primary'}
              loading={actionSubmitting}
              onClick={() => void submitAccountAction()}
            >
              {actionModal?.mode === 'disable' ? 'Confirm Disable' : 'Confirm Restore'}
            </Button>
          </>
        }
      >
        {actionModal ? (
          <div className="space-y-4">
            <div className="text-xs text-muted font-mono">
              Target:{' '}
              <span className="text-ink font-semibold">
                {actionModal.user.username
                  ? `@${actionModal.user.username}`
                  : actionModal.user.emailMasked}
              </span>{' '}
              · Current status: {formatStatusLabel(actionModal.user.accountStatus)}
            </div>

            {actionError ? (
              <Alert tone="danger" title="Action rejected">
                {actionError}
              </Alert>
            ) : null}

            <Textarea
              label="Administrative reason (required)"
              placeholder="Document why this standing change is being taken..."
              value={actionReason}
              onChange={(e) => setActionReason(e.target.value)}
              maxLength={1000}
              required
            />
          </div>
        ) : null}
      </Modal>

      {/* Admin Password Reset / Change Password Modal */}
      <Modal
        open={Boolean(passwordModalUser)}
        onClose={closePasswordModal}
        title={
          passwordModalMode === 'reset_email'
            ? 'Send Password Reset Email'
            : 'Set User Password Directly'
        }
        description={
          passwordModalMode === 'reset_email'
            ? 'Sends a Firebase password reset link straight to the user’s email address and records an immutable audit event. Works on all servers without extra credentials.'
            : 'Sets a new login password directly in Firebase Authentication and records an immutable audit event. Requires Firebase Admin credentials on external hosts.'
        }
        footer={
          <>
            <Button variant="secondary" disabled={passwordSubmitting} onClick={closePasswordModal}>
              Cancel
            </Button>
            {passwordModalMode === 'reset_email' ? (
              <Button
                variant="primary"
                loading={passwordSubmitting}
                icon={<Mail className="w-3.5 h-3.5" />}
                onClick={() => void submitPasswordResetEmail()}
              >
                Send Reset Email
              </Button>
            ) : (
              <Button
                variant="primary"
                loading={passwordSubmitting}
                icon={<KeyRound className="w-3.5 h-3.5" />}
                onClick={() => void submitPasswordChange()}
              >
                Update Password
              </Button>
            )}
          </>
        }
      >
        {passwordModalUser ? (
          <div className="space-y-4">
            {/* Mode Switcher */}
            <div
              role="tablist"
              aria-label="Password recovery method"
              className="grid grid-cols-2 gap-1.5 rounded-lg bg-subtle p-1 border border-hairline"
            >
              <button
                type="button"
                role="tab"
                aria-selected={passwordModalMode === 'reset_email'}
                disabled={passwordSubmitting}
                onClick={() => {
                  setPasswordModalMode('reset_email');
                  setPasswordError(null);
                }}
                className={[
                  'px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5',
                  passwordModalMode === 'reset_email'
                    ? 'bg-surface text-ink shadow-xs border border-hairline'
                    : 'text-muted hover:text-ink',
                ].join(' ')}
              >
                <Mail className="w-3.5 h-3.5" />
                Send Reset Email
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={passwordModalMode === 'direct'}
                disabled={passwordSubmitting}
                onClick={() => {
                  setPasswordModalMode('direct');
                  setPasswordError(null);
                }}
                className={[
                  'px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5',
                  passwordModalMode === 'direct'
                    ? 'bg-surface text-ink shadow-xs border border-hairline'
                    : 'text-muted hover:text-ink',
                ].join(' ')}
              >
                <KeyRound className="w-3.5 h-3.5" />
                Set Password Directly
              </button>
            </div>

            <div className="text-xs text-muted font-mono">
              Target:{' '}
              <span className="text-ink font-semibold">
                {passwordModalUser.username
                  ? `@${passwordModalUser.username}`
                  : passwordModalUser.emailMasked}
              </span>{' '}
              · {showFullEmails && passwordModalUser.email
                ? passwordModalUser.email
                : passwordModalUser.emailMasked}
            </div>

            {passwordError ? (
              <Alert
                tone="danger"
                title={
                  passwordModalMode === 'reset_email'
                    ? 'Reset email failed'
                    : 'Password update failed'
                }
              >
                <div className="space-y-2">
                  <p>{passwordError}</p>
                  {passwordModalMode === 'direct' &&
                  /FIREBASE_SERVICE_ACCOUNT_JSON|credentials/i.test(passwordError) ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      icon={<Mail className="w-3.5 h-3.5" />}
                      onClick={() => {
                        setPasswordModalMode('reset_email');
                        setPasswordError(null);
                      }}
                    >
                      Switch to Send Reset Email Instead
                    </Button>
                  ) : null}
                </div>
              </Alert>
            ) : null}

            {passwordModalMode === 'reset_email' ? (
              <div className="space-y-3">
                <p className="text-xs text-ink-secondary leading-relaxed">
                  The user will receive a secure Firebase password reset link at their registered
                  email address so they can pick a new password immediately.
                </p>
                <Textarea
                  label="Administrative reason (required)"
                  placeholder="e.g. User requested password reset assistance via support..."
                  value={passwordReason}
                  onChange={(e) => setPasswordReason(e.target.value)}
                  maxLength={1000}
                  required
                />
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowPasswordText((prev) => !prev)}
                    className="absolute right-0 top-0 inline-flex items-center gap-1 text-xs text-muted hover:text-ink cursor-pointer"
                  >
                    {showPasswordText ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        Hide
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        Show
                      </>
                    )}
                  </button>
                  <Input
                    id="admin-new-password"
                    label="New password"
                    type={showPasswordText ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder={`Minimum ${MIN_ADMIN_PASSWORD_LENGTH} characters`}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    disabled={passwordSubmitting}
                  />
                </div>

                <Input
                  id="admin-confirm-new-password"
                  label="Confirm new password"
                  type={showPasswordText ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter the new password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  disabled={passwordSubmitting}
                />

                <label className="flex items-start gap-2.5 text-xs text-ink-secondary cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={revokeSessions}
                    onChange={(e) => setRevokeSessions(e.target.checked)}
                    disabled={passwordSubmitting}
                    className="mt-0.5 h-4 w-4 rounded border-hairline-strong accent-shutter"
                  />
                  <span>
                    Sign this user out of existing sessions after changing their password
                  </span>
                </label>

                <Textarea
                  label="Administrative reason (required)"
                  placeholder="e.g. Account recovery verified with user via support request..."
                  value={passwordReason}
                  onChange={(e) => setPasswordReason(e.target.value)}
                  maxLength={1000}
                  required
                />
              </div>
            )}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
