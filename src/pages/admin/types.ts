import type {
  AdminAnalyticsRange,
  AdminHealthServiceItem,
  AdminHealthStatus,
  AdminUserStatusFilter,
} from '../../lib/admin';
import type { AccountStatus, ReportCategory, ReportStatus, ReportTargetType, UserRole } from '../../lib/safety';

export type AdminSectionId =
  | 'overview'
  | 'users'
  | 'staff'
  | 'moderation'
  | 'analytics'
  | 'health'
  | 'audit';

export interface AdminTimeSeriesPoint {
  date: string;
  count: number;
}

export interface AdminOverviewData {
  periodLabel: string;
  periodDays: number;
  generatedAt: string;
  stats: {
    totalRegisteredAccounts: number;
    activeAccounts: number;
    restrictedOrSuspendedAccounts: number;
    disabledAccounts: number;
    newRegistrations7d: number;
    newRegistrations30d: number;
    activeConnections: number;
    currentActiveSessions: number;
    publishedFeedPosts: number;
    pendingReports: number;
  };
  charts: {
    registrationsByDay: AdminTimeSeriesPoint[];
    sessionsByDay: AdminTimeSeriesPoint[];
    postsByDay: AdminTimeSeriesPoint[];
  };
}

export interface AdminUserItem {
  userId: string;
  username: string | null;
  displayName: string | null;
  emailMasked: string;
  email?: string;
  role: UserRole;
  accountStatus: AccountStatus;
  ageVerificationStatus: string;
  ageVerified18Plus: boolean;
  onboardingCompleted: boolean;
  warningCount: number;
  restrictionReason: string | null;
  restrictionExpiresAt: string | null;
  openReportCount: number;
  totalReportCount: number;
  createdAt: string;
  lastActiveAt: string | null;
}

export interface AdminUsersResponse {
  items: AdminUserItem[];
  pagination: {
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
  };
}

export interface AdminUserDetailData {
  user: AdminUserItem & {
    bio: string | null;
    connectionIntent: string | null;
    availabilityStatus: string | null;
  };
  moderationHistory: Array<{
    id: string;
    actionType: string;
    reason: string;
    moderatorUsername: string | null;
    createdAt: string;
  }>;
  recentAuditEvents: Array<{
    id: string;
    eventType: string;
    outcome: string;
    actorUsername: string | null;
    createdAt: string;
  }>;
}

export interface AdminStaffMember {
  userId: string;
  username: string | null;
  displayName: string | null;
  emailMasked: string;
  role: 'admin' | 'moderator';
  accountStatus: AccountStatus;
  ageVerified18Plus: boolean;
  onboardingCompleted: boolean;
  createdAt: string;
  lastActiveAt: string | null;
  lastStaffAction: {
    eventType: string;
    createdAt: string;
  } | null;
}

export interface AdminStaffResponse {
  staff: AdminStaffMember[];
  summary: {
    totalAdmins: number;
    activeAdmins: number;
    totalModerators: number;
    bootstrapConfiguredCount: number;
  };
}

export interface AdminModerationSummaryData {
  countsByStatus: Record<ReportStatus, number>;
  pendingReportCount: number;
  restrictedAccountsCount: number;
  suspendedAccountsCount: number;
  disabledAccountsCount: number;
  recentReports: Array<{
    reportId: string;
    status: ReportStatus;
    category: ReportCategory;
    targetType: ReportTargetType;
    reportedUsername: string | null;
    reporterUsername: string | null;
    createdAt: string;
    updatedAt: string;
  }>;
}

export interface AdminAnalyticsData {
  range: AdminAnalyticsRange;
  days: number;
  periodLabel: string;
  generatedAt: string;
  totals: {
    registrations: number;
    activeUsersInPeriod: number;
    connections: number;
    sessions: number;
    photoboothCaptures: number;
    soloCaptures: number;
    dualCaptures: number;
    feedPosts: number;
    messagesSent: number;
  };
  series: {
    registrations: AdminTimeSeriesPoint[];
    dailyActiveUsers: AdminTimeSeriesPoint[];
    connections: AdminTimeSeriesPoint[];
    sessions: AdminTimeSeriesPoint[];
    photoboothCaptures: AdminTimeSeriesPoint[];
    feedPosts: AdminTimeSeriesPoint[];
    messages: AdminTimeSeriesPoint[];
  };
  methodologyNotes: {
    dailyActiveUsers: string;
    messages: string;
  };
}

export interface AdminHealthData {
  overallStatus: AdminHealthStatus;
  appVersion: string;
  checkedAt: string;
  readinessStatus: 'ready' | 'degraded' | 'misconfigured';
  services: AdminHealthServiceItem[];
}

export interface AdminAuditLogEntry {
  id: string;
  eventType: string;
  outcome: 'allowed' | 'denied' | 'completed';
  actorUserId: string | null;
  actorUsername: string | null;
  targetUserId: string | null;
  targetUsername: string | null;
  reportId: string | null;
  sessionId: string | null;
  photoId: string | null;
  reason: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AdminAuditLogsData {
  items: AdminAuditLogEntry[];
  availableEventTypes: string[];
  pagination: {
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
  };
}

export type { AdminUserStatusFilter };

export function formatAdminDate(iso: string | null | undefined): string {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Unknown';
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatAdminDateTime(iso: string | null | undefined): string {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Unknown';
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getStatusTextTone(status: string): string {
  switch (status) {
    case 'active':
    case 'operational':
    case 'completed':
    case 'allowed':
    case 'resolved':
      return 'text-consent';
    case 'restricted':
    case 'degraded':
    case 'reviewing':
    case 'needs_more_review':
    case 'not_configured':
      return 'text-warning';
    case 'suspended':
    case 'disabled':
    case 'deleted':
    case 'unavailable':
    case 'denied':
    case 'open':
      return 'text-danger';
    default:
      return 'text-muted';
  }
}

export function formatStatusLabel(status: string): string {
  return status
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}
