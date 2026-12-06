import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import { Link } from '../../router/RouterProvider';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { AdminBarChart } from './AdminChart';
import { formatAdminDateTime, type AdminOverviewData } from './types';

function StatCard({
  label,
  value,
  sublabel,
  tone = 'default',
  to,
}: {
  label: string;
  value: number;
  sublabel: string;
  tone?: 'default' | 'warning' | 'danger' | 'consent';
  to?: string;
}) {
  const valueTone =
    tone === 'danger'
      ? 'text-danger'
      : tone === 'warning'
        ? 'text-warning'
        : tone === 'consent'
          ? 'text-consent'
          : 'text-ink';

  const body = (
    <div className="rounded-2xl border border-hairline bg-surface p-5 h-full flex flex-col justify-between gap-3 hover:border-hairline-strong transition-colors">
      <div className="text-xs font-medium text-muted">{label}</div>
      <div className={`text-3xl font-semibold font-mono tabular-nums tracking-tight ${valueTone}`}>
        {value.toLocaleString()}
      </div>
      <div className="text-xs text-muted">{sublabel}</div>
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="block focus-visible:outline-none">
        {body}
      </Link>
    );
  }
  return body;
}

export function AdminOverviewSection() {
  const { apiFetch } = useAuth();
  const [days, setDays] = useState<7 | 30>(30);
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(
    async (selectedDays: 7 | 30) => {
      setLoading(true);
      setError(null);
      try {
        const res = await apiFetch<AdminOverviewData>(`/api/admin/overview?days=${selectedDays}`);
        setData(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load platform overview.');
      } finally {
        setLoading(false);
      }
    },
    [apiFetch]
  );

  useEffect(() => {
    void loadOverview(days);
  }, [days, loadOverview]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
            Platform Overview
          </h1>
          <p className="text-sm text-muted mt-1">
            Live aggregated metrics from Cloud SQL PostgreSQL.{' '}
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
            aria-label="Chart reporting period"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-subtle border border-hairline"
          >
            {([7, 30] as const).map((windowDays) => (
              <button
                key={windowDays}
                type="button"
                onClick={() => setDays(windowDays)}
                className={[
                  'px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap',
                  days === windowDays
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-muted hover:text-ink',
                ].join(' ')}
              >
                Last {windowDays}d
              </button>
            ))}
          </div>
          <Button
            variant="secondary"
            size="sm"
            loading={loading}
            icon={<RefreshCw className="w-3.5 h-3.5" />}
            onClick={() => void loadOverview(days)}
          >
            Refresh
          </Button>
        </div>
      </div>

      {error ? (
        <Alert tone="danger" title="Could not load overview metrics">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span>{error}</span>
            <Button variant="secondary" size="sm" onClick={() => void loadOverview(days)}>
              Try Again
            </Button>
          </div>
        </Alert>
      ) : null}

      {loading && !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="rounded-2xl border border-hairline bg-surface p-5 space-y-3">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-3 w-36" />
            </div>
          ))}
        </div>
      ) : data ? (
        <>
          <section aria-label="Key platform metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Registered Accounts"
              value={data.stats.totalRegisteredAccounts}
              sublabel="All accounts in PostgreSQL"
              to="/admin/users"
            />
            <StatCard
              label="Active Accounts"
              value={data.stats.activeAccounts}
              sublabel="Accounts in active standing"
              tone="consent"
              to="/admin/users"
            />
            <StatCard
              label="Restricted & Suspended"
              value={data.stats.restrictedOrSuspendedAccounts}
              sublabel={`${data.stats.disabledAccounts.toLocaleString()} permanently disabled`}
              tone={data.stats.restrictedOrSuspendedAccounts > 0 ? 'warning' : 'default'}
              to="/admin/users"
            />
            <StatCard
              label={days === 7 ? 'New Registrations (7d)' : 'New Registrations (30d)'}
              value={days === 7 ? data.stats.newRegistrations7d : data.stats.newRegistrations30d}
              sublabel={
                days === 7
                  ? `${data.stats.newRegistrations30d.toLocaleString()} in last 30 days`
                  : `${data.stats.newRegistrations7d.toLocaleString()} in last 7 days`
              }
            />
            <StatCard
              label="Active Connections"
              value={data.stats.activeConnections}
              sublabel="Confirmed mutual pairs"
            />
            <StatCard
              label="Current Active Sessions"
              value={data.stats.currentActiveSessions}
              sublabel="Pending, ready, or live rooms"
            />
            <StatCard
              label="Published Feed Posts"
              value={data.stats.publishedFeedPosts}
              sublabel="Active non-deleted posts"
            />
            <StatCard
              label="Pending Reports"
              value={data.stats.pendingReports}
              sublabel="Open, reviewing, or escalated"
              tone={data.stats.pendingReports > 0 ? 'danger' : 'consent'}
              to="/admin/moderation"
            />
          </section>

          <section aria-label="Historical activity charts" className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <AdminBarChart
              title="Registrations by Day"
              subtitle={data.periodLabel}
              data={data.charts.registrationsByDay}
              accentColor="shutter"
              emptyMessage="No new account registrations recorded in this timeframe."
            />
            <AdminBarChart
              title="Photobooth Sessions by Day"
              subtitle={data.periodLabel}
              data={data.charts.sessionsByDay}
              accentColor="cobalt"
              emptyMessage="No online sessions recorded in this timeframe."
            />
            <AdminBarChart
              title="Feed Posts Published by Day"
              subtitle={data.periodLabel}
              data={data.charts.postsByDay}
              accentColor="consent"
              emptyMessage="No published feed posts recorded in this timeframe."
            />
          </section>
        </>
      ) : null}
    </div>
  );
}
