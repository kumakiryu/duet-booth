import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, FileText, RefreshCw, Search } from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { VALID_ADMIN_AUDIT_OUTCOMES, type AdminAuditOutcomeFilter } from '../../lib/admin';
import {
  formatAdminDateTime,
  formatStatusLabel,
  getStatusTextTone,
  type AdminAuditLogsData,
} from './types';

export function AdminAuditLogsSection() {
  const { apiFetch } = useAuth();

  const [eventType, setEventType] = useState('all');
  const [outcome, setOutcome] = useState<AdminAuditOutcomeFilter>('all');
  const [actorInput, setActorInput] = useState('');
  const [appliedActor, setAppliedActor] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);

  const [data, setData] = useState<AdminAuditLogsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('pageSize', '25');
      if (eventType !== 'all') params.set('eventType', eventType);
      if (outcome !== 'all') params.set('outcome', outcome);
      if (appliedActor.trim()) params.set('actor', appliedActor.trim());
      if (fromDate) params.set('fromDate', fromDate);
      if (toDate) params.set('toDate', toDate);

      const res = await apiFetch<AdminAuditLogsData>(`/api/admin/audit-logs?${params.toString()}`);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load audit logs.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, appliedActor, eventType, fromDate, outcome, page, toDate]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const handleActorSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedActor(actorInput);
  };

  const handleReset = () => {
    setEventType('all');
    setOutcome('all');
    setActorInput('');
    setAppliedActor('');
    setFromDate('');
    setToDate('');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
            Audit Logs
          </h1>
          <p className="text-sm text-muted mt-1">
            Read-only record of administrative, role, security, and moderation events stored in{' '}
            <span className="font-mono text-xs">safety_audit_events</span>. Audit logs cannot be
            edited or deleted.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          loading={loading}
          icon={<RefreshCw className="w-3.5 h-3.5" />}
          onClick={() => void loadLogs()}
        >
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-hairline bg-surface p-4 sm:p-5">
        <form onSubmit={handleActorSearch} className="flex flex-wrap items-end gap-3">
          <div className="w-full sm:w-auto sm:flex-[1_1_180px]">
            <label htmlFor="audit-event-type" className="block text-xs font-medium text-muted mb-1">
              Event type
            </label>
            <select
              id="audit-event-type"
              value={eventType}
              onChange={(e) => {
                setEventType(e.target.value);
                setPage(1);
              }}
              className="w-full min-h-10 px-3 py-2 text-sm rounded-lg bg-canvas text-ink border border-hairline-strong focus:border-cobalt"
            >
              <option value="all">All event types</option>
              {(data?.availableEventTypes ?? []).map((type) => (
                <option key={type} value={type}>
                  {formatStatusLabel(type)}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full sm:w-auto sm:flex-[1_1_140px]">
            <label htmlFor="audit-outcome" className="block text-xs font-medium text-muted mb-1">
              Outcome
            </label>
            <select
              id="audit-outcome"
              value={outcome}
              onChange={(e) => {
                setOutcome(e.target.value as AdminAuditOutcomeFilter);
                setPage(1);
              }}
              className="w-full min-h-10 px-3 py-2 text-sm rounded-lg bg-canvas text-ink border border-hairline-strong focus:border-cobalt"
            >
              {VALID_ADMIN_AUDIT_OUTCOMES.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === 'all' ? 'All outcomes' : formatStatusLabel(opt)}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full sm:w-auto sm:flex-[2_1_220px]">
            <label htmlFor="audit-actor" className="block text-xs font-medium text-muted mb-1">
              Actor or target user
            </label>
            <div className="flex gap-1.5">
              <input
                id="audit-actor"
                type="search"
                value={actorInput}
                onChange={(e) => setActorInput(e.target.value)}
                placeholder="@username or UUID"
                className="w-full min-h-10 px-3 py-2 text-sm rounded-lg bg-canvas text-ink placeholder:text-muted border border-hairline-strong focus:border-cobalt"
              />
              <Button type="submit" variant="primary" size="md" aria-label="Search audit actor" icon={<Search className="w-4 h-4" />}>
                Go
              </Button>
            </div>
          </div>

          <div className="w-full sm:w-auto sm:flex-[1_1_155px]">
            <label htmlFor="audit-from" className="block text-xs font-medium text-muted mb-1">
              From date
            </label>
            <input
              id="audit-from"
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
              className="w-full min-h-10 px-3 py-2 text-sm rounded-lg bg-canvas text-ink border border-hairline-strong focus:border-cobalt"
            />
          </div>

          <div className="w-full sm:w-auto sm:flex-[1_1_155px]">
            <label htmlFor="audit-to" className="block text-xs font-medium text-muted mb-1">
              To date
            </label>
            <input
              id="audit-to"
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
              className="w-full min-h-10 px-3 py-2 text-sm rounded-lg bg-canvas text-ink border border-hairline-strong focus:border-cobalt"
            />
          </div>

          <div className="shrink-0">
            <Button type="button" variant="ghost" size="md" onClick={handleReset}>
              Reset
            </Button>
          </div>
        </form>
      </div>

      {error ? (
        <Alert tone="danger" title="Could not load audit logs">
          {error}
        </Alert>
      ) : null}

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
              icon={<FileText className="w-5 h-5" />}
              title="No matching audit events"
              description="Adjust your filters to view recorded security, role, and moderation events."
              action={
                <Button variant="secondary" onClick={handleReset}>
                  Clear Filters
                </Button>
              }
            />
          </div>
        ) : data ? (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-hairline bg-subtle/50 text-xs font-medium text-muted">
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4">Event</th>
                    <th className="py-3 px-4">Outcome</th>
                    <th className="py-3 px-4">Actor</th>
                    <th className="py-3 px-4">Target</th>
                    <th className="py-3 px-4">Recorded Reason / Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline text-sm">
                  {data.items.map((item) => (
                    <tr key={item.id} className="hover:bg-subtle/40 transition-colors align-top">
                      <td className="py-3 px-4 text-xs font-mono tabular-nums text-muted whitespace-nowrap">
                        {formatAdminDateTime(item.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-ink whitespace-nowrap">
                        {formatStatusLabel(item.eventType)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`text-xs font-semibold ${getStatusTextTone(item.outcome)}`}>
                          {formatStatusLabel(item.outcome)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-ink-secondary whitespace-nowrap">
                        {item.actorUsername
                          ? `@${item.actorUsername}`
                          : item.actorUserId
                            ? item.actorUserId.slice(0, 8)
                            : 'system'}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-ink-secondary whitespace-nowrap">
                        {item.targetUsername
                          ? `@${item.targetUsername}`
                          : item.targetUserId
                            ? item.targetUserId.slice(0, 8)
                            : '—'}
                      </td>
                      <td className="py-3 px-4 text-xs text-muted max-w-md">
                        {item.reason ? (
                          <div className="text-ink-secondary">{item.reason}</div>
                        ) : null}
                        {typeof item.metadata.previousRole === 'string' &&
                        typeof item.metadata.nextRole === 'string' ? (
                          <div className="font-mono text-[11px] mt-0.5">
                            Role: {item.metadata.previousRole} → {item.metadata.nextRole}
                          </div>
                        ) : null}
                        {typeof item.metadata.previousStatus === 'string' &&
                        typeof item.metadata.nextStatus === 'string' ? (
                          <div className="font-mono text-[11px] mt-0.5">
                            Standing: {item.metadata.previousStatus} → {item.metadata.nextStatus}
                          </div>
                        ) : null}
                        {!item.reason &&
                        !item.metadata.previousRole &&
                        !item.metadata.previousStatus &&
                        typeof item.metadata.path === 'string' ? (
                          <div className="font-mono text-[11px]">Path: {item.metadata.path}</div>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-hairline">
              {data.items.map((item) => (
                <div key={item.id} className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">
                      {formatStatusLabel(item.eventType)}
                    </span>
                    <span className={`text-xs font-semibold ${getStatusTextTone(item.outcome)}`}>
                      {formatStatusLabel(item.outcome)}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-muted">
                    {formatAdminDateTime(item.createdAt)} · Actor:{' '}
                    {item.actorUsername ? `@${item.actorUsername}` : 'system'}
                    {item.targetUsername ? ` · Target: @${item.targetUsername}` : ''}
                  </div>
                  {item.reason ? <p className="text-xs text-ink-secondary">{item.reason}</p> : null}
                </div>
              ))}
            </div>

            <div className="px-4 py-3 border-t border-hairline bg-subtle/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-muted">
              <span className="font-mono tabular-nums">
                Page {data.pagination.page} of {data.pagination.totalPages} ·{' '}
                {data.pagination.totalCount.toLocaleString()} event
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
    </div>
  );
}
