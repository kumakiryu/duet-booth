import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  FileWarning,
  Flag,
  Gavel,
  Loader2,
  LogOut,
  Moon,
  Palette,
  RefreshCw,
  Save,
  Shield,
  ShieldAlert,
  Sun,
  Trash2,
  UserX,
} from 'lucide-react';
import { PageHeader, type SubNavLink } from '../components/layout/PageHeader';
import { Surface } from '../components/ui/Surface';
import { Button } from '../components/ui/Button';
import { Input, Textarea } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Switch } from '../components/ui/Switch';
import { Modal } from '../components/ui/Modal';
import { Alert } from '../components/ui/Alert';
import { EmptyState } from '../components/ui/EmptyState';
import { useToast } from '../components/ui/Toast';
import { useTheme } from '../theme/ThemeProvider';
import { getThemeLabel } from '../theme/theme';
import { useRouter } from '../router/RouterProvider';
import {
  useAuth,
  type AccountBundle,
  type BlockedAccountItem,
} from '../auth/AuthProvider';
import {
  resolveDefaultProfileVisibility,
  type CameraResolution,
  type InvitePolicy,
  type OnlineStatusVisibility,
  type ProfileVisibility,
} from '../lib/validation';
import type { MessageRequestPolicy } from '../lib/messaging';
import {
  REPORT_CATEGORY_LABELS,
  REPORT_STATUS_LABELS,
  REPORT_TARGET_TYPE_LABELS,
  VALID_REPORT_CATEGORIES,
  VALID_REPORT_TARGET_TYPES,
  isStaffRole,
  type ReportCategory,
  type ReportStatus,
  type ReportTargetType,
} from '../lib/safety';

function useSettingsSubNav(active: 'settings' | 'privacy' | 'safety'): readonly SubNavLink[] {
  return [
    { label: 'General', to: '/settings', active: active === 'settings' },
    { label: 'Privacy', to: '/settings/privacy', active: active === 'privacy' },
    { label: 'Safety', to: '/safety', active: active === 'safety' },
  ];
}

