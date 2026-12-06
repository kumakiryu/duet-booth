import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { VALID_ADMIN_ANALYTICS_RANGES, type AdminAnalyticsRange } from '../../lib/admin';
import { AdminBarChart } from './AdminChart';
import { formatAdminDateTime, type AdminAnalyticsData } from './types';

export function AdminAnalyticsSection() {
  const { apiFetch } = useAuth();
  const [range, setRange] = useState<AdminAnalyticsRange>('30d');
  const [data, setData] = useState<AdminAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(
    async (selectedRange: AdminAnalyticsRange) => {
      setLoading(true);
      setError(null);
      try {
        const res = await apiFetch<AdminAnalyticsData>(
          `/api/admin/analytics?range=${selectedRange}`
        );
        setData(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load platform analytics.');
      } finally {
        setLoading(false);
      }
    },
    [apiFetch]
  );

  useEffect(() => {
    void loadAnalytics(range);
  }, [loadAnalytics, range]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
            Activity &amp; Analytics
          </h1>
          <p className="text-sm text-muted mt-1">
            Privacy-conscious platform aggregates directly from Cloud SQL. Private messages and
            media contents are never inspected.{' '}
            {data ? (
              <span className="font-mono text-xs">
                {data.periodLabel} · Updated {formatAdminDateTime(data.generatedAt)}
              </span>
            ) : null}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Analytics timeframe"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-subtle border border-hairline"
          >
            {VALID_ADMIN_ANALYTICS_RANGES.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setRange(opt)}
                className={[
                  'px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap',
                  range === opt ? 'bg-surface text-ink shadow-xs' : 'text-muted hover:text-ink',
                ].join(' ')}
              >
                {opt.toUpperCase()}
              </button>
            ))}
          </div>
          <Button
            variant="secondary"
            size="sm"
            loading={loading}
            icon={<RefreshCw className="w-3.5 h-3.5" />}
            onClick={() => void loadAnalytics(range)}
          >
            Refresh
          </Button>
        </div>
      </div>

      {error ? (
        <Alert tone="danger" title="Could not load analytics">
          {error}
        </Alert>
      ) : null}

      {loading && !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-hairline bg-surface p-5 space-y-3">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-8 w-20" />
            </div>
          ))}
        </div>
      ) : data ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-hairline bg-surface p-5">
              <div className="text-xs font-medium text-muted">Registrations</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-ink mt-1">
                {data.totals.registrations.toLocaleString()}
              </div>
              <div className="text-xs text-muted mt-1">{data.periodLabel}</div>
            </div>

            <div className="rounded-2xl border border-hairline bg-surface p-5">
              <div className="text-xs font-medium text-muted">Active Accounts in Period</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-ink mt-1">
                {data.totals.activeUsersInPeriod.toLocaleString()}
              </div>
              <div className="text-xs text-muted mt-1">Recorded last_active_at</div>
            </div>

            <div className="rounded-2xl border border-hairline bg-surface p-5">
              <div className="text-xs font-medium text-muted">New Connections</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-ink mt-1">
                {data.totals.connections.toLocaleString()}
              </div>
              <div className="text-xs text-muted mt-1">Mutual connections formed</div>
            </div>

            <div className="rounded-2xl border border-hairline bg-surface p-5">
              <div className="text-xs font-medium text-muted">Online Sessions</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-ink mt-1">
                {data.totals.sessions.toLocaleString()}
              </div>
              <div className="text-xs text-muted mt-1">Dual booth &amp; live sessions</div>
            </div>

            <div className="rounded-2xl border border-hairline bg-surface p-5">
              <div className="text-xs font-medium text-muted">Photobooth Captures</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-ink mt-1">
                {data.totals.photoboothCaptures.toLocaleString()}
              </div>
              <div className="text-xs text-muted mt-1 font-mono tabular-nums">
                {data.totals.soloCaptures} solo · {data.totals.dualCaptures} dual
              </div>
            </div>

            <div className="rounded-2xl border border-hairline bg-surface p-5">
              <div className="text-xs font-medium text-muted">Feed Posts</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-ink mt-1">
                {data.totals.feedPosts.toLocaleString()}
              </div>
              <div className="text-xs text-muted mt-1">Non-deleted posts published</div>
            </div>

            <div className="rounded-2xl border border-hairline bg-surface p-5 sm:col-span-2">
              <div className="text-xs font-medium text-muted">Messaging Volume (Counts Only)</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-ink mt-1">
                {data.totals.messagesSent.toLocaleString()}
              </div>
              <div className="text-xs text-muted mt-1">{data.methodologyNotes.messages}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <AdminBarChart
              title="Account Registration Trends"
              subtitle={data.periodLabel}
              data={data.series.registrations}
              accentColor="shutter"
            />
            <AdminBarChart
              title="Daily Active Users (by last_active_at)"
              subtitle={data.methodologyNotes.dailyActiveUsers}
              data={data.series.dailyActiveUsers}
              accentColor="consent"
            />
            <AdminBarChart
              title="Connections Formed"
              subtitle={data.periodLabel}
              data={data.series.connections}
              accentColor="cobalt"
            />
            <AdminBarChart
              title="Online Sessions"
              subtitle={data.periodLabel}
              data={data.series.sessions}
              accentColor="shutter"
            />
            <AdminBarChart
              title="Photobooth Captures"
              subtitle={`Active photos saved (${data.periodLabel})`}
              data={data.series.photoboothCaptures}
              accentColor="cobalt"
            />
            <AdminBarChart
              title="Feed Posts &amp; Messaging Volume"
              subtitle={`Messaging aggregate totals (${data.periodLabel})`}
              data={data.series.messages}
              accentColor="consent"
            />
          </div>
        </>
      ) : null}
    </div>
  );
}
