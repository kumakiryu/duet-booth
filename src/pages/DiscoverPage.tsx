import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Ban,
  Camera,
  Check,
  Clock,
  Compass,
  Flag,
  MessageCircle,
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
import { SessionInviteModal } from '../components/session/SessionInviteModal';
import type { DiscoveryCardData } from '../components/social/types';
import type { DiscoveryScope, DiscoverySort } from '../lib/discovery';
import { buildUserProfilePath } from '../lib/profile-view';
import {
  fetchCachedQuery,
  getCachedQuery,
  invalidateQueryPrefix,
} from '../lib/query-cache';

interface DiscoverResponse {
  items: DiscoveryCardData[];
  nextCursor: string | null;
  totalMatching: number;
  totalOnline?: number;
  totalAppMembers?: number;
}

const SCOPE_OPTIONS: readonly { id: DiscoveryScope; label: string }[] = [
  { id: 'all', label: 'Everyone' },
  { id: 'online', label: 'Online Now' },
  { id: 'not_connected', label: 'New People' },
  { id: 'connected', label: 'Connected' },
];

const SORT_OPTIONS: readonly { value: DiscoverySort; label: string }[] = [
  { value: 'best_match', label: 'Best Match' },
  { value: 'online_first', label: 'Online First' },
  { value: 'newest', label: 'Newest Members' },
];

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

const DISCOVER_PAGE_SIZE = 50;

