import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Gavel,
  Image as ImageIcon,
  Loader2,
  Lock,
  MessageSquare,
  Newspaper,
  RefreshCw,
  Shield,
  ShieldAlert,
  UserCheck,
  Video,
} from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { Surface } from '../components/ui/Surface';
import { Button } from '../components/ui/Button';
import { Input, Textarea } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Tabs } from '../components/ui/Tabs';
import { Modal } from '../components/ui/Modal';
import { Alert } from '../components/ui/Alert';
import { EmptyState } from '../components/ui/EmptyState';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../auth/AuthProvider';
import { resolveApiUrl } from '../lib/runtime-config';
import {
  CONSEQUENTIAL_MODERATION_ACTIONS,
  MAX_RESTRICTION_HOURS,
  MIN_RESTRICTION_HOURS,
  MODERATION_ACTION_LABELS,
  REPORT_CATEGORY_LABELS,
  REPORT_STATUS_LABELS,
  REPORT_TARGET_TYPE_LABELS,
  VALID_MODERATION_ACTION_TYPES,
  VALID_REPORT_CATEGORIES,
  VALID_REPORT_STATUSES,
  VALID_REPORT_TARGET_TYPES,
  type AccountStatus,
  type ModerationActionType,
  type ReportCategory,
  type ReportStatus,
  type ReportTargetType,
  type UserRole,
} from '../lib/safety';

interface ModerationUserSnapshot {
  userId: string;
  username: string;
  displayName: string;
  role: UserRole;
  accountStatus: AccountStatus;
  ageVerificationStatus: string;
  warningCount: number;
  restrictionReason: string | null;
  restrictionExpiresAt: string | null;
  createdAt: string;
}

