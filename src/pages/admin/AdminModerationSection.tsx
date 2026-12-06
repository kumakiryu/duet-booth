import { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight, RefreshCw, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import { useRouter } from '../../router/RouterProvider';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import {
  REPORT_CATEGORY_LABELS,
  REPORT_STATUS_LABELS,
  REPORT_TARGET_TYPE_LABELS,
} from '../../lib/safety';
import {
  formatAdminDateTime,
  getStatusTextTone,
  type AdminModerationSummaryData,
} from './types';

export function AdminModerationSection() {
  const { apiFetch } = useAuth();
  const { navigate } = useRouter();
  const [data, setData] = useState<AdminModerationSummaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<AdminModerationSummaryData>('/api/admin/moderation/summary');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load moderation summary.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
            Reports &amp; Moderation
          </h1>
          <p className="text-sm text-muted mt-1">
            High-level queue visibility connected directly to the dedicated Trust &amp; Safety
            Moderation Console. Report-scoped evidence review remains exclusively inside{' '}
            <span className="font-mono text-xs">/moderation</span>.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            loading={loading}
            icon={<RefreshCw className="w-3.5 h-3.5" />}
            onClick={() => void loadSummary()}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="md"
            icon={<ArrowUpRight className="w-4 h-4" />}
            onClick={() => navigate('/moderation')}
          >
            Open Moderation Console
          </Button>
        </div>
      </div>

      {error ? (
        <Alert tone="danger" title="Could not load moderation summary">
          {error}
        </Alert>
      ) : null}

      {loading && !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-hairline bg-surface p-5 space-y-3">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-3 w-32" />
            </div>
          ))}
        </div>
      ) : data ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-hairline bg-surface p-5">
              <div className="text-xs font-medium text-muted">Pending Reports</div>
              <div
                className={`text-3xl font-semibold font-mono tabular-nums mt-1 ${
                  data.pendingReportCount > 0 ? 'text-danger' : 'text-consent'
                }`}
              >
                {data.pendingReportCount.toLocaleString()}
              </div>
              <div className="text-xs text-muted mt-1 font-mono tabular-nums">
                {data.countsByStatus.open} open · {data.countsByStatus.reviewing} reviewing ·{' '}
                {data.countsByStatus.needs_more_review} escalated
              </div>
            </div>

            <div className="rounded-2xl border border-hairline bg-surface p-5">
              <div className="text-xs font-medium text-muted">Resolved &amp; Dismissed</div>
              <div className="text-3xl font-semibold font-mono tabular-nums text-ink mt-1">
                {(data.countsByStatus.resolved + data.countsByStatus.dismissed).toLocaleString()}
              </div>
              <div className="text-xs text-muted mt-1 font-mono tabular-nums">
                {data.countsByStatus.resolved} resolved · {data.countsByStatus.dismissed} dismissed
              </div>
            </div>

            <div className="rounded-2xl border border-hairline bg-surface p-5">
              <div className="text-xs font-medium text-muted">Restricted &amp; Suspended</div>
              <div className="text-3xl font-semibold font-mono tabular-nums text-warning mt-1">
                {(data.restrictedAccountsCount + data.suspendedAccountsCount).toLocaleString()}
              </div>
              <div className="text-xs text-muted mt-1 font-mono tabular-nums">
                {data.restrictedAccountsCount} restricted · {data.suspendedAccountsCount} suspended
              </div>
            </div>

            <div className="rounded-2xl border border-hairline bg-surface p-5">
              <div className="text-xs font-medium text-muted">Disabled Accounts</div>
              <div className="text-3xl font-semibold font-mono tabular-nums text-ink mt-1">
                {data.disabledAccountsCount.toLocaleString()}
              </div>
              <div className="text-xs text-muted mt-1">Permanently blocked from sign-in</div>
            </div>
          </div>

          <div className="rounded-2xl border border-hairline bg-surface overflow-hidden">
            <div className="px-5 py-4 border-b border-hairline flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-ink">Recent Report Metadata</h2>
                <p className="text-xs text-muted mt-0.5">
                  Summary metadata only. Open the Moderation Console to review report details or
                  take scoped enforcement actions.
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => navigate('/moderation')}>
                Review Queue
              </Button>
            </div>

            {data.recentReports.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  icon={<ShieldAlert className="w-5 h-5" />}
                  title="No reports recorded"
                  description="Submitted safety reports will appear here with status summaries."
                />
              </div>
            ) : (
              <>
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-hairline bg-subtle/50 text-xs font-medium text-muted">
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Category</th>
                        <th className="py-3 px-4">Target Type</th>
                        <th className="py-3 px-4">Reported Account</th>
                        <th className="py-3 px-4">Submitted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline text-sm">
                      {data.recentReports.map((report) => (
                        <tr key={report.reportId} className="hover:bg-subtle/40 transition-colors">
                          <td className="py-3 px-4">
                            <span className={`text-xs font-semibold ${getStatusTextTone(report.status)}`}>
                              {REPORT_STATUS_LABELS[report.status] ?? report.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-xs text-ink">
                            {REPORT_CATEGORY_LABELS[report.category] ?? report.category}
                          </td>
                          <td className="py-3 px-4 text-xs text-muted">
                            {REPORT_TARGET_TYPE_LABELS[report.targetType] ?? report.targetType}
                          </td>
                          <td className="py-3 px-4 text-xs font-mono text-ink">
                            {report.reportedUsername ? `@${report.reportedUsername}` : 'unavailable'}
                          </td>
                          <td className="py-3 px-4 text-xs font-mono tabular-nums text-muted">
                            {formatAdminDateTime(report.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="md:hidden divide-y divide-hairline">
                  {data.recentReports.map((report) => (
                    <div key={report.reportId} className="p-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-semibold ${getStatusTextTone(report.status)}`}>
                          {REPORT_STATUS_LABELS[report.status] ?? report.status}
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-muted">
                          {formatAdminDateTime(report.createdAt)}
                        </span>
                      </div>
                      <div className="text-sm font-medium text-ink">
                        {REPORT_CATEGORY_LABELS[report.category] ?? report.category}
                      </div>
                      <div className="text-xs text-muted font-mono">
                        {REPORT_TARGET_TYPE_LABELS[report.targetType] ?? report.targetType} ·{' '}
                        {report.reportedUsername ? `@${report.reportedUsername}` : 'unavailable'}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