export function DiscoverPage() {
  const { navigate } = useRouter();
  const { pushToast } = useToast();
  const { firebaseUser, apiFetch } = useAuth();
  const uid = firebaseUser?.uid ?? null;
  const initialCached = getCachedQuery<DiscoverResponse>(
    uid,
    `/api/discover?sort=online_first&limit=${DISCOVER_PAGE_SIZE}`
  );

  const [scope, setScope] = useState<DiscoveryScope>('all');
  const [sort, setSort] = useState<DiscoverySort>('online_first');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [boothMode, setBoothMode] = useState('');
  const [intent, setIntent] = useState('');
  const [onlyShared, setOnlyShared] = useState(false);
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const [items, setItems] = useState<DiscoveryCardData[]>(() => initialCached?.items ?? []);
  const [totalMatching, setTotalMatching] = useState(() => initialCached?.totalMatching ?? 0);
  const [totalOnline, setTotalOnline] = useState(() => initialCached?.totalOnline ?? 0);
  const [totalAppMembers, setTotalAppMembers] = useState(() => initialCached?.totalAppMembers ?? 0);
  const [nextCursor, setNextCursor] = useState<string | null>(() => initialCached?.nextCursor ?? null);
  const [loading, setLoading] = useState(() => !initialCached);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const requestSeqRef = useRef(0);
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);

  // Modal targets
  const [connectTarget, setConnectTarget] = useState<{
    username: string;
    displayName: string;
  } | null>(null);
  const [inviteTarget, setInviteTarget] = useState<{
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
      if (scope !== 'all') qs.set('scope', scope);
      if (sort !== 'best_match') qs.set('sort', sort);
      qs.set('limit', String(DISCOVER_PAGE_SIZE));
      if (cursor) qs.set('cursor', cursor);
      return qs.toString();
    },
    [debouncedQuery, category, boothMode, intent, onlyShared, scope, sort]
  );

  const fetchDiscovery = useCallback(
    async (cursor?: string | null, options?: { force?: boolean; manualRefresh?: boolean }) => {
      const isAppend = Boolean(cursor);
      const url = `/api/discover?${buildQueryString(cursor)}`;
      const seq = ++requestSeqRef.current;

      const cached = !isAppend ? getCachedQuery<DiscoverResponse>(uid, url) : null;
      if (isAppend) {
        setLoadingMore(true);
      } else if (options?.manualRefresh) {
        setRefreshing(true);
      } else if (cached) {
        setItems(cached.items);
        setNextCursor(cached.nextCursor);
        setTotalMatching(cached.totalMatching);
        setTotalOnline(cached.totalOnline ?? 0);
        setTotalAppMembers(cached.totalAppMembers ?? cached.totalMatching);
        setLoading(false);
      } else {
        setLoading(true);
      }
      setError('');

      try {
        const res = isAppend
          ? await apiFetch<DiscoverResponse>(url)
          : await fetchCachedQuery<DiscoverResponse>(uid, url, () => apiFetch<DiscoverResponse>(url), {
              force: options?.force ?? true,
            });
        if (seq !== requestSeqRef.current) return;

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
        setTotalOnline(res.totalOnline ?? 0);
        setTotalAppMembers(res.totalAppMembers ?? res.totalMatching);
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        if (!cached || options?.manualRefresh) {
          setError(err instanceof Error ? err.message : 'Unable to load discovery profiles.');
        }
      } finally {
        if (seq === requestSeqRef.current) {
          setLoading(false);
          setLoadingMore(false);
          setRefreshing(false);
        }
      }
    },
    [apiFetch, buildQueryString, uid]
  );

  useEffect(() => {
    void fetchDiscovery(null, { force: true });
  }, [fetchDiscovery]);

  // Automatically load subsequent pages as the user scrolls so all discoverable members appear seamlessly
  useEffect(() => {
    if (!nextCursor || loading || loadingMore) return;
    const node = loadMoreSentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void fetchDiscovery(nextCursor);
        }
      },
      { rootMargin: '240px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [nextCursor, loading, loadingMore, fetchDiscovery]);

  const invalidateDiscoveryCaches = useCallback(() => {
    invalidateQueryPrefix('/api/discover');
    invalidateQueryPrefix('/api/connections');
    invalidateQueryPrefix('/api/connection-requests');
    invalidateQueryPrefix('/api/profiles/');
  }, []);

  const prefetchProfile = useCallback(
    (username: string) => {
      if (!uid) return;
      const handle = username.trim().toLowerCase();
      if (!handle) return;
      const key = `/api/profiles/${encodeURIComponent(handle)}`;
      if (getCachedQuery(uid, key) !== null) return;
      void fetchCachedQuery(uid, key, () => apiFetch(key)).catch(() => {});
    },
    [apiFetch, uid]
  );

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
      invalidateDiscoveryCaches();
      pushToast({
        tone: action === 'accept' ? 'success' : 'info',
        title:
          action === 'accept'
            ? `Connected with ${displayName}`
            : `Canceled request to ${displayName}`,
      });
      await fetchDiscovery(null, { force: true });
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

  const handleQuickMessage = async (userId: string, username: string) => {
    setBusyId(`msg:${userId}`);
    try {
      const res = await apiFetch<{ conversation: { conversationId: string } }>(
        '/api/conversations',
        {
          method: 'POST',
          body: JSON.stringify({ targetUsername: username }),
        }
      );
      navigate(`/messages/${encodeURIComponent(res.conversation.conversationId)}`);
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not open chat',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const advancedFilterCount =
    Number(Boolean(boothMode)) + Number(Boolean(intent)) + Number(onlyShared);

  const hasActiveFilters = Boolean(
    debouncedQuery ||
      category !== 'all' ||
      scope !== 'all' ||
      boothMode ||
      intent ||
      onlyShared
  );

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedQuery('');
    setScope('all');
    setCategory('all');
    setBoothMode('');
    setIntent('');
    setOnlyShared(false);
  };

  return (
    <div className="space-y-4 lg:space-y-6">
      {/* Compact Mobile Action Row (Mobile top bar already shows "Discover") */}
      <div className="lg:hidden grid grid-cols-2 gap-2.5" data-testid="mobile-discover-actions">
        <button
          type="button"
          onClick={() => navigate('/match')}
          className="h-11 px-3.5 rounded-2xl bg-shutter hover:bg-shutter-hover text-shutter-ink text-xs font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer whitespace-nowrap"
        >
          <Shuffle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Random Match</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/connections/requests')}
          className="h-11 px-3.5 rounded-2xl bg-surface border border-hairline text-ink text-xs font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4 shrink-0 text-muted" aria-hidden="true" />
          <span>Requests</span>
        </button>
      </div>

      {/* Desktop Page Header */}
      <div className="hidden lg:block">
        <PageHeader
          title="Discover"
          description="Browse everyone in DuetBooth — see who is online now, explore shared interests, and start a duet."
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
      </div>

      {/* Search & Filters Surface */}
      <Surface padding="md" className="space-y-3.5 rounded-2xl">
        {/* Directory Scope + Sort Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-hairline">
          <div
            role="tablist"
            aria-label="Filter members by presence or connection"
            className="flex flex-wrap items-center gap-1.5"
          >
            {SCOPE_OPTIONS.map((opt) => {
              const active = scope === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setScope(opt.id)}
                  className={
                    active
                      ? 'px-3 py-1.5 rounded-lg bg-ink text-canvas text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5'
                      : 'px-3 py-1.5 rounded-lg bg-canvas border border-hairline text-ink-secondary hover:text-ink hover:border-hairline-strong text-xs font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5'
                  }
                >
                  {opt.id === 'online' ? (
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"
                    />
                  ) : null}
                  <span>{opt.label}</span>
                  {opt.id === 'online' && totalOnline > 0 ? (
                    <span className="font-mono text-[11px] opacity-80">{totalOnline}</span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="discover-sort" className="text-xs text-muted whitespace-nowrap">
              Sort
            </label>
            <select
              id="discover-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as DiscoverySort)}
              className="min-h-9 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-canvas text-ink border border-hairline-strong hover:border-muted focus:border-cobalt transition-colors cursor-pointer"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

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
              placeholder="Search name, @handle, bio, or interest..."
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
            <Button
              variant="ghost"
              size="sm"
              loading={refreshing}
              aria-label="Refresh discovery list"
              icon={<RefreshCw className="w-4 h-4" />}
              onClick={() => {
                invalidateQueryPrefix('/api/discover');
                void fetchDiscovery(null, { force: true, manualRefresh: true });
              }}
            >
              Refresh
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

      {/* Result Count Bar (Clean Unboxed Typographic Metadata) */}
      {!loading && !error && (totalMatching > 0 || totalAppMembers > 0) ? (
        <p className="text-xs text-muted">
          Showing {items.length} of {totalMatching}{' '}
          {totalMatching === 1 ? 'person' : 'people'}
          {totalAppMembers > totalMatching ? ` · ${totalAppMembers} in DuetBooth` : ''}
          {totalOnline > 0 ? ` · ${totalOnline} online now` : ''}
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
                        onMouseEnter={() => prefetchProfile(card.profile.username)}
                        onFocus={() => prefetchProfile(card.profile.username)}
                        onClick={() => navigate(buildUserProfilePath(card.profile.username))}
                        aria-label={`Open ${card.profile.displayName}'s profile`}
                        className="flex items-center gap-3 min-w-0 text-left group cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
                      >
                        <div className="relative shrink-0">
                          <ProfileAvatar
                            displayName={card.profile.displayName}
                            avatarUrl={card.profile.avatarUrl}
                          />
                          {card.isOnlineNow ? (
                            <span
                              title="Online now"
                              aria-label="Online now"
                              className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-surface"
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          <h2 className="font-display text-base font-semibold text-ink truncate group-hover:underline">
                            {card.profile.displayName}
                          </h2>
                          <p className="text-xs font-mono text-muted truncate">
                            @{card.profile.username}
                            {card.isOnlineNow
                              ? ' · Online now'
                              : availability
                                ? ` · ${availability}`
                                : ''}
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

                    {/* Shared & Profile Interests (Clean Unboxed Typographic Metadata) */}
                    <p className="text-xs text-muted leading-relaxed truncate">
                      {card.profile.interests.length > 0 ? (
                        card.profile.interests.slice(0, 4).map((interest, index) => {
                          const isShared = sharedIds.has(interest.id);
                          return (
                            <span key={interest.id}>
                              {index > 0 ? (
                                <span aria-hidden="true" className="mx-1.5 text-hairline-strong">
                                  ·
                                </span>
                              ) : null}
                              <span className={isShared ? 'text-ink font-medium' : 'text-muted'}>
                                {interest.label}
                              </span>
                            </span>
                          );
                        })
                      ) : (
                        <span>Studio member</span>
                      )}
                      {card.profile.interests.length > 4 ? (
                        <span className="font-mono text-muted pl-1.5">
                          +{card.profile.interests.length - 4}
                        </span>
                      ) : null}
                    </p>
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
                        <>
                          <Button
                            size="sm"
                            variant="primary"
                            icon={<Camera className="w-3.5 h-3.5" />}
                            onClick={() =>
                              setInviteTarget({
                                username: card.profile.username,
                                displayName: card.profile.displayName,
                              })
                            }
                          >
                            Duet
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            loading={busyId === `msg:${card.userId}`}
                            icon={<MessageCircle className="w-3.5 h-3.5" />}
                            onClick={() =>
                              void handleQuickMessage(card.userId, card.profile.username)
                            }
                          >
                            Message
                          </Button>
                        </>
                      ) : card.canInviteToSession ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={<Camera className="w-3.5 h-3.5" />}
                          onClick={() =>
                            setInviteTarget({
                              username: card.profile.username,
                              displayName: card.profile.displayName,
                            })
                          }
                        >
                          Duet
                        </Button>
                      ) : null}

                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`View profile of ${card.profile.displayName}`}
                        onMouseEnter={() => prefetchProfile(card.profile.username)}
                        onFocus={() => prefetchProfile(card.profile.username)}
                        onClick={() => navigate(buildUserProfilePath(card.profile.username))}
                      >
                        Profile
                      </Button>
                    </div>

                    <div className="flex items-center justify-between text-xs text-muted">
                      <span className="truncate inline-flex items-center gap-1.5">
                        {card.relationship === 'connected' ? (
                          <span className="inline-flex items-center gap-1 text-consent font-medium">
                            <UserCheck className="w-3 h-3" aria-hidden="true" />
                            Connected ·
                          </span>
                        ) : null}
                        <span>
                          {card.profile.preferredBoothModes.length > 0
                            ? BOOTH_MODE_LABELS[
                                card.profile.preferredBoothModes[0] as BoothModeId
                              ] ?? card.profile.preferredBoothModes[0]
                            : 'Studio member'}
                        </span>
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
            <div ref={loadMoreSentinelRef} className="flex justify-center pt-2">
              <Button
                variant="secondary"
                loading={loadingMore}
                onClick={() => void fetchDiscovery(nextCursor)}
              >
                Load More Profiles ({totalMatching - items.length} remaining)
              </Button>
            </div>
          ) : null}
        </>
      )}

      {/* Request, Invite, Block & Report Modals */}
      <SendRequestModal
        open={Boolean(connectTarget)}
        targetUsername={connectTarget?.username ?? null}
        targetDisplayName={connectTarget?.displayName ?? ''}
        onClose={() => setConnectTarget(null)}
        onCompleted={() => {
          invalidateDiscoveryCaches();
          void fetchDiscovery(null, { force: true });
        }}
      />

      <SessionInviteModal
        open={Boolean(inviteTarget)}
        targetUsername={inviteTarget?.username ?? null}
        targetDisplayName={inviteTarget?.displayName ?? ''}
        onClose={() => setInviteTarget(null)}
      />

      <BlockUserModal
        open={Boolean(blockTarget)}
        targetUsername={blockTarget?.username ?? null}
        targetDisplayName={blockTarget?.displayName ?? ''}
        onClose={() => setBlockTarget(null)}
        onBlocked={() => {
          invalidateDiscoveryCaches();
          void fetchDiscovery(null, { force: true });
        }}
      />

      <ReportUserModal
        open={Boolean(reportTarget)}
        targetUsername={reportTarget?.username ?? null}
        targetDisplayName={reportTarget?.displayName ?? ''}
        onClose={() => setReportTarget(null)}
        onSubmitted={(blocked) => {
          if (blocked) {
            invalidateDiscoveryCaches();
            void fetchDiscovery(null, { force: true });
          }
        }}
      />
    </div>
  );
}
