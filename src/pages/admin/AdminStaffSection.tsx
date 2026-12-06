import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Search, Shield, UserCog } from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Textarea } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/Toast';
import type { UserRole } from '../../lib/safety';
import {
  formatAdminDateTime,
  formatStatusLabel,
  getStatusTextTone,
  type AdminStaffMember,
  type AdminStaffResponse,
  type AdminUserItem,
  type AdminUsersResponse,
} from './types';

export function AdminStaffSection() {
  const { apiFetch, accountBundle } = useAuth();
  const { pushToast } = useToast();

  const [data, setData] = useState<AdminStaffResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Member lookup for granting Moderator / Admin roles
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupResults, setLookupResults] = useState<AdminUserItem[]>([]);
  const [lookupLoading, setLookupLoading] = useState(false);

  // Role change modal
  const [roleModal, setRoleModal] = useState<{
    userId: string;
    label: string;
    currentRole: UserRole;
  } | null>(null);
  const [nextRole, setNextRole] = useState<UserRole>('moderator');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const currentAdminId = accountBundle?.account.id ?? '';

  const loadStaff = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<AdminStaffResponse>('/api/admin/staff');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load staff directory.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    void loadStaff();
  }, [loadStaff]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = lookupQuery.trim();
    if (!q) {
      setLookupResults([]);
      return;
    }
    setLookupLoading(true);
    try {
      const res = await apiFetch<AdminUsersResponse>(
        `/api/admin/users?search=${encodeURIComponent(q)}&page=1&pageSize=8`
      );
      setLookupResults(res.items.filter((u) => u.accountStatus !== 'deleted'));
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Search failed',
        description: err instanceof Error ? err.message : 'Could not search accounts.',
      });
    } finally {
      setLookupLoading(false);
    }
  };

  const openRoleModal = (user: { userId: string; label: string; currentRole: UserRole }) => {
    setRoleModal(user);
    setNextRole(user.currentRole === 'member' ? 'moderator' : user.currentRole === 'moderator' ? 'admin' : 'moderator');
    setReason('');
    setModalError(null);
  };

  const submitRoleChange = async () => {
    if (!roleModal) return;
    const trimmedReason = reason.trim();
    if (trimmedReason.length < 3) {
      setModalError('Provide a clear administrative reason (at least 3 characters).');
      return;
    }
    if (nextRole === roleModal.currentRole) {
      setModalError(`Select a role different from ${formatStatusLabel(roleModal.currentRole)}.`);
      return;
    }

    setSubmitting(true);
    setModalError(null);
    try {
      await apiFetch(`/api/admin/staff/${roleModal.userId}/role`, {
        method: 'POST',
        body: JSON.stringify({ role: nextRole, reason: trimmedReason }),
      });

      pushToast({
        tone: 'success',
        title: 'Role updated',
        description: `${roleModal.label} is now ${formatStatusLabel(nextRole)}. Change logged to audit trail.`,
      });
      setRoleModal(null);
      setLookupResults([]);
      setLookupQuery('');
      await loadStaff();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Role update rejected.');
    } finally {
      setSubmitting(false);
    }
  };

  const isLastActiveAdmin = (member: AdminStaffMember) =>
    member.role === 'admin' &&
    member.accountStatus === 'active' &&
    (data?.summary.activeAdmins ?? 0) <= 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
            Staff &amp; Roles
          </h1>
          <p className="text-sm text-muted mt-1">
            Manage platform Administrators and Moderators. Every privilege change requires
            confirmation, a recorded reason, and server-side RBAC enforcement.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          loading={loading}
          icon={<RefreshCw className="w-3.5 h-3.5" />}
          onClick={() => void loadStaff()}
        >
          Refresh
        </Button>
      </div>

      {error ? (
        <Alert tone="danger" title="Could not load staff">
          {error}
        </Alert>
      ) : null}

      {/* Summary Strip */}
      {data ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-hairline bg-surface p-5">
            <div className="text-xs font-medium text-muted">Active Administrators</div>
            <div className="text-2xl font-semibold font-mono tabular-nums text-ink mt-1">
              {data.summary.activeAdmins}
            </div>
            <div className="text-xs text-muted mt-1">
              {data.summary.totalAdmins} total admin account{data.summary.totalAdmins === 1 ? '' : 's'}
            </div>
          </div>
          <div className="rounded-2xl border border-hairline bg-surface p-5">
            <div className="text-xs font-medium text-muted">Moderators</div>
            <div className="text-2xl font-semibold font-mono tabular-nums text-ink mt-1">
              {data.summary.totalModerators}
            </div>
            <div className="text-xs text-muted mt-1">Scoped strictly to /moderation</div>
          </div>
          <div className="rounded-2xl border border-hairline bg-surface p-5">
            <div className="text-xs font-medium text-muted">Bootstrap Admin Entries</div>
            <div className="text-2xl font-semibold font-mono tabular-nums text-ink mt-1">
              {data.summary.bootstrapConfiguredCount}
            </div>
            <div className="text-xs text-muted mt-1">
              Server-side verified-email ADMIN_BOOTSTRAP_EMAILS
            </div>
          </div>
        </div>
      ) : null}

      {/* Assign Staff Role Lookup */}
      <div className="rounded-2xl border border-hairline bg-surface p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-ink">Assign Staff Role to an Account</h2>
          <p className="text-xs text-muted mt-0.5">
            Search an existing verified 18+ account to promote to Moderator or Administrator.
            Self-promotion and removing the last active administrator are blocked on the server.
          </p>
        </div>

        <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-2">
          <input
            type="search"
            value={lookupQuery}
            onChange={(e) => setLookupQuery(e.target.value)}
            placeholder="Search by @username, display name, or email..."
            aria-label="Search account to assign staff role"
            className="flex-1 min-h-10 px-3.5 py-2 text-sm rounded-lg bg-canvas text-ink placeholder:text-muted border border-hairline-strong focus:border-cobalt"
          />
          <Button type="submit" variant="primary" loading={lookupLoading} icon={<Search className="w-4 h-4" />}>
            Find Account
          </Button>
        </form>

        {lookupResults.length > 0 ? (
          <div className="divide-y divide-hairline border border-hairline rounded-xl overflow-hidden">
            {lookupResults.map((user) => {
              const isSelf = user.userId === currentAdminId;
              const label = user.username ? `@${user.username}` : user.emailMasked;
              return (
                <div
                  key={user.userId}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-surface"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-ink truncate">
                      {user.displayName || label}
                    </div>
                    <div className="text-xs font-mono text-muted">
                      {label} · {formatStatusLabel(user.role)} ·{' '}
                      <span className={getStatusTextTone(user.accountStatus)}>
                        {formatStatusLabel(user.accountStatus)}
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={isSelf || user.ageVerificationStatus === 'underage_blocked'}
                    icon={<UserCog className="w-3.5 h-3.5" />}
                    onClick={() =>
                      openRoleModal({
                        userId: user.userId,
                        label,
                        currentRole: user.role,
                      })
                    }
                  >
                    {isSelf ? 'Current Account' : 'Change Role'}
                  </Button>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>

      {/* Staff Directory */}
      <div className="rounded-2xl border border-hairline bg-surface overflow-hidden">
        <div className="px-5 py-4 border-b border-hairline flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink">Current Administrators &amp; Moderators</h2>
          <span className="text-xs font-mono tabular-nums text-muted">
            {data ? `${data.staff.length} staff` : ''}
          </span>
        </div>

        {loading && !data ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : data && data.staff.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<Shield className="w-5 h-5" />}
              title="No staff accounts found"
              description="Administrators and moderators assigned in Cloud SQL will appear here."
            />
          </div>
        ) : data ? (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-hairline bg-subtle/50 text-xs font-medium text-muted">
                    <th className="py-3 px-4">Staff Member</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Standing</th>
                    <th className="py-3 px-4">Last Recorded Action</th>
                    <th className="py-3 px-4 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline text-sm">
                  {data.staff.map((member) => {
                    const isSelf = member.userId === currentAdminId;
                    const protectedLast = isLastActiveAdmin(member);
                    const label = member.username ? `@${member.username}` : member.emailMasked;
                    return (
                      <tr key={member.userId} className="hover:bg-subtle/40 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-medium text-ink">
                            {member.displayName || label}
                            {isSelf ? (
                              <span className="text-xs text-muted font-normal ml-2">(You)</span>
                            ) : null}
                          </div>
                          <div className="text-xs font-mono text-muted">
                            {label} · {member.emailMasked}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`text-xs font-semibold ${
                              member.role === 'admin' ? 'text-shutter' : 'text-cobalt'
                            }`}
                          >
                            {formatStatusLabel(member.role)}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`text-xs font-semibold ${getStatusTextTone(member.accountStatus)}`}>
                            {formatStatusLabel(member.accountStatus)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-muted">
                          {member.lastStaffAction ? (
                            <div>
                              <div className="text-ink-secondary font-medium">
                                {formatStatusLabel(member.lastStaffAction.eventType)}
                              </div>
                              <div className="font-mono text-[11px] tabular-nums">
                                {formatAdminDateTime(member.lastStaffAction.createdAt)}
                              </div>
                            </div>
                          ) : (
                            <span>No recorded staff actions yet</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={isSelf || protectedLast}
                            title={
                              isSelf
                                ? 'Administrators cannot modify their own role'
                                : protectedLast
                                  ? 'Last active administrator cannot be demoted'
                                  : undefined
                            }
                            onClick={() =>
                              openRoleModal({
                                userId: member.userId,
                                label,
                                currentRole: member.role,
                              })
                            }
                          >
                            {isSelf
                              ? 'Self Protected'
                              : protectedLast
                                ? 'Last Admin Protected'
                                : 'Change Role'}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-hairline">
              {data.staff.map((member) => {
                const isSelf = member.userId === currentAdminId;
                const protectedLast = isLastActiveAdmin(member);
                const label = member.username ? `@${member.username}` : member.emailMasked;
                return (
                  <div key={member.userId} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-medium text-ink truncate">
                          {member.displayName || label}
                          {isSelf ? ' (You)' : ''}
                        </div>
                        <div className="text-xs font-mono text-muted truncate">{label}</div>
                      </div>
                      <span
                        className={`text-xs font-semibold shrink-0 ${
                          member.role === 'admin' ? 'text-shutter' : 'text-cobalt'
                        }`}
                      >
                        {formatStatusLabel(member.role)}
                      </span>
                    </div>
                    <div className="text-xs text-muted">
                      Standing:{' '}
                      <span className={getStatusTextTone(member.accountStatus)}>
                        {formatStatusLabel(member.accountStatus)}
                      </span>
                      {member.lastStaffAction
                        ? ` · Last action: ${formatStatusLabel(member.lastStaffAction.eventType)}`
                        : ''}
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={isSelf || protectedLast}
                      onClick={() =>
                        openRoleModal({
                          userId: member.userId,
                          label,
                          currentRole: member.role,
                        })
                      }
                    >
                      {isSelf
                        ? 'Self Protected'
                        : protectedLast
                          ? 'Last Admin Protected'
                          : 'Change Role'}
                    </Button>
                  </div>
                );
              })}
            </div>
          </>
        ) : null}
      </div>

      {/* Role Update Confirmation Modal */}
      <Modal
        open={Boolean(roleModal)}
        onClose={() => !submitting && setRoleModal(null)}
        title="Confirm Role Assignment"
        description="Role changes take effect immediately on the server and are recorded permanently in safety_audit_events."
        footer={
          <>
            <Button variant="secondary" disabled={submitting} onClick={() => setRoleModal(null)}>
              Cancel
            </Button>
            <Button variant="primary" loading={submitting} onClick={() => void submitRoleChange()}>
              Confirm Role Update
            </Button>
          </>
        }
      >
        {roleModal ? (
          <div className="space-y-4">
            <div className="text-xs font-mono text-muted">
              Account: <span className="text-ink font-semibold">{roleModal.label}</span> · Current:{' '}
              {formatStatusLabel(roleModal.currentRole)}
            </div>

            {modalError ? (
              <Alert tone="danger" title="Role change blocked">
                {modalError}
              </Alert>
            ) : null}

            <div className="space-y-1.5">
              <label htmlFor="admin-next-role" className="block text-sm font-medium text-ink">
                New role
              </label>
              <select
                id="admin-next-role"
                value={nextRole}
                onChange={(e) => setNextRole(e.target.value as UserRole)}
                className="w-full min-h-11 px-3.5 py-2 text-sm rounded-lg bg-surface text-ink border border-hairline-strong focus:border-cobalt"
              >
                <option value="member">Member (Standard user)</option>
                <option value="moderator">Moderator (Access to /moderation only)</option>
                <option value="admin">Administrator (Full /admin + /moderation access)</option>
              </select>
            </div>

            <Textarea
              label="Administrative reason (required)"
              placeholder="Document authorization and rationale for this role change..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={1000}
              required
            />
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