export function SettingsPage() {
  const { theme, isDarkroom, setTheme } = useTheme();
  const { pushToast } = useToast();
  const { navigate } = useRouter();
  const { firebaseUser, accountBundle, apiFetch, setAccountBundle, logout } = useAuth();
  const subNav = useSettingsSubNav('settings');

  const [preferredResolution, setPreferredResolution] = useState<CameraResolution>(
    (accountBundle?.privacy.defaultCameraResolution as CameraResolution) ?? '720p'
  );
  const [micMutedDefault, setMicMutedDefault] = useState<boolean>(
    accountBundle?.privacy.defaultMicMuted ?? true
  );
  const [requireSaveApproval, setRequireSaveApproval] = useState<boolean>(
    accountBundle?.privacy.requireSaveApproval ?? true
  );
  const [prefsSaving, setPrefsSaving] = useState(false);
  const [prefsError, setPrefsError] = useState('');

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    if (!accountBundle?.privacy) return;
    setPreferredResolution(accountBundle.privacy.defaultCameraResolution as CameraResolution);
    setMicMutedDefault(accountBundle.privacy.defaultMicMuted);
    setRequireSaveApproval(accountBundle.privacy.requireSaveApproval);
  }, [accountBundle]);

  const expectedDeletePhrase = accountBundle?.profile
    ? `DELETE @${accountBundle.profile.username}`
    : 'DELETE';

  const handleThemeChange = (next: 'light' | 'dark') => {
    setTheme(next);
    pushToast({
      tone: 'success',
      title: `Switched to ${getThemeLabel(next)}`,
      description: 'Theme preference saved locally for your studio session.',
    });
  };

  const handleSaveCapturePrefs = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setPrefsError('');
    setPrefsSaving(true);
    try {
      const updated = await apiFetch<AccountBundle>('/api/me/privacy', {
        method: 'PATCH',
        body: JSON.stringify({
          defaultCameraResolution: preferredResolution,
          defaultMicMuted: micMutedDefault,
          requireSaveApproval,
        }),
      });
      setAccountBundle(updated);
      pushToast({
        tone: 'success',
        title: 'Capture preferences saved',
        description: 'Your default camera and mic settings have been updated.',
      });
    } catch (err) {
      setPrefsError(err instanceof Error ? err.message : 'Unable to save preferences.');
    } finally {
      setPrefsSaving(false);
    }
  };

  const handleConfirmDelete = async (e: FormEvent) => {
    e.preventDefault();
    setDeleteError('');
    if (deleteConfirmText.trim() !== expectedDeletePhrase) {
      setDeleteError(`Type "${expectedDeletePhrase}" exactly to confirm permanent deletion.`);
      return;
    }

    setDeleting(true);
    try {
      const result = await apiFetch<{
        deleted: boolean;
        authIdentityDeleted?: boolean;
        cleanupPending?: boolean;
        partialFailure?: boolean;
        warnings?: string[];
      }>('/api/me', {
        method: 'DELETE',
        body: JSON.stringify({ confirmation: deleteConfirmText.trim() }),
      });
      await logout();
      setDeleteModalOpen(false);
      if (result.partialFailure) {
        pushToast({
          tone: 'error',
          title: 'Account deleted with follow-up cleanup queued',
          description:
            result.warnings?.[0] ??
            'Your DuetBooth data was removed, but some background cleanup is still pending.',
        });
      } else {
        pushToast({
          tone: 'info',
          title: 'Account permanently deleted',
          description:
            'Your account, profile, private gallery media, interests, and privacy data have been removed.',
        });
      }
      navigate('/');
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Unable to delete account right now.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Choose your theme, camera defaults, and account preferences."
        subNav={subNav}
      />

      {/* Profile Customization 2.0 Entry Card */}
      <Surface padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-shutter" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-ink">
              Profile Customization Studio
            </h2>
          </div>
          <p className="text-sm text-muted max-w-xl">
            Style your profile with curated themes, layout templates, private banners, featured
            albums, widgets, stickers, and verified achievement badges.
          </p>
        </div>
        <Button
          variant="primary"
          icon={<Palette className="w-4 h-4" />}
          onClick={() => navigate('/settings/profile/customize')}
          className="shrink-0"
        >
          Customize Profile
        </Button>
      </Surface>

      {/* Functional Studio Theme Control */}
      <Surface padding="md" className="space-y-5">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold text-ink">Theme</h2>
          <p className="text-sm text-muted">
            Switch between Warm Studio Light and Darkroom Mode for lower glare while taking photos.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            aria-pressed={!isDarkroom}
            onClick={() => handleThemeChange('light')}
            className={[
              'text-left p-5 rounded-xl border transition-colors duration-150 cursor-pointer space-y-2',
              !isDarkroom
                ? 'bg-subtle border-shutter ring-1 ring-shutter/30'
                : 'bg-canvas border-hairline hover:border-hairline-strong',
            ].join(' ')}
          >
            <div className="flex items-center justify-between">
              <Sun className="w-5 h-5 text-ink" aria-hidden="true" />
              <span className="text-xs font-mono text-muted">
                {!isDarkroom ? 'Active' : 'Default'}
              </span>
            </div>
            <p className="font-display text-base font-semibold text-ink">Warm Studio Light</p>
            <p className="text-xs text-muted leading-relaxed">
              Bright, paper-warm look for browsing and editing during the day.
            </p>
          </button>

          <button
            type="button"
            aria-pressed={isDarkroom}
            onClick={() => handleThemeChange('dark')}
            className={[
              'text-left p-5 rounded-xl border transition-colors duration-150 cursor-pointer space-y-2',
              isDarkroom
                ? 'bg-subtle border-shutter ring-1 ring-shutter/30'
                : 'bg-canvas border-hairline hover:border-hairline-strong',
            ].join(' ')}
          >
            <div className="flex items-center justify-between">
              <Moon className="w-5 h-5 text-ink" aria-hidden="true" />
              <span className="text-xs font-mono text-muted">
                {isDarkroom ? 'Active' : 'Low Glare'}
              </span>
            </div>
            <p className="font-display text-base font-semibold text-ink">Darkroom Mode</p>
            <p className="text-xs text-muted leading-relaxed">
              Deep dark surfaces to reduce screen glare while using your webcam.
            </p>
          </button>
        </div>

        <p className="text-xs text-muted">
          Active theme: {getThemeLabel(theme)}
        </p>
      </Surface>

      {/* Persisted Default Capture Preferences */}
      <Surface padding="md" className="space-y-5">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold text-ink">
            Camera &amp; Booth Defaults
          </h2>
          <p className="text-sm text-muted">
            {firebaseUser
              ? 'Applied automatically whenever you open a photobooth session.'
              : 'Sign in to save your camera and photobooth defaults.'}
          </p>
        </div>

        <form onSubmit={handleSaveCapturePrefs} className="max-w-md space-y-5">
          <Select
            label="Preferred camera resolution"
            value={preferredResolution}
            disabled={!firebaseUser || prefsSaving}
            onChange={(e) => setPreferredResolution(e.target.value as CameraResolution)}
            helperText="720p HD balances crisp portraits with reliable 30fps performance on ordinary laptops and phones."
            options={[
              { value: '480p', label: '480p SD — Bandwidth Saver' },
              { value: '720p', label: '720p HD — Recommended Default' },
              { value: '1080p', label: '1080p Full HD — High Detail' },
            ]}
          />

          <Switch
            label="Start sessions with microphone muted"
            description="Recommended default so you choose when audio opens in every photobooth session."
            checked={micMutedDefault}
            disabled={!firebaseUser || prefsSaving}
            onChange={setMicMutedDefault}
          />

          <Switch
            label="Require mutual approval before saving dual photos"
            description="Ensures both depicted participants approve before shared captures are archived."
            checked={requireSaveApproval}
            disabled={!firebaseUser || prefsSaving}
            onChange={setRequireSaveApproval}
          />

          {prefsError ? (
            <Alert tone="danger" title="Could not save preferences">
              {prefsError}
            </Alert>
          ) : null}

          {firebaseUser ? (
            <Button
              type="submit"
              variant="primary"
              loading={prefsSaving}
              icon={<Save className="w-4 h-4" />}
            >
              Save Capture Preferences
            </Button>
          ) : (
            <Button variant="secondary" onClick={() => navigate('/login')}>
              Sign In to Save Preferences
            </Button>
          )}
        </form>
      </Surface>

      {/* Account Session & Permanent Deletion */}
      {firebaseUser ? (
        <div className="space-y-4">
          <Surface
            padding="md"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-ink">Active Session</h2>
              <p className="text-sm text-muted">
                Signed in as{' '}
                <span className="text-ink font-medium">
                  {accountBundle?.account.email ?? firebaseUser.email}
                </span>
                {accountBundle?.profile ? ` (@${accountBundle.profile.username})` : ''}.
              </p>
            </div>
            <Button
              variant="secondary"
              icon={<LogOut className="w-4 h-4" />}
              onClick={async () => {
                await logout();
                pushToast({ tone: 'info', title: 'Signed out of DuetBooth' });
                navigate('/');
              }}
            >
              Sign Out
            </Button>
          </Surface>

          <Surface
            padding="md"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-ink">Delete Account</h2>
              <p className="text-sm text-muted">
                Permanently delete your account, profile, saved gallery photos, and settings.
              </p>
            </div>
            <Button
              variant="secondary"
              icon={<Trash2 className="w-4 h-4 text-danger" />}
              onClick={() => {
                setDeleteConfirmText('');
                setDeleteError('');
                setDeleteModalOpen(true);
              }}
            >
              Delete Account
            </Button>
          </Surface>
        </div>
      ) : null}

      <Surface padding="md" className="space-y-3">
        <div className="space-y-1">
          <h2 className="font-display text-base font-semibold text-ink">
            Privacy, Safety &amp; Support
          </h2>
          <p className="text-sm text-muted">
            Review DuetBooth policies, child-safety standards, account deletion details, or help
            resources anytime.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => navigate('/privacy')}>
            Privacy Policy
          </Button>
          <Button variant="secondary" size="sm" onClick={() => navigate('/child-safety')}>
            Child Safety Standards
          </Button>
          <Button variant="secondary" size="sm" onClick={() => navigate('/delete-account')}>
            Account Deletion Info
          </Button>
          <Button variant="secondary" size="sm" onClick={() => navigate('/support')}>
            Support
          </Button>
        </div>
      </Surface>

      <Modal
        open={deleteModalOpen}
        onClose={() => {
          if (!deleting) setDeleteModalOpen(false);
        }}
        title="Permanently delete your account?"
        description="This immediately erases your account and cannot be undone."
      >
        <form onSubmit={handleConfirmDelete} className="space-y-4">
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-ink-secondary">
            <li>Deletes your profile, saved photos, interests, privacy settings, and block list.</li>
            <li>Signs you out and permanently closes your login.</li>
            <li>Releases your @username once deletion finishes.</li>
          </ul>

          <Input
            label={`Type "${expectedDeletePhrase}" to confirm`}
            type="text"
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            placeholder={expectedDeletePhrase}
            disabled={deleting}
          />

          {deleteError ? (
            <Alert tone="danger" title="Confirmation required">
              {deleteError}
            </Alert>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="ghost"
              disabled={deleting}
              onClick={() => setDeleteModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="destructive" loading={deleting}>
              Permanently Delete
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function PrivacyCenterPage() {
  const subNav = useSettingsSubNav('privacy');
  const { pushToast } = useToast();
  const { accountBundle, apiFetch, setAccountBundle } = useAuth();

  const [profileVisibility, setProfileVisibility] = useState<ProfileVisibility>(
    resolveDefaultProfileVisibility(accountBundle?.privacy.profileVisibility)
  );
  const [showOnlineStatus, setShowOnlineStatus] = useState<OnlineStatusVisibility>(
    (accountBundle?.privacy.showOnlineStatus as OnlineStatusVisibility) ?? 'connections_only'
  );
  const [allowSessionInvitesFrom, setAllowSessionInvitesFrom] = useState<InvitePolicy>(
    (accountBundle?.privacy.allowSessionInvitesFrom as InvitePolicy) ?? 'connections_only'
  );
  const [photoRetentionValue, setPhotoRetentionValue] = useState<string>(
    accountBundle?.privacy.photoRetentionDays
      ? String(accountBundle.privacy.photoRetentionDays)
      : 'indefinite'
  );
  const [allowMessageRequests, setAllowMessageRequests] = useState<MessageRequestPolicy>(
    (accountBundle?.privacy.allowMessageRequests as MessageRequestPolicy) ?? 'everyone_eligible'
  );
  const [showReadReceipts, setShowReadReceipts] = useState<boolean>(
    accountBundle?.privacy.showReadReceipts ?? true
  );
  const [showTypingIndicators, setShowTypingIndicators] = useState<boolean>(
    accountBundle?.privacy.showTypingIndicators ?? true
  );
  const [messageNotificationsEnabled, setMessageNotificationsEnabled] = useState<boolean>(
    accountBundle?.privacy.messageNotificationsEnabled ?? true
  );
  const [hideMessagePreviews, setHideMessagePreviews] = useState<boolean>(
    accountBundle?.privacy.hideMessagePreviews ?? false
  );
  const [showActivityInFeed, setShowActivityInFeed] = useState<boolean>(
    accountBundle?.privacy.showActivityInFeed ?? true
  );
  const [activityNotificationsEnabled, setActivityNotificationsEnabled] = useState<boolean>(
    accountBundle?.privacy.activityNotificationsEnabled ?? true
  );
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  // Blocked users state
  const [blocks, setBlocks] = useState<BlockedAccountItem[]>([]);
  const [blocksLoading, setBlocksLoading] = useState(true);
  const [unblockingId, setUnblockingId] = useState<string | null>(null);

  useEffect(() => {
    if (!accountBundle?.privacy) return;
    setProfileVisibility(resolveDefaultProfileVisibility(accountBundle.privacy.profileVisibility));
    setShowOnlineStatus(accountBundle.privacy.showOnlineStatus as OnlineStatusVisibility);
    setAllowSessionInvitesFrom(accountBundle.privacy.allowSessionInvitesFrom as InvitePolicy);
    setPhotoRetentionValue(
      accountBundle.privacy.photoRetentionDays
        ? String(accountBundle.privacy.photoRetentionDays)
        : 'indefinite'
    );
    setAllowMessageRequests(
      (accountBundle.privacy.allowMessageRequests as MessageRequestPolicy) ?? 'everyone_eligible'
    );
    setShowReadReceipts(accountBundle.privacy.showReadReceipts ?? true);
    setShowTypingIndicators(accountBundle.privacy.showTypingIndicators ?? true);
    setMessageNotificationsEnabled(accountBundle.privacy.messageNotificationsEnabled ?? true);
    setHideMessagePreviews(accountBundle.privacy.hideMessagePreviews ?? false);
    setShowActivityInFeed(accountBundle.privacy.showActivityInFeed ?? true);
    setActivityNotificationsEnabled(accountBundle.privacy.activityNotificationsEnabled ?? true);
  }, [accountBundle]);

  useEffect(() => {
    let active = true;
    setBlocksLoading(true);
    apiFetch<{ blocks: BlockedAccountItem[] }>('/api/me/blocks')
      .then((res) => {
        if (active) setBlocks(res.blocks ?? []);
      })
      .catch(() => {
        if (active) setBlocks([]);
      })
      .finally(() => {
        if (active) setBlocksLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiFetch]);

  const handleSavePrivacy = async (e: FormEvent) => {
    e.preventDefault();
    setSaveError('');
    setSaving(true);
    try {
      const retentionDays =
        photoRetentionValue === 'indefinite' ? null : Number(photoRetentionValue);
      const updated = await apiFetch<AccountBundle>('/api/me/privacy', {
        method: 'PATCH',
        body: JSON.stringify({
          profileVisibility,
          showOnlineStatus,
          allowSessionInvitesFrom,
          photoRetentionDays: retentionDays,
          allowMessageRequests,
          showReadReceipts,
          showTypingIndicators,
          messageNotificationsEnabled,
          hideMessagePreviews,
          showActivityInFeed,
          activityNotificationsEnabled,
        }),
      });
      setAccountBundle(updated);
      pushToast({
        tone: 'success',
        title: 'Privacy controls updated',
        description: 'Visibility, feed, messaging, and retention rules are now active across DuetBooth.',
      });
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to update privacy settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleUnblock = async (blockedUserId: string, username: string) => {
    setUnblockingId(blockedUserId);
    try {
      await apiFetch<{ unblocked: boolean }>(`/api/me/blocks/${encodeURIComponent(blockedUserId)}`, {
        method: 'DELETE',
      });
      setBlocks((prev) => prev.filter((item) => item.blockedUserId !== blockedUserId));
      pushToast({
        tone: 'info',
        title: `Unblocked @${username}`,
        description: 'You can always re-block an account from their profile or a session.',
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not unblock user',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setUnblockingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Privacy"
        description="Control who can find you, invite you to a photobooth, and how long your photos stay saved."
        subNav={subNav}
      />

      {/* Visibility & Retention Form */}
      <Surface padding="md" className="space-y-5">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold text-ink">
            Visibility &amp; Invitations
          </h2>
          <p className="text-sm text-muted">
            Changes apply immediately across DuetBooth.
          </p>
        </div>

        <form onSubmit={handleSavePrivacy} className="max-w-lg space-y-5">
          <Select
            label="Profile visibility"
            value={profileVisibility}
            disabled={saving}
            onChange={(e) => setProfileVisibility(e.target.value as ProfileVisibility)}
            helperText="New accounts default to Everyone in Discover. Hidden profiles cannot be discovered or viewed by other members."
            options={[
              { value: 'eligible_discovery', label: 'Everyone in Discover (Default)' },
              { value: 'connections_only', label: 'Mutual Connections Only' },
              { value: 'hidden', label: 'Hidden from Discovery' },
            ]}
          />

          <Select
            label="Online status visibility"
            value={showOnlineStatus}
            disabled={saving}
            onChange={(e) => setShowOnlineStatus(e.target.value as OnlineStatusVisibility)}
            options={[
              { value: 'connections_only', label: 'Mutual Connections Only (Default)' },
              { value: 'everyone_eligible', label: 'All Members' },
              { value: 'nobody', label: 'Hide Online Status from Everyone' },
            ]}
          />

          <Select
            label="Photobooth session invitations"
            value={allowSessionInvitesFrom}
            disabled={saving}
            onChange={(e) => setAllowSessionInvitesFrom(e.target.value as InvitePolicy)}
            options={[
              { value: 'connections_only', label: 'Mutual Connections Only (Default)' },
              { value: 'compatible_matches', label: 'Compatible Matches' },
            ]}
          />

          <Select
            label="Automatic gallery photo retention"
            value={photoRetentionValue}
            disabled={saving}
            onChange={(e) => setPhotoRetentionValue(e.target.value)}
            helperText="Controls automatic expiration for newly saved private gallery photos."
            options={[
              { value: 'indefinite', label: 'Keep until I delete them' },
              { value: '30', label: 'Auto-delete after 30 days' },
              { value: '90', label: 'Auto-delete after 90 days' },
              { value: '365', label: 'Auto-delete after 365 days' },
            ]}
          />

          <div className="pt-4 border-t border-hairline space-y-4">
            <div className="space-y-0.5">
              <h3 className="font-display text-base font-semibold text-ink">
                Messaging Privacy
              </h3>
              <p className="text-xs text-muted">
                Control who can send message requests, whether read receipts and typing activity are
                shared, and how previews appear in your inbox.
              </p>
            </div>

            <Select
              label="Who can send you message requests"
              value={allowMessageRequests}
              disabled={saving}
              onChange={(e) => setAllowMessageRequests(e.target.value as MessageRequestPolicy)}
              helperText="Established mutual connections can always message you directly."
              options={[
                {
                  value: 'everyone_eligible',
                  label: 'Eligible Members via Message Request (Default)',
                },
                {
                  value: 'connections_only',
                  label: 'Mutual Connections Only (Block New Requests)',
                },
              ]}
            />

            <Switch
              label="Show read receipts"
              description="When turned off, others will not see when you read messages, and you will not see theirs."
              checked={showReadReceipts}
              disabled={saving}
              onChange={setShowReadReceipts}
            />

            <Switch
              label="Show typing indicators"
              description="Share real-time typing activity inside active conversations."
              checked={showTypingIndicators}
              disabled={saving}
              onChange={setShowTypingIndicators}
            />

            <Switch
              label="Messaging notifications"
              description="Receive unread message and incoming request alerts across DuetBooth."
              checked={messageNotificationsEnabled}
              disabled={saving}
              onChange={setMessageNotificationsEnabled}
            />

            <Switch
              label="Hide message previews"
              description="Replace message snippets in conversation lists with a generic label for extra privacy."
              checked={hideMessagePreviews}
              disabled={saving}
              onChange={setHideMessagePreviews}
            />
          </div>

          <div className="pt-4 border-t border-hairline space-y-4">
            <div className="space-y-0.5">
              <h3 className="font-display text-base font-semibold text-ink">
                Activity &amp; Feed Privacy
              </h3>
              <p className="text-xs text-muted">
                Decide whether lightweight profile updates appear to connections and whether likes
                and comments trigger activity notifications.
              </p>
            </div>

            <Switch
              label="Share connection activity updates"
              description="Allow lightweight updates (such as new posts or profile refreshes) to appear in your mutual connections' feed sidebar."
              checked={showActivityInFeed}
              disabled={saving}
              onChange={setShowActivityInFeed}
            />

            <Switch
              label="Activity notifications"
              description="Receive notifications when members like or comment on your photobooth posts."
              checked={activityNotificationsEnabled}
              disabled={saving}
              onChange={setActivityNotificationsEnabled}
            />
          </div>

          {saveError ? (
            <Alert tone="danger" title="Could not update privacy settings">
              {saveError}
            </Alert>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            loading={saving}
            icon={<Save className="w-4 h-4" />}
          >
            Save Privacy Settings
          </Button>
        </form>
      </Surface>

      {/* Blocked Accounts Management */}
      <Surface padding="md" className="space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold text-ink">Blocked Accounts</h2>
          <p className="text-sm text-muted">
            Blocked people cannot see your profile, invite you to a session, or appear in Discover.
          </p>
        </div>

        {blocksLoading ? (
          <div className="py-6 flex items-center gap-2 text-sm text-muted">
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>Loading blocked accounts...</span>
          </div>
        ) : blocks.length === 0 ? (
          <EmptyState
            icon={<UserX className="w-5 h-5" aria-hidden="true" />}
            kicker="Block List Clear"
            title="You have not blocked any accounts"
            description="When you block someone during discovery or a photobooth session, they will appear here so you can manage or remove blocks anytime."
          />
        ) : (
          <ul className="divide-y divide-hairline border border-hairline rounded-xl overflow-hidden">
            {blocks.map((item) => (
              <li
                key={item.blockedUserId}
                className="px-4 py-3.5 bg-canvas flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-medium text-ink">
                    {item.displayName}{' '}
                    <span className="font-mono text-xs text-muted">@{item.username}</span>
                  </p>
                  {item.reason ? (
                    <p className="text-xs text-muted mt-0.5">Reason: {item.reason}</p>
                  ) : null}
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  loading={unblockingId === item.blockedUserId}
                  onClick={() => handleUnblock(item.blockedUserId, item.username)}
                >
                  Unblock
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Surface>
    </div>
  );
}

interface MyReportRow {
  reportId: string;
  targetType: ReportTargetType;
  category: ReportCategory;
  status: ReportStatus;
  reportedUsername: string;
  detailsPreview: string;
  hasSessionRef: boolean;
  hasMediaRef: boolean;
  createdAt: string;
  updatedAt: string;
}

function formatDateTimeShort(iso: string | null | undefined): string {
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

export function SafetyCenterPage() {
  const subNav = useSettingsSubNav('safety');
  const { navigate } = useRouter();
  const { pushToast } = useToast();
  const { firebaseUser, accountBundle, apiFetch, refreshAccount } = useAuth();

  const [guideOpen, setGuideOpen] = useState(false);

  // Confidential report form state
  const [targetUsername, setTargetUsername] = useState('');
  const [targetType, setTargetType] = useState<ReportTargetType>('profile');
  const [category, setCategory] = useState<ReportCategory>('harassment');
  const [details, setDetails] = useState('');
  const [alsoBlock, setAlsoBlock] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Submitted reports history (strictly reporter-scoped)
  const [myReports, setMyReports] = useState<MyReportRow[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsError, setReportsError] = useState('');

  const isOnboardedAdult = Boolean(
    firebaseUser &&
      accountBundle?.account.ageVerified18Plus &&
      accountBundle?.account.onboardingCompleted
  );
  const isStaff = Boolean(accountBundle && isStaffRole(accountBundle.account.role));
  const accountStatus = accountBundle?.account.accountStatus ?? 'active';
  const warningCount = accountBundle?.account.warningCount ?? 0;

  const loadMyReports = useCallback(async () => {
    if (!firebaseUser || !accountBundle?.account.ageVerified18Plus) return;
    setReportsLoading(true);
    setReportsError('');
    try {
      const data = await apiFetch<{ reports: MyReportRow[] }>('/api/reports/mine');
      setMyReports(data.reports);
    } catch (err) {
      setReportsError(err instanceof Error ? err.message : 'Unable to load your submitted reports.');
    } finally {
      setReportsLoading(false);
    }
  }, [apiFetch, firebaseUser, accountBundle?.account.ageVerified18Plus]);

  useEffect(() => {
    void loadMyReports();
  }, [loadMyReports]);

  const handleSubmitReport = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitError('');

    const cleanedUsername = targetUsername.trim().replace(/^@+/, '').toLowerCase();
    if (!cleanedUsername) {
      setSubmitError('Enter the @username of the member you are reporting.');
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch('/api/reports', {
        method: 'POST',
        body: JSON.stringify({
          targetUsername: cleanedUsername,
          targetType,
          category,
          details: details.trim(),
          alsoBlock,
        }),
      });
      pushToast({
        tone: 'success',
        title: alsoBlock ? 'Report submitted & member blocked' : 'Confidential report submitted',
        description:
          'Our Trust & Safety team has logged your report. Active sessions and shared access are updated immediately if blocked.',
      });
      setTargetUsername('');
      setDetails('');
      await Promise.all([loadMyReports(), refreshAccount()]);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to submit safety report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Report & Safety"
        description="Submit a confidential report, review your account standing, or manage blocked people."
        subNav={subNav}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {isStaff ? (
              <Button
                variant="primary"
                icon={<Gavel className="w-4 h-4" />}
                onClick={() => navigate('/moderation')}
              >
                Moderation
              </Button>
            ) : null}
            <Button
              variant="secondary"
              icon={<Shield className="w-4 h-4" />}
              onClick={() => setGuideOpen(true)}
            >
              Safety Commitments
            </Button>
          </div>
        }
      />

      {/* Account Standing Banner for Signed-In Members */}
      {accountBundle ? (
        <Surface padding="md" className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-mono uppercase tracking-wider text-muted">
                Account Standing
              </p>
              <h2 className="font-display text-lg font-semibold text-ink flex items-center gap-2">
                {accountStatus === 'active' ? (
                  <CheckCircle2 className="w-5 h-5 text-consent" aria-hidden="true" />
                ) : (
                  <ShieldAlert className="w-5 h-5 text-danger" aria-hidden="true" />
                )}
                <span>
                  {accountStatus === 'active'
                    ? 'Good Standing · Verified'
                    : accountStatus === 'restricted'
                      ? 'Temporarily Restricted'
                      : `Status: ${accountStatus}`}
                </span>
              </h2>
              <p className="text-sm text-muted">
                {accountBundle.account.ageVerified18Plus
                  ? 'Your account eligibility is verified.'
                  : 'Complete account setup before using social or photobooth features.'}{' '}
                Blocked accounts: <span className="font-mono text-ink">{accountBundle.blockedCount}</span>
                {warningCount > 0 ? (
                  <>
                    {' '}
                    · Formal warnings: <span className="font-mono text-danger">{warningCount}</span>
                  </>
                ) : null}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                icon={<UserX className="w-4 h-4" />}
                onClick={() => navigate('/settings/privacy')}
              >
                Manage Blocked Accounts
              </Button>
            </div>
          </div>

          {accountStatus === 'restricted' ? (
            <Alert tone="danger" title="Temporary Account Restriction Active">
              <p>
                Social discovery, connection requests, live sessions, media uploads, and photo
                sharing are temporarily paused on your account.
              </p>
              {accountBundle.account.restrictionReason ? (
                <p className="mt-1">
                  <strong>Reason:</strong> {accountBundle.account.restrictionReason}
                </p>
              ) : null}
              {accountBundle.account.restrictionExpiresAt ? (
                <p className="mt-1 font-mono text-xs">
                  Scheduled lift: {formatDateTimeShort(accountBundle.account.restrictionExpiresAt)}
                </p>
              ) : null}
            </Alert>
          ) : null}
        </Surface>
      ) : (
        <Alert tone="info" title="Sign in to submit reports or review your account standing">
          You can review DuetBooth&apos;s safety protections anytime. Sign in with your verified
          account to submit confidential reports or manage your block list.
        </Alert>
      )}

      {/* Safety Guarantees */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Surface padding="md" className="space-y-2.5">
          <div className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-danger-tint text-danger">
            <ShieldAlert className="w-4 h-4" aria-hidden="true" />
          </div>
          <h2 className="font-display text-base font-semibold text-ink">
            Confidential Reporting
          </h2>
          <p className="text-sm text-muted leading-relaxed">
            Report any profile, live session, or shared photo. Reports stay private and are reviewed
            only by our safety team.
          </p>
        </Surface>

        <Surface padding="md" className="space-y-2.5">
          <div className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-consent-tint text-consent">
            <Shield className="w-4 h-4" aria-hidden="true" />
          </div>
          <h2 className="font-display text-base font-semibold text-ink">
            Instant Block &amp; Leave
          </h2>
          <p className="text-sm text-muted leading-relaxed">
            Blocking someone during a session turns off your camera and mic immediately, ends the
            room, revokes shared photos, and hides you from each other.
          </p>
        </Surface>
      </div>

      {/* Confidential Report Form + Submitted Reports History */}
      {isOnboardedAdult ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <Surface padding="md" className="lg:col-span-6 space-y-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Flag className="w-4 h-4 text-danger" aria-hidden="true" />
                <h2 className="font-display text-lg font-semibold text-ink">
                  Submit a Confidential Safety Report
                </h2>
              </div>
              <p className="text-sm text-muted">
                You can also report directly from any profile, active photobooth session, or shared
                photo to attach session or media context automatically.
              </p>
            </div>

            {submitError ? (
              <Alert tone="danger" title="Could not submit report">
                {submitError}
              </Alert>
            ) : null}

            <form onSubmit={handleSubmitReport} className="space-y-4">
              <Input
                label="Member @username"
                placeholder="e.g. alex_studio"
                value={targetUsername}
                onChange={(e) => setTargetUsername(e.target.value)}
                required
                helperText="Enter the exact @username of the account you are reporting."
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="What are you reporting?"
                  value={targetType}
                  onChange={(e) => setTargetType(e.target.value as ReportTargetType)}
                  options={VALID_REPORT_TARGET_TYPES.map((t) => ({
                    value: t,
                    label: REPORT_TARGET_TYPE_LABELS[t],
                  }))}
                />

                <Select
                  label="Safety category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ReportCategory)}
                  options={VALID_REPORT_CATEGORIES.map((c) => ({
                    value: c,
                    label: REPORT_CATEGORY_LABELS[c],
                  }))}
                />
              </div>

              <Textarea
                label="Incident details"
                placeholder="Share helpful factual context (what happened and when). Max 1,000 characters."
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                maxLength={1000}
                rows={4}
              />

              <div className="rounded-xl border border-hairline bg-canvas p-3.5">
                <Switch
                  checked={alsoBlock}
                  onChange={setAlsoBlock}
                  label="Also block this member immediately"
                  description="Severs connections, terminates active sessions, revokes shared photo access, and hides both profiles."
                />
              </div>

              <Button
                type="submit"
                variant="destructive"
                loading={submitting}
                icon={<Flag className="w-4 h-4" />}
              >
                Submit Confidential Report
              </Button>
            </form>
          </Surface>

          <Surface padding="md" className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold text-ink">
                  My Submitted Reports
                </h2>
                <p className="text-xs text-muted">
                  Only reports you submitted appear here. Internal moderation notes remain private.
                </p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                icon={<RefreshCw className="w-3.5 h-3.5" />}
                onClick={() => void loadMyReports()}
                loading={reportsLoading}
              >
                Refresh
              </Button>
            </div>

            {reportsError ? (
              <Alert tone="danger" title="Failed to load reports">
                {reportsError}
              </Alert>
            ) : null}

            {reportsLoading && myReports.length === 0 ? (
              <div className="py-8 flex items-center justify-center gap-2 text-sm text-muted">
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Loading your reports...</span>
              </div>
            ) : myReports.length === 0 ? (
              <EmptyState
                icon={<FileWarning className="w-5 h-5" aria-hidden="true" />}
                kicker="No Reports Submitted"
                title="You have not filed any safety reports"
                description="If someone violates DuetBooth's community standards, submit a confidential report here or directly inside any session or shared photo."
              />
            ) : (
              <ul className="divide-y divide-hairline border border-hairline rounded-xl overflow-hidden">
                {myReports.map((item) => (
                  <li key={item.reportId} className="p-4 bg-canvas space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-ink">
                          {REPORT_CATEGORY_LABELS[item.category] ?? item.category}
                        </span>
                        <span className="text-xs font-mono text-muted">
                          @{item.reportedUsername}
                        </span>
                      </div>
                      <span
                        className={[
                          'px-2 py-0.5 rounded-md text-xs font-medium',
                          item.status === 'resolved'
                            ? 'bg-consent-tint text-consent'
                            : item.status === 'dismissed'
                              ? 'bg-subtle text-muted'
                              : 'bg-warning-tint text-warning',
                        ].join(' ')}
                      >
                        {REPORT_STATUS_LABELS[item.status] ?? item.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
                      <span>Target: {REPORT_TARGET_TYPE_LABELS[item.targetType] ?? item.targetType}</span>
                      {item.hasSessionRef ? <span>· Session attached</span> : null}
                      {item.hasMediaRef ? <span>· Media attached</span> : null}
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        {formatDateTimeShort(item.createdAt)}
                      </span>
                    </div>

                    {item.detailsPreview ? (
                      <p className="text-xs text-ink-secondary leading-relaxed">
                        {item.detailsPreview}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </Surface>
        </div>
      ) : null}

      <Modal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        title="Safety Commitments"
        description="Core protections built into every part of DuetBooth."
        footer={
          <Button variant="primary" onClick={() => setGuideOpen(false)}>
            Close
          </Button>
        }
      >
        <ul className="list-disc pl-5 space-y-2 text-ink-secondary">
          <li>Verified accounts and respectful community standards.</li>
          <li>Cameras and microphones stay off until you choose to turn them on, including in Random Match.</li>
          <li>No silent recording, face scanning, or biometric tracking.</li>
          <li>Both people must approve before a dual photo is shared.</li>
          <li>All gallery photos stay private unless you choose to share them.</li>
        </ul>
      </Modal>
    </div>
  );
}