interface ModerationQueueItem {
  reportId: string;
  status: ReportStatus;
  targetType: ReportTargetType;
  category: ReportCategory;
  details: string;
  resolutionNotes: string;
  reporter: {
    userId: string;
    username: string;
    displayName: string;
  };
  reportedUser: ModerationUserSnapshot;
  sessionId: string | null;
  photoId: string | null;
  shareId: string | null;
  reviewedByUsername: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ModerationActionHistoryItem {
  id: string;
  reportId: string | null;
  actionType: ModerationActionType;
  reason: string;
  expiresAt: string | null;
  moderatorId: string | null;
  moderatorUsername: string;
  targetPhotoId: string | null;
  targetShareId: string | null;
  createdAt: string;
}

interface ModerationReportDetailView extends ModerationQueueItem {
  sessionEvidence: {
    sessionId: string;
    status: string;
    endReason: string | null;
    createdAt: string;
    endedAt: string | null;
  } | null;
  mediaEvidence: {
    photoId: string;
    primaryAssetId: string;
    thumbnailAssetId: string | null;
    title: string;
    captureMode: string;
    deletionStatus: string;
    moderationStatus: string;
    moderationReason: string | null;
    ownerUserId: string;
    createdAt: string;
  } | null;
  shareEvidence: {
    shareId: string;
    status: string;
    requiresDualConsent: boolean;
    ownerUserId: string;
    recipientUserId: string;
    sharedAt: string | null;
    revokedAt: string | null;
  } | null;
  postEvidence: {
    postId: string;
    photoId: string;
    caption: string;
    audience: string;
    moderationStatus: string;
    moderationReason: string | null;
    deletedAt: string | null;
    createdAt: string;
  } | null;
  commentEvidence: {
    commentId: string;
    postId: string;
    bodyText: string;
    moderationStatus: string;
    moderationReason: string | null;
    deletedAt: string | null;
    createdAt: string;
  } | null;
  priorReportCountAgainstUser: number;
  actionsHistory: ModerationActionHistoryItem[];
}

interface SafetyAuditEventItem {
  id: string;
  eventType: string;
  outcome: 'allowed' | 'denied' | 'completed';
  actorUserId: string | null;
  actorUsername: string | null;
  targetUserId: string | null;
  targetUsername: string | null;
  sessionId: string | null;
  photoId: string | null;
  reportId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

type WorkspaceTab = 'queue' | 'audit';

function formatTimestamp(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function statusChipClasses(status: ReportStatus): string {
  switch (status) {
    case 'open':
      return 'bg-danger-tint text-danger';
    case 'reviewing':
    case 'needs_more_review':
      return 'bg-warning-tint text-warning';
    case 'resolved':
      return 'bg-consent-tint text-consent';
    case 'dismissed':
      return 'bg-subtle text-muted';
  }
}

function accountStatusClasses(status: AccountStatus): string {
  switch (status) {
    case 'active':
      return 'bg-consent-tint text-consent';
    case 'restricted':
      return 'bg-warning-tint text-warning';
    case 'suspended':
    case 'disabled':
    case 'deleted':
      return 'bg-danger-tint text-danger';
  }
}

export function ModerationPage() {
  const { firebaseUser, accountBundle, apiFetch } = useAuth();
  const { pushToast } = useToast();

  const actorRole = accountBundle?.account.role ?? 'member';
  const isAdmin = actorRole === 'admin';

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('queue');

  // Queue filters & state
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [targetTypeFilter, setTargetTypeFilter] = useState<string>('all');
  const [queueItems, setQueueItems] = useState<ModerationQueueItem[]>([]);
  const [countsByStatus, setCountsByStatus] = useState<Record<ReportStatus, number>>({
    open: 0,
    reviewing: 0,
    needs_more_review: 0,
    resolved: 0,
    dismissed: 0,
  });
  const [queueLoading, setQueueLoading] = useState(true);
  const [queueError, setQueueError] = useState('');

  // Selected report detail
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ModerationReportDetailView | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  // Authenticated reported-media inspection (private proxy only, blob URL revoked on cleanup)
  const [mediaPreviewUrl, setMediaPreviewUrl] = useState<string | null>(null);
  const [mediaPreviewLoading, setMediaPreviewLoading] = useState(false);
  const [mediaPreviewError, setMediaPreviewError] = useState('');

  // Moderation action form
  const [actionType, setActionType] = useState<ModerationActionType>('mark_reviewed');
  const [durationHours, setDurationHours] = useState<string>('24');
  const [reason, setReason] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [actionSubmitting, setActionSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');

  // Audit log tab
  const [auditEvents, setAuditEvents] = useState<SafetyAuditEventItem[]>([]);
  const [auditEventTypeFilter, setAuditEventTypeFilter] = useState<string>('all');
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState('');

  const availableActions = useMemo(() => {
    return VALID_MODERATION_ACTION_TYPES.filter((type) => {
      if (type === 'disable_account' && !isAdmin) return false;
      if ((type === 'restrict_media' || type === 'restore_media') && !detail?.mediaEvidence) {
        return false;
      }
      if (type === 'revoke_share' && !detail?.shareEvidence && !detail?.mediaEvidence) {
        return false;
      }
      if ((type === 'restrict_post' || type === 'restore_post') && !detail?.postEvidence) {
        return false;
      }
      if ((type === 'restrict_comment' || type === 'restore_comment') && !detail?.commentEvidence) {
        return false;
      }
      return true;
    });
  }, [isAdmin, detail?.mediaEvidence, detail?.shareEvidence, detail?.postEvidence, detail?.commentEvidence]);

  useEffect(() => {
    if (!availableActions.includes(actionType)) {
      setActionType('mark_reviewed');
    }
  }, [availableActions, actionType]);

  // Revoke any preview object URL when changing selected report or unmounting
  useEffect(() => {
    return () => {
      if (mediaPreviewUrl) {
        URL.revokeObjectURL(mediaPreviewUrl);
      }
    };
  }, [mediaPreviewUrl]);

  const loadQueue = useCallback(async () => {
    setQueueLoading(true);
    setQueueError('');
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== 'all') qs.set('status', statusFilter);
      if (categoryFilter !== 'all') qs.set('category', categoryFilter);
      if (targetTypeFilter !== 'all') qs.set('targetType', targetTypeFilter);
      const query = qs.toString() ? `?${qs.toString()}` : '';
      const res = await apiFetch<{
        items: ModerationQueueItem[];
        countsByStatus: Record<ReportStatus, number>;
      }>(`/api/moderation/reports${query}`);
      setQueueItems(res.items);
      setCountsByStatus(res.countsByStatus);
      setSelectedReportId((prev) => {
        if (prev && res.items.some((item) => item.reportId === prev)) return prev;
        return res.items[0]?.reportId ?? null;
      });
    } catch (err) {
      setQueueError(err instanceof Error ? err.message : 'Unable to load moderation queue.');
    } finally {
      setQueueLoading(false);
    }
  }, [apiFetch, statusFilter, categoryFilter, targetTypeFilter]);

  const loadDetail = useCallback(
    async (reportId: string) => {
      setDetailLoading(true);
      setDetailError('');
      setActionError('');
      setMediaPreviewError('');
      setMediaPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      try {
        const res = await apiFetch<{ report: ModerationReportDetailView }>(
          `/api/moderation/reports/${encodeURIComponent(reportId)}`
        );
        setDetail(res.report);
      } catch (err) {
        setDetail(null);
        setDetailError(err instanceof Error ? err.message : 'Unable to load report details.');
      } finally {
        setDetailLoading(false);
      }
    },
    [apiFetch]
  );

  const loadAuditLog = useCallback(async () => {
    setAuditLoading(true);
    setAuditError('');
    try {
      const query =
        auditEventTypeFilter !== 'all'
          ? `?eventType=${encodeURIComponent(auditEventTypeFilter)}&limit=60`
          : '?limit=60';
      const res = await apiFetch<{ events: SafetyAuditEventItem[] }>(
        `/api/moderation/audit-events${query}`
      );
      setAuditEvents(res.events);
    } catch (err) {
      setAuditError(err instanceof Error ? err.message : 'Unable to load security audit events.');
    } finally {
      setAuditLoading(false);
    }
  }, [apiFetch, auditEventTypeFilter]);

  useEffect(() => {
    if (activeTab === 'queue') {
      void loadQueue();
    } else {
      void loadAuditLog();
    }
  }, [activeTab, loadQueue, loadAuditLog]);

  useEffect(() => {
    if (activeTab === 'queue' && selectedReportId) {
      void loadDetail(selectedReportId);
    } else if (!selectedReportId) {
      setDetail(null);
    }
  }, [activeTab, selectedReportId, loadDetail]);

  const handleLoadReportedMedia = async () => {
    if (!detail?.mediaEvidence || !firebaseUser) return;
    setMediaPreviewLoading(true);
    setMediaPreviewError('');
    try {
      const token = await firebaseUser.getIdToken();
      const assetId = detail.mediaEvidence.primaryAssetId;
      const response = await fetch(
        resolveApiUrl(
          `/api/moderation/reports/${encodeURIComponent(detail.reportId)}/media/${encodeURIComponent(assetId)}`
        ),
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: 'no-store',
        }
      );
      if (!response.ok) {
        const errPayload = await response.json().catch(() => ({}));
        throw new Error(errPayload.error || 'Unable to inspect reported media.');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      setMediaPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    } catch (err) {
      setMediaPreviewError(
        err instanceof Error ? err.message : 'Unable to load reported private media.'
      );
    } finally {
      setMediaPreviewLoading(false);
    }
  };

  const executeAction = async () => {
    if (!detail) return;
    setActionError('');
    setActionSubmitting(true);
    try {
      const parsedDuration =
        actionType === 'restrict_account' ? Number.parseInt(durationHours, 10) : undefined;

      const res = await apiFetch<{
        actionId: string;
        report: ModerationReportDetailView;
      }>(`/api/moderation/reports/${encodeURIComponent(detail.reportId)}/actions`, {
        method: 'POST',
        body: JSON.stringify({
          actionType,
          reason: reason.trim(),
          resolutionNotes: resolutionNotes.trim() || reason.trim(),
          ...(actionType === 'restrict_account' ? { durationHours: parsedDuration } : {}),
          ...(detail.mediaEvidence ? { targetPhotoId: detail.mediaEvidence.photoId } : {}),
          ...(detail.shareEvidence ? { targetShareId: detail.shareEvidence.shareId } : {}),
          ...(detail.postEvidence ? { targetPostId: detail.postEvidence.postId } : {}),
          ...(detail.commentEvidence ? { targetCommentId: detail.commentEvidence.commentId } : {}),
        }),
      });

      setDetail(res.report);
      setReason('');
      setResolutionNotes('');
      setConfirmModalOpen(false);
      pushToast({
        tone: 'success',
        title: `Action recorded: ${MODERATION_ACTION_LABELS[actionType]}`,
        description: 'Enforcement and audit log updated immediately.',
      });
      await loadQueue();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Moderation action failed.');
      setConfirmModalOpen(false);
    } finally {
      setActionSubmitting(false);
    }
  };

  const handleActionFormSubmit = (event: FormEvent) => {
    event.preventDefault();
    setActionError('');

    if (!reason.trim()) {
      setActionError('A factual moderation reason is required for the audit trail.');
      return;
    }

    if (actionType === 'restrict_account') {
      const hours = Number.parseInt(durationHours, 10);
      if (
        !Number.isInteger(hours) ||
        hours < MIN_RESTRICTION_HOURS ||
        hours > MAX_RESTRICTION_HOURS
      ) {
        setActionError(
          `Restriction duration must be a whole number between ${MIN_RESTRICTION_HOURS} and ${MAX_RESTRICTION_HOURS} hours.`
        );
        return;
      }
    }

    if (CONSEQUENTIAL_MODERATION_ACTIONS.has(actionType)) {
      setConfirmModalOpen(true);
      return;
    }

    void executeAction();
  };

  const totalOpenPending =
    countsByStatus.open + countsByStatus.reviewing + countsByStatus.needs_more_review;

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={`Restricted Trust & Safety Workspace · Role: ${actorRole.toUpperCase()}`}
        title="Moderation & Audit Console"
        description="Review categorized safety reports, inspect report-scoped private evidence, enforce account or media restrictions, and monitor structured security audit events."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Tabs<WorkspaceTab>
              ariaLabel="Moderation workspace sections"
              activeId={activeTab}
              onChange={setActiveTab}
              items={[
                { id: 'queue', label: `Report Queue (${totalOpenPending})` },
                { id: 'audit', label: 'Security Audit Log' },
              ]}
            />
            <Button
              size="sm"
              variant="secondary"
              icon={<RefreshCw className="w-4 h-4" />}
              onClick={() => {
                if (activeTab === 'queue') {
                  void loadQueue();
                } else {
                  void loadAuditLog();
                }
              }}
            >
              Refresh
            </Button>
          </div>
        }
      />

