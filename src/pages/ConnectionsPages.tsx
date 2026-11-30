import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Ban,
  Check,
  Flag,
  MessageCircle,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  UserMinus,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import { PageHeader, type SubNavLink } from '../components/layout/PageHeader';
import { EmptyState } from '../components/ui/EmptyState';
import { Surface } from '../components/ui/Surface';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Select';
import { Tabs, type TabItem } from '../components/ui/Tabs';
import { Modal } from '../components/ui/Modal';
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
  formatAvailabilityLabel,
} from '../components/social/ProfileDetailModal';
import type {
  ConnectionRequestData,
  EstablishedConnectionData,
} from '../components/social/types';
import { SessionInviteModal } from '../components/session/SessionInviteModal';
import { buildUserProfilePath } from '../lib/profile-view';
import {
  fetchCachedQuery,
  getCachedQuery,
  invalidateQueryPrefix,
} from '../lib/query-cache';

interface ConnectionsResponse {
  connections: EstablishedConnectionData[];
  totalCount: number;
  favoriteCount: number;
}

interface ConnectionRequestsResponse {
  incoming: ConnectionRequestData[];
  outgoing: ConnectionRequestData[];
  counts: { incomingPending: number; outgoingPending: number };
}

function useConnectionsSubNav(active: 'connections' | 'requests' | 'session'): readonly SubNavLink[] {
  return [
    { label: 'Connections', to: '/connections', active: active === 'connections' },
    { label: 'Connection Requests', to: '/connections/requests', active: active === 'requests' },
    { label: 'Session Lobby', to: '/session/preview', active: active === 'session' },
  ];
}

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

type ConnectionFilterTab = 'all' | 'favorites';

