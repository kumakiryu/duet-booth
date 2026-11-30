import { useCallback, useEffect, useState } from 'react';
import {
  Ban,
  Check,
  Clock,
  Compass,
  Flag,
  RefreshCw,
  Search,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { Tabs, type TabItem } from '../components/ui/Tabs';
import { Surface } from '../components/ui/Surface';
import { EmptyState } from '../components/ui/EmptyState';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Select';
import { Switch } from '../components/ui/Switch';
import { Alert } from '../components/ui/Alert';
import { Skeleton } from '../components/ui/Skeleton';
import { useToast } from '../components/ui/Toast';
import { useRouter } from '../router/RouterProvider';
import {
  BOOTH_MODE_LABELS,
  CONNECTION_INTENT_LABELS,
  useAuth,
} from '../auth/AuthProvider';
import {
  VALID_BOOTH_MODES,
  VALID_CONNECTION_INTENTS,
  type BoothModeId,
  type ConnectionIntent,
} from '../lib/validation';
import {
  BlockUserModal,
  ProfileAvatar,
  ReportUserModal,
  SendRequestModal,
  formatAvailabilityLabel,
} from '../components/social/ProfileDetailModal';
import type { DiscoveryCardData } from '../components/social/types';
import { buildUserProfilePath } from '../lib/profile-view';

type CategoryFilter =
  | 'all'
  | 'Photography & Film'
  | 'Music'
  | 'Art & Design'
  | 'Food & Lifestyle'
  | 'Gaming'
  | 'Outdoors & Travel'
  | 'Tech & Maker';

const CATEGORY_TABS: readonly TabItem<CategoryFilter>[] = [
  { id: 'all', label: 'All Sparks' },
  { id: 'Photography & Film', label: 'Photography & Film' },
  { id: 'Music', label: 'Music' },
  { id: 'Art & Design', label: 'Art & Design' },
  { id: 'Food & Lifestyle', label: 'Food & Lifestyle' },
  { id: 'Gaming', label: 'Gaming' },
  { id: 'Outdoors & Travel', label: 'Outdoors & Travel' },
  { id: 'Tech & Maker', label: 'Tech & Maker' },
];

export function DiscoverPage() {
  const { navigate } = useRouter();
  const { pushToast } = useToast();
  const { apiFetch } = useAuth();

  const [category, setCategory] = useState<CategoryFilter>('all');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [boothMode, setBoothMode] = useState('');
  const [intent, setIntent] = useState('');
  const [onlyShared, setOnlyShared] = useState(false);
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const [items, setItems] = useState<DiscoveryCardData[]>([]);
  const [totalMatching, setTotalMatching] = useState(0);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Modal targets
  const [connectTarget, setConnectTarget] = useState<{
    username: string;
    displayName: string;
  } | null>(null);
  const [blockTarget, setBlockTarget] = useState<{
    username: string;
    displayName: string;
  } | null>(null);
  const [reportTarget, setReportTarget] = useState<{
    username: string;
    displayName: string;
  } | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const buildQueryString = useCallback(
    (cursor?: string | null) => {
      const qs = new URLSearchParams();
      if (debouncedQuery) qs.set('q', debouncedQuery);
      if (category !== 'all') qs.set('category', category);
      if (boothMode) qs.set('boothMode', boothMode);
      if (intent) qs.set('intent', intent);
      if (onlyShared) qs.set('onlyShared', 'true');
      qs.set('limit', '12');
      if (cursor) qs.set('cursor', cursor);
      return qs.toString();
    },
    [debouncedQuery, category, boothMode, intent, onlyShared]
  );

  const fetchDiscovery = useCallback(
    async (cursor?: string | null) => {
      const isAppend = Boolean(cursor);
      if (isAppend) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError('');
      try {
        const res = await apiFetch<{
          items: DiscoveryCardData[];
          nextCursor: string | null;
          totalMatching: number;
        }>(`/api/discover?${buildQueryString(cursor)}`);

        if (isAppend) {
          setItems((prev) => {
            const seen = new Set(prev.map((item) => item.userId));
            const fresh = res.items.filter((item) => !seen.has(item.userId));
            return [...prev, ...fresh];
          });
        } else {
          setItems(res.items);
        }
        setNextCursor(res.nextCursor);
        setTotalMatching(res.totalMatching);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load discovery profiles.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [apiFetch, buildQueryString]
  );

  useEffect(() => {
    void fetchDiscovery(null);
  }, [fetchDiscovery]);

  const handleQuickRequestAction = async (
    requestId: string,
    action: 'accept' | 'cancel',
    displayName: string
  ) => {
    setBusyId(requestId);
    try {
      await apiFetch(`/api/connection-requests/${encodeURIComponent(requestId)}/${action}`, {
        method: 'POST',
      });
      pushToast({
        tone: action === 'accept' ? 'success' : 'info',
        title:
          action === 'accept'
            ? `Connected with ${displayName}`
            : `Canceled request to ${displayName}`,
      });
      await fetchDiscovery(null);
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Action failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const advancedFilterCount =
    Number(Boolean(boothMode)) + Number(Boolean(intent)) + Number(onlyShared);

  const hasActiveFilters = Boolean(
    debouncedQuery || category !== 'all' || boothMode || intent || onlyShared
  );

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedQuery('');
    setCategory('all');
    setBoothMode('');
    setIntent('');
    setOnlyShared(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Discover"
        description="Find people who share your interests and favorite photobooth styles."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              icon={<Shuffle className="w-4 h-4" />}
              onClick={() => navigate('/match')}
            >
              Random Match
            </Button>
            <Button variant="secondary" onClick={() => navigate('/connections/requests')}>
              Requests
            </Button>
          </div>
        }
      />

      {/* Search & Filters Surface */}
      <Surface padding="md" className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative flex-1">
            <label htmlFor="discover-search" className="sr-only">
              Search by name, @username, bio, or interest
            </label>
            <Search
              className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="discover-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, @handle, or interest..."
              className="w-full min-h-11 pl-10 pr-3.5 py-2.5 text-sm rounded-lg bg-canvas text-ink placeholder:text-muted border border-hairline-strong hover:border-muted focus:border-cobalt transition-colors duration-150"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant={showMoreFilters || advancedFilterCount > 0 ? 'secondary' : 'ghost'}
              size="sm"
              aria-expanded={showMoreFilters}
              icon={<SlidersHorizontal className="w-4 h-4" />}
              onClick={() => setShowMoreFilters((v) => !v)}
            >
              Filters{advancedFilterCount > 0 ? ` (${advancedFilterCount})` : ''}
            </Button>
            {hasActiveFilters ? (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                Clear
              </Button>
            ) : null}
          </div>
        </div>

        <Tabs
          items={CATEGORY_TABS}
          activeId={category}
          onChange={setCategory}
          ariaLabel="Filter discovery by interest category"
        />

        {showMoreFilters ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end pt-3 border-t border-hairline">
            <div className="md:col-span-5">
              <Select
                label="Booth style"
                value={boothMode}
                onChange={(e) => setBoothMode(e.target.value)}
                options={[
                  { value: '', label: 'Any layout' },
                  ...VALID_BOOTH_MODES.map((mode) => ({
                    value: mode,
                    label: BOOTH_MODE_LABELS[mode],
                  })),
                ]}
              />
            </div>

            <div className="md:col-span-4">
              <Select
                label="Looking for"
                value={intent}
                onChange={(e) => setIntent(e.target.value)}
                options={[
                  { value: '', label: 'Anything' },
                  ...VALID_CONNECTION_INTENTS.map((val) => ({
                    value: val,
                    label: CONNECTION_INTENT_LABELS[val],
                  })),
                ]}
              />
            </div>

            <div className="md:col-span-3 pb-1.5">
              <Switch
                label="Shared interests only"
                checked={onlyShared}
                onChange={setOnlyShared}
              />
            </div>
          </div>
        ) : null}
      </Surface>

      {/* Result Count Bar */}
      {!loading && !error && totalMatching > 0 ? (
        <p className="text-xs text-muted">
          Showing {items.length} of {totalMatching} {totalMatching === 1 ? 'person' : 'people'}
        </p>
      ) : null}

      {/* Error State */}
      {error ? (
        <Alert tone="danger" title="Unable to load discovery feed">
          <div className="space-y-3">
            <p>{error}</p>
            <Button
              size="sm"
              variant="secondary"
              icon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={() => void fetchDiscovery(null)}
            >
              Retry
            </Button>
          </div>
        </Alert>
      ) : null}

      {/* Loading Skeletons */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" aria-busy="true">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Surface key={idx} padding="md" className="space-y-4">
              <div className="flex items-center gap-3">
                <Skeleton className="w-12 h-12 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-8 w-full" />
            </Surface>
          ))}
        </div>
      ) : items.length === 0 && !error ? (
        <EmptyState
          icon={<Compass className="w-5 h-5" aria-hidden="true" />}
          title={
            hasActiveFilters
              ? 'No one matches those filters'
              : 'No people to discover right now'
          }
          description={
            hasActiveFilters
              ? 'Try a different search, category, or clear your filters.'
              : 'Only people who choose to appear in Discover show up here. You can update your interests anytime.'
          }
          action={
            hasActiveFilters ? (
              <Button variant="primary" onClick={resetFilters}>
                Clear Filters
              </Button>
            ) : (
              <Button variant="primary" onClick={() => navigate('/profile')}>
                Edit My Interests
              </Button>
            )
          }
          secondaryAction={
            <Button variant="secondary" onClick={() => navigate('/settings/privacy')}>
              Privacy Settings
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((card) => {
              const availability = formatAvailabilityLabel(card.profile.availabilityStatus);
              const sharedIds = new Set(card.compatibility.sharedInterestIds);

              return (
                <Surface
                  key={card.userId}
                  padding="md"
                  className="flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3.5">
                    {/* Card Header */}
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => navigate(buildUserProfilePath(card.profile.username))}
                        aria-label={`Open ${card.profile.displayName}'s profile`}
                        className="flex items-center gap-3 min-w-0 text-left group cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
                      >
                        <ProfileAvatar
                          displayName={card.profile.displayName}
                          avatarUrl={card.profile.avatarUrl}
                        />
                        <div className="min-w-0">
                          <h2 className="font-display text-base font-semibold text-ink truncate group-hover:underline">
                            {card.profile.displayName}
                          </h2>
                          <p className="text-xs font-mono text-muted truncate">
                            @{card.profile.username}
                            {availability ? ` · ${availability}` : ''}
                          </p>
                        </div>
                      </button>

                      <span className="font-mono text-xs font-semibold text-ink tabular-nums shrink-0">
                        {card.compatibility.score}%
                      </span>
                    </div>

                    {/* Compatibility Summary Line */}
                    <div className="flex items-center gap-1.5 text-xs text-ink-secondary">
                      <Sparkles className="w-3.5 h-3.5 text-shutter shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        {card.compatibility.reasons.length > 0
                          ? card.compatibility.reasons.slice(0, 2).join(' · ')
                          : CONNECTION_INTENT_LABELS[
                              card.profile.connectionIntent as ConnectionIntent
                            ] ?? 'Member'}
                      </span>
                    </div>

                    {/* Bio */}
                    <p className="text-sm text-muted leading-relaxed line-clamp-2 min-h-[2.5rem]">
                      {card.profile.bio || 'No intro added yet.'}
                    </p>

                    {/* Shared & Profile Interests */}
                    <div className="flex flex-wrap gap-1.5">
                      {card.profile.interests.slice(0, 3).map((interest) => {
                        const isShared = sharedIds.has(interest.id);
                        return (
                          <span
                            key={interest.id}
                            className={[
                              'px-2 py-0.5 rounded-md text-xs border',
                              isShared
                                ? 'bg-subtle border-shutter text-ink font-medium'
                                : 'bg-canvas border-hairline text-muted',
                            ].join(' ')}
                          >
                            {interest.label}
                          </span>
                        );
                      })}
                      {card.profile.interests.length > 3 ? (
                        <span className="text-xs font-mono text-muted self-center pl-1">
                          +{card.profile.interests.length - 3}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="pt-3 border-t border-hairline space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {card.relationship === 'none' ? (
                        <Button
                          size="sm"
                          variant="primary"
                          icon={<UserPlus className="w-3.5 h-3.5" />}
                          onClick={() =>
                            setConnectTarget({
                              username: card.profile.username,
                              displayName: card.profile.displayName,
                            })
                          }
                        >
                          Connect
                        </Button>
                      ) : null}

                      {card.relationship === 'pending_outgoing' && card.pendingRequestId ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          loading={busyId === card.pendingRequestId}
                          icon={<Clock className="w-3.5 h-3.5" />}
                          onClick={() =>
                            handleQuickRequestAction(
                              card.pendingRequestId!,
                              'cancel',
                              card.profile.displayName
                            )
                          }
                        >
                          Cancel Request
                        </Button>
                      ) : null}

                      {card.relationship === 'pending_incoming' && card.pendingRequestId ? (
                        <Button
                          size="sm"
                          variant="primary"
                          loading={busyId === card.pendingRequestId}
                          icon={<Check className="w-3.5 h-3.5" />}
                          onClick={() =>
                            handleQuickRequestAction(
                              card.pendingRequestId!,
                              'accept',
                              card.profile.displayName
                            )
                          }
                        >
                          Accept Request
                        </Button>
                      ) : null}

                      {card.relationship === 'connected' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-consent pr-1">
                          <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          Connected
                        </span>
                      ) : null}

                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`View profile of ${card.profile.displayName}`}
                        onClick={() => navigate(buildUserProfilePath(card.profile.username))}
                      >
                        View Profile
                      </Button>
                    </div>

                    <div className="flex items-center justify-between text-xs text-muted">
                      <span className="truncate">
                        {card.profile.preferredBoothModes.length > 0
                          ? BOOTH_MODE_LABELS[
                              card.profile.preferredBoothModes[0] as BoothModeId
                            ] ?? card.profile.preferredBoothModes[0]
                          : 'Studio member'}
                      </span>
                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          aria-label={`Report ${card.profile.displayName}`}
                          onClick={() =>
                            setReportTarget({
                              username: card.profile.username,
                              displayName: card.profile.displayName,
                            })
                          }
                          className="hover:text-ink transition-colors cursor-pointer inline-flex items-center gap-1"
                        >
                          <Flag className="w-3 h-3" aria-hidden="true" />
                          <span>Report</span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Block ${card.profile.displayName}`}
                          onClick={() =>
                            setBlockTarget({
                              username: card.profile.username,
                              displayName: card.profile.displayName,
                            })
                          }
                          className="hover:text-danger transition-colors cursor-pointer inline-flex items-center gap-1"
                        >
                          <Ban className="w-3 h-3" aria-hidden="true" />
                          <span>Block</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </Surface>
              );
            })}
          </div>

          {nextCursor ? (
            <div className="flex justify-center pt-2">
              <Button
                variant="secondary"
                loading={loadingMore}
                onClick={() => void fetchDiscovery(nextCursor)}
              >
                Load More Profiles
              </Button>
            </div>
          ) : null}
        </>
      )}

      {/* Request, Block & Report Modals */}
      <SendRequestModal
        open={Boolean(connectTarget)}
        targetUsername={connectTarget?.username ?? null}
        targetDisplayName={connectTarget?.displayName ?? ''}
        onClose={() => setConnectTarget(null)}
        onCompleted={() => void fetchDiscovery(null)}
      />

      <BlockUserModal
        open={Boolean(blockTarget)}
        targetUsername={blockTarget?.username ?? null}
        targetDisplayName={blockTarget?.displayName ?? ''}
        onClose={() => setBlockTarget(null)}
        onBlocked={() => void fetchDiscovery(null)}
      />

      <ReportUserModal
        open={Boolean(reportTarget)}
        targetUsername={reportTarget?.username ?? null}
        targetDisplayName={reportTarget?.displayName ?? ''}
        onClose={() => setReportTarget(null)}
        onSubmitted={(blocked) => {
          if (blocked) void fetchDiscovery(null);
        }}
      />
    </div>
  );
}