      {activeTab === 'queue' ? (
        <>
          {/* Queue Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {VALID_REPORT_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter((prev) => (prev === status ? 'all' : status))}
                className={[
                  'p-3.5 rounded-xl border text-left transition-colors duration-150 cursor-pointer',
                  statusFilter === status
                    ? 'bg-subtle border-shutter'
                    : 'bg-surface border-hairline hover:border-hairline-strong',
                ].join(' ')}
              >
                <p className="text-xs text-muted">{REPORT_STATUS_LABELS[status]}</p>
                <p className="font-mono text-2xl font-semibold text-ink mt-1">
                  {countsByStatus[status]}
                </p>
              </button>
            ))}
          </div>

          {/* Queue Filters */}
          <Surface padding="sm" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Select
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All statuses' },
                ...VALID_REPORT_STATUSES.map((s) => ({
                  value: s,
                  label: REPORT_STATUS_LABELS[s],
                })),
              ]}
            />
            <Select
              label="Category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All categories' },
                ...VALID_REPORT_CATEGORIES.map((c) => ({
                  value: c,
                  label: REPORT_CATEGORY_LABELS[c],
                })),
              ]}
            />
            <Select
              label="Target Type"
              value={targetTypeFilter}
              onChange={(e) => setTargetTypeFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All targets' },
                ...VALID_REPORT_TARGET_TYPES.map((t) => ({
                  value: t,
                  label: REPORT_TARGET_TYPE_LABELS[t],
                })),
              ]}
            />
          </Surface>

          {queueError ? (
            <Alert tone="danger" title="Queue Error">
              {queueError}
            </Alert>
          ) : null}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Report Queue List */}
            <Surface padding="sm" className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-display text-base font-semibold text-ink">
                  Incoming Reports ({queueItems.length})
                </h2>
                <span className="text-xs font-mono text-muted">Newest first</span>
              </div>

              {queueLoading ? (
                <div className="py-10 flex items-center justify-center gap-2 text-sm text-muted">
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Loading moderation queue...</span>
                </div>
              ) : queueItems.length === 0 ? (
                <EmptyState
                  icon={<CheckCircle2 className="w-5 h-5" aria-hidden="true" />}
                  kicker="Queue Clear"
                  title="No reports match current filters"
                  description="Adjust your status, category, or target filters above to review resolved or archived cases."
                />
              ) : (
                <ul className="space-y-2 max-h-[680px] overflow-y-auto pr-1">
                  {queueItems.map((item) => {
                    const isSelected = item.reportId === selectedReportId;
                    return (
                      <li key={item.reportId}>
                        <button
                          type="button"
                          onClick={() => setSelectedReportId(item.reportId)}
                          className={[
                            'w-full text-left p-3.5 rounded-xl border transition-colors duration-150 cursor-pointer space-y-2',
                            isSelected
                              ? 'bg-subtle border-shutter'
                              : 'bg-canvas border-hairline hover:border-hairline-strong',
                          ].join(' ')}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-ink truncate">
                              {REPORT_CATEGORY_LABELS[item.category]}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[11px] font-medium shrink-0 ${statusChipClasses(item.status)}`}
                            >
                              {REPORT_STATUS_LABELS[item.status]}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                            <span>
                              Target:{' '}
                              <span className="font-mono text-ink">
                                @{item.reportedUser.username}
                              </span>
                            </span>
                            <span>
                              By:{' '}
                              <span className="font-mono">@{item.reporter.username}</span>
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
                            <span>{REPORT_TARGET_TYPE_LABELS[item.targetType]}</span>
                            <span className="font-mono">{formatTimestamp(item.createdAt)}</span>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Surface>

            {/* Right Column: Report Inspector & Enforcement Panel */}
            <div className="lg:col-span-7 space-y-5">
              {detailLoading ? (
                <Surface padding="lg" className="flex items-center justify-center gap-2 text-sm text-muted">
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Loading case dossier...</span>
                </Surface>
              ) : detailError ? (
                <Alert tone="danger" title="Could not load case">
                  {detailError}
                </Alert>
              ) : !detail ? (
                <Surface padding="lg">
                  <EmptyState
                    icon={<Gavel className="w-5 h-5" aria-hidden="true" />}
                    kicker="Case Inspector"
                    title="Select a report from the queue"
                    description="Choose any report on the left to inspect account standing, attached session or media evidence, and record a moderated action."
                  />
                </Surface>
              ) : (
                <>
                  {/* Case Overview */}
                  <Surface padding="md" className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-xs font-mono text-muted">
                          Case #{detail.reportId.slice(0, 8)} ·{' '}
                          {REPORT_TARGET_TYPE_LABELS[detail.targetType]}
                        </p>
                        <h2 className="font-display text-xl font-semibold text-ink">
                          {REPORT_CATEGORY_LABELS[detail.category]}
                        </h2>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium ${statusChipClasses(detail.status)}`}
                      >
                        {REPORT_STATUS_LABELS[detail.status]}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Reported Member Standing */}
                      <div className="p-3.5 rounded-xl border border-hairline bg-canvas space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono uppercase text-muted">
                            Reported Member
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${accountStatusClasses(detail.reportedUser.accountStatus)}`}
                          >
                            {detail.reportedUser.accountStatus}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-ink">
                          {detail.reportedUser.displayName}{' '}
                          <span className="font-mono text-xs text-muted">
                            @{detail.reportedUser.username}
                          </span>
                        </p>
                        <div className="text-xs text-muted space-y-1">
                          <p>
                            Age Check Status:{' '}
                            <span className="font-mono text-ink">
                              {detail.reportedUser.ageVerificationStatus}
                            </span>
                          </p>
                          <p>
                            Role:{' '}
                            <span className="font-mono text-ink">{detail.reportedUser.role}</span> ·
                            Warnings:{' '}
                            <span className="font-mono text-ink">
                              {detail.reportedUser.warningCount}
                            </span>{' '}
                            · Prior reports:{' '}
                            <span className="font-mono text-ink">
                              {detail.priorReportCountAgainstUser}
                            </span>
                          </p>
                          {detail.reportedUser.restrictionReason ? (
                            <p className="text-danger">
                              Restriction: {detail.reportedUser.restrictionReason}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      {/* Reporter Info */}
                      <div className="p-3.5 rounded-xl border border-hairline bg-canvas space-y-2">
                        <span className="text-xs font-mono uppercase text-muted">Reporter</span>
                        <p className="text-sm font-semibold text-ink">
                          {detail.reporter.displayName}{' '}
                          <span className="font-mono text-xs text-muted">
                            @{detail.reporter.username}
                          </span>
                        </p>
                        <div className="text-xs text-muted space-y-1">
                          <p>Submitted: {formatTimestamp(detail.createdAt)}</p>
                          {detail.reviewedByUsername ? (
                            <p>
                              Last reviewed by{' '}
                              <span className="font-mono text-ink">
                                @{detail.reviewedByUsername}
                              </span>{' '}
                              ({formatTimestamp(detail.reviewedAt)})
                            </p>
                          ) : (
                            <p>Not yet reviewed by staff</p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl border border-hairline bg-canvas space-y-1">
                      <p className="text-xs font-mono uppercase text-muted">Reporter Statement</p>
                      <p className="text-sm text-ink whitespace-pre-wrap leading-relaxed">
                        {detail.details || 'No additional narrative provided.'}
                      </p>
                    </div>

                    {/* Linked Evidence Cards */}
                    {detail.sessionEvidence ? (
                      <div className="p-3.5 rounded-xl border border-hairline bg-canvas flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 text-ink font-medium">
                          <Video className="w-4 h-4 text-shutter" aria-hidden="true" />
                          <span>Linked Session #{detail.sessionEvidence.sessionId.slice(0, 8)}</span>
                        </div>
                        <span className="font-mono text-muted">
                          Status: {detail.sessionEvidence.status}
                          {detail.sessionEvidence.endReason
                            ? ` · ${detail.sessionEvidence.endReason}`
                            : ''}
                        </span>
                      </div>
                    ) : null}

                    {detail.shareEvidence ? (
                      <div className="p-3.5 rounded-xl border border-hairline bg-canvas flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 text-ink font-medium">
                          <UserCheck className="w-4 h-4 text-cobalt" aria-hidden="true" />
                          <span>Linked Share #{detail.shareEvidence.shareId.slice(0, 8)}</span>
                        </div>
                        <span className="font-mono text-muted">
                          Status: {detail.shareEvidence.status} · Dual consent:{' '}
                          {detail.shareEvidence.requiresDualConsent ? 'required' : 'owner'}
                        </span>
                      </div>
                    ) : null}

                    {detail.postEvidence ? (
                      <div className="p-3.5 rounded-xl border border-hairline bg-canvas space-y-2 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-ink font-medium">
                            <Newspaper className="w-4 h-4 text-shutter" aria-hidden="true" />
                            <span>Reported Feed Post #{detail.postEvidence.postId.slice(0, 8)}</span>
                          </div>
                          <span
                            className={[
                              'px-2 py-0.5 rounded-md text-xs font-medium',
                              detail.postEvidence.moderationStatus === 'restricted'
                                ? 'bg-danger-tint text-danger'
                                : 'bg-consent-tint text-consent',
                            ].join(' ')}
                          >
                            Post: {detail.postEvidence.moderationStatus}
                          </span>
                        </div>
                        <p className="font-mono text-muted">
                          Audience: {detail.postEvidence.audience}
                          {detail.postEvidence.deletedAt ? ' · Deleted' : ''} · Created{' '}
                          {formatTimestamp(detail.postEvidence.createdAt)}
                        </p>
                        <p className="text-sm text-ink whitespace-pre-wrap leading-relaxed">
                          {detail.postEvidence.caption || 'No caption on this post.'}
                        </p>
                      </div>
                    ) : null}

                    {detail.commentEvidence ? (
                      <div className="p-3.5 rounded-xl border border-hairline bg-canvas space-y-2 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-ink font-medium">
                            <MessageSquare className="w-4 h-4 text-shutter" aria-hidden="true" />
                            <span>Reported Comment #{detail.commentEvidence.commentId.slice(0, 8)}</span>
                          </div>
                          <span
                            className={[
                              'px-2 py-0.5 rounded-md text-xs font-medium',
                              detail.commentEvidence.moderationStatus === 'restricted'
                                ? 'bg-danger-tint text-danger'
                                : 'bg-consent-tint text-consent',
                            ].join(' ')}
                          >
                            Comment: {detail.commentEvidence.moderationStatus}
                          </span>
                        </div>
                        <p className="font-mono text-muted">
                          Post #{detail.commentEvidence.postId.slice(0, 8)}
                          {detail.commentEvidence.deletedAt ? ' · Deleted' : ''} · Created{' '}
                          {formatTimestamp(detail.commentEvidence.createdAt)}
                        </p>
                        <p className="text-sm text-ink whitespace-pre-wrap leading-relaxed">
                          {detail.commentEvidence.bodyText}
                        </p>
                      </div>
                    ) : null}

                    {detail.mediaEvidence ? (
                      <div className="p-4 rounded-xl border border-hairline bg-canvas space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <ImageIcon className="w-4 h-4 text-shutter" aria-hidden="true" />
                            <span className="text-sm font-semibold text-ink">
                              Reported Private Media: {detail.mediaEvidence.title || 'Untitled'}
                            </span>
                          </div>
                          <span
                            className={[
                              'px-2 py-0.5 rounded-md text-xs font-medium',
                              detail.mediaEvidence.moderationStatus === 'restricted'
                                ? 'bg-danger-tint text-danger'
                                : 'bg-consent-tint text-consent',
                            ].join(' ')}
                          >
                            Media: {detail.mediaEvidence.moderationStatus}
                          </span>
                        </div>

                        <p className="text-xs text-muted">
                          Audited, report-scoped private access only. Loading this preview writes a{' '}
                          <span className="font-mono">moderator_media_viewed</span> record and never
                          creates a public URL.
                        </p>

                        {mediaPreviewError ? (
                          <Alert tone="danger" title="Media inspection unavailable">
                            {mediaPreviewError}
                          </Alert>
                        ) : null}

                        {mediaPreviewUrl ? (
                          <div className="space-y-2">
                            <img
                              src={mediaPreviewUrl}
                              alt="Reported private photobooth evidence"
                              className="max-h-72 rounded-lg border border-hairline object-contain bg-subtle"
                            />
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                URL.revokeObjectURL(mediaPreviewUrl);
                                setMediaPreviewUrl(null);
                              }}
                            >
                              Hide Evidence Preview
                            </Button>
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={<Eye className="w-4 h-4" />}
                            loading={mediaPreviewLoading}
                            onClick={() => void handleLoadReportedMedia()}
                          >
                            Inspect Reported Media (Audited)
                          </Button>
                        )}
                      </div>
                    ) : null}
                  </Surface>

                  {/* Moderation Action Form */}
                  <Surface padding="md" className="space-y-4">
                    <div className="flex items-center gap-2">
                      <Gavel className="w-4 h-4 text-shutter" aria-hidden="true" />
                      <h3 className="font-display text-base font-semibold text-ink">
                        Record Moderation Action
                      </h3>
                    </div>

                    {actionError ? (
                      <Alert tone="danger" title="Action rejected">
                        {actionError}
                      </Alert>
                    ) : null}

                    <form onSubmit={handleActionFormSubmit} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Select
                          label="Moderation Action"
                          value={actionType}
                          onChange={(e) => setActionType(e.target.value as ModerationActionType)}
                          options={availableActions.map((type) => ({
                            value: type,
                            label: MODERATION_ACTION_LABELS[type],
                          }))}
                        />

                        {actionType === 'restrict_account' ? (
                          <Input
                            label="Restriction duration (hours)"
                            type="number"
                            min={MIN_RESTRICTION_HOURS}
                            max={MAX_RESTRICTION_HOURS}
                            value={durationHours}
                            onChange={(e) => setDurationHours(e.target.value)}
                            helperText={`Between ${MIN_RESTRICTION_HOURS} and ${MAX_RESTRICTION_HOURS} hours (up to 30 days).`}
                          />
                        ) : null}
                      </div>

                      <Textarea
                        label="Required moderation reason (audit log)"
                        placeholder="State the concrete policy basis for this decision..."
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        required
                        maxLength={1000}
                        rows={3}
                      />

                      <Textarea
                        label="Internal resolution notes (optional)"
                        placeholder="Staff-only handoff notes (never visible to ordinary members)..."
                        value={resolutionNotes}
                        onChange={(e) => setResolutionNotes(e.target.value)}
                        maxLength={1000}
                        rows={2}
                      />

                      <Button
                        type="submit"
                        variant={
                          CONSEQUENTIAL_MODERATION_ACTIONS.has(actionType) ? 'destructive' : 'primary'
                        }
                        loading={actionSubmitting}
                        icon={<Shield className="w-4 h-4" />}
                      >
                        {CONSEQUENTIAL_MODERATION_ACTIONS.has(actionType)
                          ? `Review & Confirm: ${MODERATION_ACTION_LABELS[actionType]}`
                          : MODERATION_ACTION_LABELS[actionType]}
                      </Button>
                    </form>
                  </Surface>

                  {/* Action History Timeline */}
                  <Surface padding="md" className="space-y-3">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-muted" aria-hidden="true" />
                      <h3 className="font-display text-base font-semibold text-ink">
                        Case Action History ({detail.actionsHistory.length})
                      </h3>
                    </div>

                    {detail.actionsHistory.length === 0 ? (
                      <p className="text-sm text-muted">
                        No moderation actions have been recorded on this case yet.
                      </p>
                    ) : (
                      <ul className="divide-y divide-hairline border border-hairline rounded-xl overflow-hidden">
                        {detail.actionsHistory.map((act) => (
                          <li key={act.id} className="p-3.5 bg-canvas space-y-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-sm font-medium text-ink">
                                {MODERATION_ACTION_LABELS[act.actionType] ?? act.actionType}
                              </span>
                              <span className="text-xs font-mono text-muted">
                                @{act.moderatorUsername} · {formatTimestamp(act.createdAt)}
                              </span>
                            </div>
                            <p className="text-xs text-ink-secondary">{act.reason}</p>
                            {act.expiresAt ? (
                              <p className="text-[11px] font-mono text-muted">
                                Expires: {formatTimestamp(act.expiresAt)}
                              </p>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    )}
                  </Surface>
                </>
              )}
            </div>
          </div>
        </>
      ) : (
        /* Security Audit Log Tab */
        <Surface padding="md" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold text-ink">
                Structured Security &amp; Moderation Audit Log
              </h2>
              <p className="text-sm text-muted">
                Server-timestamped trail of critical safety events. Tokens, passwords, signed URLs,
                and sensitive PII are automatically stripped before persistence.
              </p>
            </div>
            <div className="w-full sm:w-64">
              <Select
                label="Filter event type"
                value={auditEventTypeFilter}
                onChange={(e) => setAuditEventTypeFilter(e.target.value)}
                options={[
                  { value: 'all', label: 'All safety events' },
                  { value: 'report_submitted', label: 'Report Submitted' },
                  { value: 'block_created', label: 'Block Created' },
                  { value: 'block_removed', label: 'Block Removed' },
                  { value: 'underage_onboarding_blocked', label: 'Age Restriction Blocked' },
                  { value: 'moderation_access_denied', label: 'Moderation Access Denied' },
                  { value: 'protected_field_escalation_denied', label: 'Role Escalation Denied' },
                  { value: 'moderator_media_viewed', label: 'Moderator Media Viewed' },
                  { value: 'moderation_restrict_account', label: 'Account Restricted' },
                  { value: 'moderation_suspend_account', label: 'Account Suspended' },
                  { value: 'moderation_restrict_media', label: 'Media Restricted' },
                  { value: 'account_deleted', label: 'Account Deleted' },
                ]}
              />
            </div>
          </div>

          {auditError ? (
            <Alert tone="danger" title="Audit log error">
              {auditError}
            </Alert>
          ) : null}

          {auditLoading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-sm text-muted">
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Loading security audit events...</span>
            </div>
          ) : auditEvents.length === 0 ? (
            <EmptyState
              icon={<Lock className="w-5 h-5" aria-hidden="true" />}
              kicker="Audit Trail"
              title="No matching audit events"
              description="Security and moderation events will appear here with server-generated timestamps."
            />
          ) : (
            <div className="overflow-x-auto border border-hairline rounded-xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-subtle text-muted uppercase font-mono">
                  <tr>
                    <th className="px-3.5 py-2.5 font-medium">Timestamp</th>
                    <th className="px-3.5 py-2.5 font-medium">Event</th>
                    <th className="px-3.5 py-2.5 font-medium">Outcome</th>
                    <th className="px-3.5 py-2.5 font-medium">Actor</th>
                    <th className="px-3.5 py-2.5 font-medium">Target</th>
                    <th className="px-3.5 py-2.5 font-medium">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline bg-canvas">
                  {auditEvents.map((ev) => (
                    <tr key={ev.id}>
                      <td className="px-3.5 py-2.5 font-mono text-muted whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" aria-hidden="true" />
                          {formatTimestamp(ev.createdAt)}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-ink whitespace-nowrap">
                        {ev.eventType}
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <span
                          className={[
                            'px-2 py-0.5 rounded-md font-medium',
                            ev.outcome === 'denied'
                              ? 'bg-danger-tint text-danger'
                              : ev.outcome === 'allowed'
                                ? 'bg-consent-tint text-consent'
                                : 'bg-subtle text-ink',
                          ].join(' ')}
                        >
                          {ev.outcome}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-muted whitespace-nowrap">
                        {ev.actorUsername ? `@${ev.actorUsername}` : '—'}
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-muted whitespace-nowrap">
                        {ev.targetUsername ? `@${ev.targetUsername}` : '—'}
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-muted max-w-xs truncate">
                        {Object.keys(ev.metadata).length > 0 ? JSON.stringify(ev.metadata) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Surface>
      )}

      {/* Confirmation Modal for Consequential Enforcement Actions */}
      <Modal
        open={confirmModalOpen}
        onClose={() => !actionSubmitting && setConfirmModalOpen(false)}
        title={`Confirm ${MODERATION_ACTION_LABELS[actionType]}`}
        description="This enforcement action immediately updates backend authorization, sessions, or private media access and is permanently recorded in the audit trail."
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="ghost"
              onClick={() => setConfirmModalOpen(false)}
              disabled={actionSubmitting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              loading={actionSubmitting}
              icon={<ShieldAlert className="w-4 h-4" />}
              onClick={() => void executeAction()}
            >
              Confirm Enforcement
            </Button>
          </div>
        }
      >
        <div className="space-y-3 text-sm text-ink-secondary">
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-danger-tint text-danger">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-medium">
                Target account: @{detail?.reportedUser.username ?? 'unknown'}
              </p>
              {actionType === 'restrict_account' ? (
                <p className="text-xs mt-0.5">
                  Temporary restriction for {durationHours} hours. Active sessions will terminate
                  immediately.
                </p>
              ) : actionType === 'suspend_account' || actionType === 'disable_account' ? (
                <p className="text-xs mt-0.5">
                  Immediate authentication block, active session termination, WebSocket disconnect,
                  and share revocation.
                </p>
              ) : actionType === 'restrict_media' ? (
                <p className="text-xs mt-0.5">
                  Blocks all owner and recipient streaming/signed URL access to this media and
                  revokes active shares.
                </p>
              ) : null}
            </div>
          </div>
          <p className="text-xs text-muted">
            <strong>Audit reason:</strong> {reason}
          </p>
        </div>
      </Modal>
    </div>
  );
}