export function ConnectionsPage() {
  const { navigate } = useRouter();
  const { pushToast } = useToast();
  const { firebaseUser, apiFetch } = useAuth();
  const uid = firebaseUser?.uid ?? null;
  const subNav = useConnectionsSubNav('connections');

  const initialConns = getCachedQuery<ConnectionsResponse>(uid, '/api/connections?');
  const initialReqs = getCachedQuery<ConnectionRequestsResponse>(uid, '/api/connection-requests');

  const [tab, setTab] = useState<ConnectionFilterTab>('all');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [boothMode, setBoothMode] = useState('');
  const [intent, setIntent] = useState('');
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const [connections, setConnections] = useState<EstablishedConnectionData[]>(
    () => initialConns?.connections ?? []
  );
  const [totalCount, setTotalCount] = useState(() => initialConns?.totalCount ?? 0);
  const [favoriteCount, setFavoriteCount] = useState(() => initialConns?.favoriteCount ?? 0);
  const [incomingPendingCount, setIncomingPendingCount] = useState(
    () => initialReqs?.counts?.incomingPending ?? 0
  );
  const [loading, setLoading] = useState(() => !initialConns);
  const [error, setError] = useState('');
  const [favoriteBusyId, setFavoriteBusyId] = useState<string | null>(null);
  const [messageBusyUserId, setMessageBusyUserId] = useState<string | null>(null);
  const requestSeqRef = useRef(0);

  const [removeTarget, setRemoveTarget] = useState<EstablishedConnectionData | null>(null);
  const [removing, setRemoving] = useState(false);
  const [blockTarget, setBlockTarget] = useState<{
    username: string;
    displayName: string;
  } | null>(null);
  const [reportTarget, setReportTarget] = useState<{
    username: string;
    displayName: string;
  } | null>(null);
  const [inviteSessionTarget, setInviteSessionTarget] = useState<{
    username: string;
    displayName: string;
  } | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const invalidateSocialCaches = useCallback(() => {
    invalidateQueryPrefix('/api/connections');
    invalidateQueryPrefix('/api/connection-requests');
    invalidateQueryPrefix('/api/discover');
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

  const loadData = useCallback(
    async (options?: { force?: boolean }) => {
      const qs = new URLSearchParams();
      if (debouncedQuery) qs.set('q', debouncedQuery);
      if (tab === 'favorites') qs.set('favoriteOnly', 'true');
      if (boothMode) qs.set('boothMode', boothMode);
      if (intent) qs.set('intent', intent);

      const connUrl = `/api/connections?${qs.toString()}`;
      const reqUrl = '/api/connection-requests';
      const seq = ++requestSeqRef.current;

      const cachedConns = options?.force ? null : getCachedQuery<ConnectionsResponse>(uid, connUrl);
      const cachedReqs = options?.force ? null : getCachedQuery<ConnectionRequestsResponse>(uid, reqUrl);
      if (cachedConns) {
        setConnections(cachedConns.connections);
        setTotalCount(cachedConns.totalCount);
        setFavoriteCount(cachedConns.favoriteCount);
        if (cachedReqs?.counts) {
          setIncomingPendingCount(cachedReqs.counts.incomingPending);
        }
        setLoading(false);
      } else {
        setLoading(true);
      }
      setError('');

      try {
        const [connRes, reqRes] = await Promise.all([
          fetchCachedQuery<ConnectionsResponse>(
            uid,
            connUrl,
            () => apiFetch<ConnectionsResponse>(connUrl),
            { force: options?.force }
          ),
          fetchCachedQuery<ConnectionRequestsResponse>(
            uid,
            reqUrl,
            () => apiFetch<ConnectionRequestsResponse>(reqUrl),
            { force: options?.force }
          ),
        ]);
        if (seq !== requestSeqRef.current) return;

        setConnections(connRes.connections);
        setTotalCount(connRes.totalCount);
        setFavoriteCount(connRes.favoriteCount);
        setIncomingPendingCount(reqRes.counts.incomingPending);
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        if (!cachedConns) {
          setError(err instanceof Error ? err.message : 'Unable to load connections.');
        }
      } finally {
        if (seq === requestSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [apiFetch, debouncedQuery, tab, boothMode, intent, uid]
  );

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleToggleFavorite = async (conn: EstablishedConnectionData) => {
    setFavoriteBusyId(conn.connectionId);
    try {
      const nextFav = !conn.isFavorite;
      await apiFetch(`/api/connections/${encodeURIComponent(conn.connectionId)}/favorite`, {
        method: 'PATCH',
        body: JSON.stringify({ favorite: nextFav }),
      });
      invalidateSocialCaches();
      pushToast({
        tone: 'success',
        title: nextFav
          ? `Pinned ${conn.profile.displayName} to Favorites`
          : `Removed ${conn.profile.displayName} from Favorites`,
      });
      await loadData({ force: true });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not update favorite',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setFavoriteBusyId(null);
    }
  };

  const handleOpenMessage = async (conn: EstablishedConnectionData) => {
    setMessageBusyUserId(conn.otherUserId);
    try {
      const res = await apiFetch<{ conversation: { id: string } }>('/api/messages/conversations', {
        method: 'POST',
        body: JSON.stringify({ targetUserId: conn.otherUserId }),
      });
      navigate(`/messages/${res.conversation.id}`);
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not open conversation',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setMessageBusyUserId(null);
    }
  };

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      await apiFetch(`/api/connections/${encodeURIComponent(removeTarget.connectionId)}`, {
        method: 'DELETE',
      });
      invalidateSocialCaches();
      pushToast({
        tone: 'info',
        title: `Removed ${removeTarget.profile.displayName} from Connections`,
        description: 'Removing a connection does not alter your block list.',
      });
      setRemoveTarget(null);
      await loadData({ force: true });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not remove connection',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setRemoving(false);
    }
  };

  const filterTabs: readonly TabItem<ConnectionFilterTab>[] = [
    { id: 'all', label: `All (${totalCount})` },
    { id: 'favorites', label: `Favorites (${favoriteCount})` },
  ];

  const advancedFilterCount = Number(Boolean(boothMode)) + Number(Boolean(intent));
  const hasFilters = Boolean(debouncedQuery || tab === 'favorites' || boothMode || intent);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Connections"
        description="Your accepted connections. Start a live photobooth session anytime."
        subNav={subNav}
        action={
          <Button variant="secondary" onClick={() => navigate('/discover')}>
            Discover People
          </Button>
        }
      />

      {incomingPendingCount > 0 ? (
        <Alert
          tone="info"
          title={`${incomingPendingCount} incoming ${
            incomingPendingCount === 1 ? 'request' : 'requests'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>Review pending connection requests.</span>
            <Button
              size="sm"
              variant="primary"
              onClick={() => navigate('/connections/requests')}
            >
              Review Requests
            </Button>
          </div>
        </Alert>
      ) : null}

      {/* Search & Filter Controls */}
      <Surface padding="md" className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative flex-1">
            <label htmlFor="connections-search" className="sr-only">
              Search connections
            </label>
            <Search
              className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="connections-search"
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
            {hasFilters ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setSearchInput('');
                  setDebouncedQuery('');
                  setTab('all');
                  setBoothMode('');
                  setIntent('');
                }}
              >
                Clear
              </Button>
            ) : null}
          </div>
        </div>

        <Tabs
          items={filterTabs}
          activeId={tab}
          onChange={setTab}
          ariaLabel="Filter connections"
        />

        {showMoreFilters ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-hairline">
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
        ) : null}
      </Surface>

      {error ? (
        <Alert tone="danger" title="Unable to load connections">
          <div className="space-y-3">
            <p>{error}</p>
            <Button
              size="sm"
              variant="secondary"
              icon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={() => void loadData()}
            >
              Retry
            </Button>
          </div>
        </Alert>
      ) : null}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5" aria-busy="true">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Surface key={idx} padding="md" className="space-y-4">
              <div className="flex items-center gap-3">
                <Skeleton className="w-12 h-12 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
              <Skeleton className="h-8 w-full" />
            </Surface>
          ))}
        </div>
      ) : connections.length === 0 && !error ? (
        <EmptyState
          icon={<Users className="w-5 h-5" aria-hidden="true" />}
          title={
            hasFilters
              ? 'No connections match your filters'
              : 'No connections yet'
          }
          description={
            hasFilters
              ? 'Try clearing your search or switching back to All.'
              : 'People appear here once you both accept a connection request. Browse Discover to meet new people.'
          }
          action={
            hasFilters ? (
              <Button
                variant="primary"
                onClick={() => {
                  setSearchInput('');
                  setDebouncedQuery('');
                  setTab('all');
                  setBoothMode('');
                  setIntent('');
                }}
              >
                Show All Connections
              </Button>
            ) : (
              <Button variant="primary" onClick={() => navigate('/discover')}>
                Discover People
              </Button>
            )
          }
          secondaryAction={
            <Button variant="secondary" onClick={() => navigate('/connections/requests')}>
              View Requests
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {connections.map((conn) => {
            const availability = formatAvailabilityLabel(conn.profile.availabilityStatus);
            const sharedSet = new Set(conn.compatibility.sharedInterestIds);

            return (
              <Surface
                key={conn.connectionId}
                padding="md"
                className="flex flex-col justify-between gap-4"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onMouseEnter={() => prefetchProfile(conn.profile.username)}
                      onFocus={() => prefetchProfile(conn.profile.username)}
                      onClick={() => navigate(buildUserProfilePath(conn.profile.username))}
                      aria-label={`Open ${conn.profile.displayName}'s profile`}
                      className="flex items-center gap-3 min-w-0 text-left group cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
                    >
                      <ProfileAvatar
                        displayName={conn.profile.displayName}
                        avatarUrl={conn.profile.avatarUrl}
                      />
                      <div className="min-w-0">
                        <h2 className="font-display text-base font-semibold text-ink truncate group-hover:underline">
                          {conn.profile.displayName}
                        </h2>
                        <p className="text-xs font-mono text-muted truncate">
                          @{conn.profile.username}
                          {availability ? ` · ${availability}` : ''}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={favoriteBusyId === conn.connectionId}
                      aria-pressed={conn.isFavorite}
                      aria-label={
                        conn.isFavorite
                          ? `Remove ${conn.profile.displayName} from favorites`
                          : `Pin ${conn.profile.displayName} as favorite`
                      }
                      onClick={() => void handleToggleFavorite(conn)}
                      className={[
                        'inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-colors duration-150 cursor-pointer shrink-0',
                        conn.isFavorite
                          ? 'bg-subtle border-shutter text-shutter'
                          : 'bg-canvas border-hairline text-muted hover:text-ink hover:border-hairline-strong',
                      ].join(' ')}
                    >
                      <Star
                        className="w-4 h-4"
                        fill={conn.isFavorite ? 'currentColor' : 'none'}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <p className="text-sm text-muted leading-relaxed line-clamp-2">
                    {conn.profile.bio || 'No personal intro added yet.'}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary">
                    <span className="inline-flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-shutter" aria-hidden="true" />
                      {conn.compatibility.score}% match
                    </span>
                    <span className="text-muted">·</span>
                    <span className="text-muted">
                      Connected {formatShortDate(conn.connectedAt)}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {conn.profile.interests.slice(0, 3).map((item) => (
                      <span
                        key={item.id}
                        className={[
                          'px-2 py-0.5 rounded-md text-xs border',
                          sharedSet.has(item.id)
                            ? 'bg-subtle border-shutter text-ink font-medium'
                            : 'bg-canvas border-hairline text-muted',
                        ].join(' ')}
                      >
                        {item.label}
                      </span>
                    ))}
                    {conn.profile.interests.length > 3 ? (
                      <span className="text-xs font-mono text-muted self-center pl-1">
                        +{conn.profile.interests.length - 3}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="pt-3 border-t border-hairline flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="primary"
                      icon={<MessageCircle className="w-3.5 h-3.5" />}
                      loading={messageBusyUserId === conn.otherUserId}
                      onClick={() => void handleOpenMessage(conn)}
                    >
                      Message
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<Video className="w-3.5 h-3.5" />}
                      onClick={() =>
                        setInviteSessionTarget({
                          username: conn.profile.username,
                          displayName: conn.profile.displayName,
                        })
                      }
                    >
                      Start Session
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`View profile of ${conn.profile.displayName}`}
                      onMouseEnter={() => prefetchProfile(conn.profile.username)}
                      onFocus={() => prefetchProfile(conn.profile.username)}
                      onClick={() => navigate(buildUserProfilePath(conn.profile.username))}
                    >
                      View Profile
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<UserMinus className="w-3.5 h-3.5" />}
                      onClick={() => setRemoveTarget(conn)}
                    >
                      Remove
                    </Button>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-muted">
                    <button
                      type="button"
                      aria-label={`Report ${conn.profile.displayName}`}
                      onClick={() =>
                        setReportTarget({
                          username: conn.profile.username,
                          displayName: conn.profile.displayName,
                        })
                      }
                      className="hover:text-ink transition-colors cursor-pointer inline-flex items-center gap-1"
                    >
                      <Flag className="w-3 h-3" aria-hidden="true" />
                      <span>Report</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Block ${conn.profile.displayName}`}
                      onClick={() =>
                        setBlockTarget({
                          username: conn.profile.username,
                          displayName: conn.profile.displayName,
                        })
                      }
                      className="hover:text-danger transition-colors cursor-pointer inline-flex items-center gap-1"
                    >
                      <Ban className="w-3 h-3" aria-hidden="true" />
                      <span>Block</span>
                    </button>
                  </div>
                </div>
              </Surface>
            );
          })}
        </div>
      )}

      {/* Remove Connection Confirmation Modal */}
      <Modal
        open={Boolean(removeTarget)}
        onClose={() => {
          if (!removing) setRemoveTarget(null);
        }}
        title={`Remove ${removeTarget?.profile.displayName ?? 'connection'}?`}
        description="You will no longer appear in each other's Connections list."
        footer={
          <>
            <Button variant="ghost" disabled={removing} onClick={() => setRemoveTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" loading={removing} onClick={handleConfirmRemove}>
              Remove Connection
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-secondary">
          Removing a connection does not block or unblock either account. If you want to prevent
          future requests or visibility, use Block instead.
        </p>
      </Modal>

      <BlockUserModal
        open={Boolean(blockTarget)}
        targetUsername={blockTarget?.username ?? null}
        targetDisplayName={blockTarget?.displayName ?? ''}
        onClose={() => setBlockTarget(null)}
        onBlocked={() => {
          invalidateSocialCaches();
          void loadData({ force: true });
        }}
      />

      <ReportUserModal
        open={Boolean(reportTarget)}
        targetUsername={reportTarget?.username ?? null}
        targetDisplayName={reportTarget?.displayName ?? ''}
        onClose={() => setReportTarget(null)}
        onSubmitted={(blocked) => {
          if (blocked) {
            invalidateSocialCaches();
            void loadData({ force: true });
          }
        }}
      />

      <SessionInviteModal
        open={Boolean(inviteSessionTarget)}
        targetUsername={inviteSessionTarget?.username ?? null}
        targetDisplayName={inviteSessionTarget?.displayName ?? ''}
        onClose={() => setInviteSessionTarget(null)}
      />
    </div>
  );
}

type RequestQueueTab = 'incoming' | 'outgoing';

export function ConnectionRequestsPage() {
  const { navigate } = useRouter();
  const { pushToast } = useToast();
  const { firebaseUser, apiFetch } = useAuth();
  const uid = firebaseUser?.uid ?? null;
  const subNav = useConnectionsSubNav('requests');
  const initialCached = getCachedQuery<ConnectionRequestsResponse>(uid, '/api/connection-requests');

  const [tab, setTab] = useState<RequestQueueTab>('incoming');
  const [incoming, setIncoming] = useState<ConnectionRequestData[]>(
    () => initialCached?.incoming ?? []
  );
  const [outgoing, setOutgoing] = useState<ConnectionRequestData[]>(
    () => initialCached?.outgoing ?? []
  );
  const [loading, setLoading] = useState(() => !initialCached);
  const [error, setError] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const [blockTarget, setBlockTarget] = useState<{
    username: string;
    displayName: string;
  } | null>(null);
  const [reportTarget, setReportTarget] = useState<{
    username: string;
    displayName: string;
  } | null>(null);

  const invalidateSocialCaches = useCallback(() => {
    invalidateQueryPrefix('/api/connection-requests');
    invalidateQueryPrefix('/api/connections');
    invalidateQueryPrefix('/api/discover');
    invalidateQueryPrefix('/api/profiles/');
  }, []);

  const loadRequests = useCallback(
    async (options?: { force?: boolean }) => {
      const url = '/api/connection-requests';
      const cached = options?.force ? null : getCachedQuery<ConnectionRequestsResponse>(uid, url);
      if (cached) {
        setIncoming(cached.incoming);
        setOutgoing(cached.outgoing);
        setLoading(false);
      } else {
        setLoading(true);
      }
      setError('');
      try {
        const res = await fetchCachedQuery<ConnectionRequestsResponse>(
          uid,
          url,
          () => apiFetch<ConnectionRequestsResponse>(url),
          { force: options?.force }
        );
        setIncoming(res.incoming);
        setOutgoing(res.outgoing);
      } catch (err) {
        if (!cached) {
          setError(err instanceof Error ? err.message : 'Unable to load connection requests.');
        }
      } finally {
        setLoading(false);
      }
    },
    [apiFetch, uid]
  );

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const handleAction = async (
    req: ConnectionRequestData,
    action: 'accept' | 'decline' | 'cancel'
  ) => {
    const key = `${req.id}:${action}`;
    setBusyKey(key);
    try {
      await apiFetch(`/api/connection-requests/${encodeURIComponent(req.id)}/${action}`, {
        method: 'POST',
      });
      invalidateSocialCaches();
      pushToast({
        tone: action === 'accept' ? 'success' : 'info',
        title:
          action === 'accept'
            ? `Connected with ${req.profile.displayName}`
            : action === 'decline'
              ? `Declined request from ${req.profile.displayName}`
              : `Canceled request to ${req.profile.displayName}`,
        description:
          action === 'accept'
            ? 'You are now mutually connected and can view each other in Connections.'
            : undefined,
      });
      await loadRequests({ force: true });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not process request',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const queueTabs: readonly TabItem<RequestQueueTab>[] = [
    { id: 'incoming', label: `Incoming (${incoming.length})` },
    { id: 'outgoing', label: `Outgoing (${outgoing.length})` },
  ];

  const visibleList = tab === 'incoming' ? incoming : outgoing;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Connection Requests"
        description="Review incoming invites and track requests you've sent."
        subNav={subNav}
        action={
          <Button variant="secondary" onClick={() => navigate('/discover')}>
            Discover People
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          items={queueTabs}
          activeId={tab}
          onChange={setTab}
          ariaLabel="Switch incoming and outgoing connection requests"
        />
        <Button
          size="sm"
          variant="ghost"
          icon={<RefreshCw className="w-3.5 h-3.5" />}
          onClick={() => void loadRequests({ force: true })}
        >
          Refresh
        </Button>
      </div>

      {error ? (
        <Alert tone="danger" title="Could not load requests">
          {error}
        </Alert>
      ) : null}

      {loading ? (
        <div className="space-y-4" aria-busy="true">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Surface key={idx} padding="md" className="space-y-3">
              <Skeleton className="h-5 w-44" />
              <Skeleton className="h-4 w-full" />
            </Surface>
          ))}
        </div>
      ) : visibleList.length === 0 && !error ? (
        <EmptyState
          icon={<UserPlus className="w-5 h-5" aria-hidden="true" />}
          title={
            tab === 'incoming'
              ? 'No incoming requests'
              : 'No sent requests'
          }
          description={
            tab === 'incoming'
              ? 'When someone sends you a connection request, you can accept or decline it here.'
              : 'Requests you send from Discover will show up here until they respond.'
          }
          action={
            <Button variant="primary" onClick={() => navigate('/discover')}>
              Discover People
            </Button>
          }
          secondaryAction={
            <Button variant="secondary" onClick={() => navigate('/connections')}>
              My Connections
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {visibleList.map((req) => (
            <Surface key={req.id} padding="md" className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => navigate(buildUserProfilePath(req.profile.username))}
                    aria-label={`Open ${req.profile.displayName}'s profile`}
                    className="shrink-0 rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
                  >
                    <ProfileAvatar
                      displayName={req.profile.displayName}
                      avatarUrl={req.profile.avatarUrl}
                    />
                  </button>
                  <div className="min-w-0 space-y-1">
                    <button
                      type="button"
                      onClick={() => navigate(buildUserProfilePath(req.profile.username))}
                      className="flex flex-wrap items-baseline gap-x-2 text-left group cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
                    >
                      <h2 className="font-display text-base font-semibold text-ink group-hover:underline">
                        {req.profile.displayName}
                      </h2>
                      <span className="text-xs font-mono text-muted">@{req.profile.username}</span>
                    </button>
                    <p className="text-xs text-ink-secondary flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-shutter" aria-hidden="true" />
                        {req.compatibility.score}% match
                      </span>
                      {req.sharedInterests.length > 0 ? (
                        <>
                          <span className="text-muted">·</span>
                          <span>
                            Shared: {req.sharedInterests.slice(0, 3).map((i) => i.label).join(', ')}
                          </span>
                        </>
                      ) : null}
                    </p>
                    {req.note ? (
                      <p className="text-sm text-ink bg-subtle border border-hairline rounded-lg px-3 py-2 mt-2">
                        &ldquo;{req.note}&rdquo;
                      </p>
                    ) : null}
                    <p className="text-xs font-mono text-muted pt-1">
                      Sent {formatShortDate(req.createdAt)} · Expires {formatShortDate(req.expiresAt)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {tab === 'incoming' ? (
                    <>
                      <Button
                        size="sm"
                        variant="primary"
                        loading={busyKey === `${req.id}:accept`}
                        disabled={Boolean(busyKey)}
                        icon={<Check className="w-3.5 h-3.5" />}
                        onClick={() => void handleAction(req, 'accept')}
                      >
                        Accept
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        loading={busyKey === `${req.id}:decline`}
                        disabled={Boolean(busyKey)}
                        icon={<X className="w-3.5 h-3.5" />}
                        onClick={() => void handleAction(req, 'decline')}
                      >
                        Decline
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={busyKey === `${req.id}:cancel`}
                      disabled={Boolean(busyKey)}
                      icon={<X className="w-3.5 h-3.5" />}
                      onClick={() => void handleAction(req, 'cancel')}
                    >
                      Cancel Request
                    </Button>
                  )}

                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`View profile of ${req.profile.displayName}`}
                    onClick={() => navigate(buildUserProfilePath(req.profile.username))}
                  >
                    View Profile
                  </Button>
                </div>
              </div>

              <div className="pt-2.5 border-t border-hairline flex items-center justify-end gap-4 text-xs text-muted">
                <button
                  type="button"
                  onClick={() =>
                    setReportTarget({
                      username: req.profile.username,
                      displayName: req.profile.displayName,
                    })
                  }
                  className="hover:text-ink cursor-pointer inline-flex items-center gap-1"
                >
                  <Flag className="w-3 h-3" aria-hidden="true" />
                  <span>Report</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setBlockTarget({
                      username: req.profile.username,
                      displayName: req.profile.displayName,
                    })
                  }
                  className="hover:text-danger cursor-pointer inline-flex items-center gap-1"
                >
                  <Ban className="w-3 h-3" aria-hidden="true" />
                  <span>Block</span>
                </button>
              </div>
            </Surface>
          ))}
        </div>
      )}

      <BlockUserModal
        open={Boolean(blockTarget)}
        targetUsername={blockTarget?.username ?? null}
        targetDisplayName={blockTarget?.displayName ?? ''}
        onClose={() => setBlockTarget(null)}
        onBlocked={() => {
          invalidateSocialCaches();
          void loadRequests({ force: true });
        }}
      />

      <ReportUserModal
        open={Boolean(reportTarget)}
        targetUsername={reportTarget?.username ?? null}
        targetDisplayName={reportTarget?.displayName ?? ''}
        onClose={() => setReportTarget(null)}
        onSubmitted={(blocked) => {
          if (blocked) {
            invalidateSocialCaches();
            void loadRequests({ force: true });
          }
        }}
      />
    </div>
  );
}
