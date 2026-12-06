import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import {
  formatAdminDateTime,
  formatStatusLabel,
  getStatusTextTone,
  type AdminHealthData,
} from './types';

export function AdminHealthSection() {
  const { apiFetch } = useAuth();
  const [data, setData] = useState<AdminHealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const runHealthCheck = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<AdminHealthData>('/api/admin/health');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete system health check.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  // Runs once on mount; manual Refresh button avoids continuous background polling
  useEffect(() => {
    void runHealthCheck();
  }, [runHealthCheck]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
            System Health
          </h1>
          <p className="text-sm text-muted mt-1">
            Live server-side subsystem diagnostics. Credentials, keys, connection strings, and
            environment values are never exposed.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          loading={loading}
          icon={<RefreshCw className="w-4 h-4" />}
          onClick={() => void runHealthCheck()}
        >
          Run Health Check
        </Button>
      </div>

      {error ? (
        <Alert tone="danger" title="Health check failed">
          {error}
        </Alert>
      ) : null}

      {loading && !data ? (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-32 w-full" />
            ))}
          </div>
        </div>
      ) : data ? (
        <>
          <div className="rounded-2xl border border-hairline bg-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-medium text-muted">Overall Platform Status</div>
              <div className={`text-2xl font-semibold ${getStatusTextTone(data.overallStatus)}`}>
                {formatStatusLabel(data.overallStatus)}
              </div>
              <div className="text-xs text-muted font-mono tabular-nums">
                App version v{data.appVersion} · Readiness: {formatStatusLabel(data.readinessStatus)}
              </div>
            </div>

            <div className="sm:text-right text-xs text-muted space-y-1">
              <div>Last completed health check</div>
              <div className="font-mono tabular-nums text-ink">
                {formatAdminDateTime(data.checkedAt)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.services.map((service) => (
              <div
                key={service.id}
                className="rounded-2xl border border-hairline bg-surface p-5 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-base font-semibold text-ink">{service.name}</h2>
                  <span className={`text-xs font-semibold shrink-0 ${getStatusTextTone(service.status)}`}>
                    {formatStatusLabel(service.status)}
                  </span>
                </div>
                <p className="text-sm text-ink-secondary leading-relaxed">{service.summary}</p>
                {service.metrics && Object.keys(service.metrics).length > 0 ? (
                  <div className="mt-auto pt-2 border-t border-hairline flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-muted">
                    {Object.entries(service.metrics).map(([key, val]) => (
                      <span key={key}>
                        {key}: <strong className="text-ink font-medium">{String(val)}</strong>
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
