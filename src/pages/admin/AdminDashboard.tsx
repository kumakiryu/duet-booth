import { AdminAnalyticsSection } from './AdminAnalyticsSection';
import { AdminAuditLogsSection } from './AdminAuditLogsSection';
import { AdminHealthSection } from './AdminHealthSection';
import { AdminModerationSection } from './AdminModerationSection';
import { AdminOverviewSection } from './AdminOverviewSection';
import { AdminShell } from './AdminShell';
import { AdminStaffSection } from './AdminStaffSection';
import { AdminUsersSection } from './AdminUsersSection';
import type { AdminSectionId } from './types';

interface AdminDashboardProps {
  section: AdminSectionId;
}

/**
 * Lazy-loaded entry point for the DuetBooth Admin Dashboard (/admin/*).
 * Mounted with a React key bound to accountBundle.account.id in App.tsx so
 * switching accounts immediately discards all in-memory administrative state.
 */
export function AdminDashboard({ section }: AdminDashboardProps) {
  const renderSection = () => {
    switch (section) {
      case 'users':
        return <AdminUsersSection />;
      case 'staff':
        return <AdminStaffSection />;
      case 'moderation':
        return <AdminModerationSection />;
      case 'analytics':
        return <AdminAnalyticsSection />;
      case 'health':
        return <AdminHealthSection />;
      case 'audit':
        return <AdminAuditLogsSection />;
      case 'overview':
      default:
        return <AdminOverviewSection />;
    }
  };

  return <AdminShell section={section}>{renderSection()}</AdminShell>;
}
