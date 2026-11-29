import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, CheckCircle2, Loader2, Lock, Save } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { Surface } from '../components/ui/Surface';
import { Button } from '../components/ui/Button';
import { Input, Textarea } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Alert } from '../components/ui/Alert';
import { useToast } from '../components/ui/Toast';
import { useRouter } from '../router/RouterProvider';
import { resolveApiUrl } from '../lib/runtime-config';
import {
  BOOTH_MODE_LABELS,
  CONNECTION_INTENT_LABELS,
  useAuth,
  type AccountBundle,
  type InterestCatalogItem,
} from '../auth/AuthProvider';
import {
  MAX_INTERESTS,
  MIN_INTERESTS,
  VALID_AVAILABILITY_STATUSES,
  VALID_BOOTH_MODES,
  VALID_CONNECTION_INTENTS,
  validateAvatarUrl,
  validateBio,
  validateDisplayName,
  validateUsername,
  type AvailabilityStatus,
  type BoothModeId,
  type ConnectionIntent,
} from '../lib/validation';

const AVAILABILITY_LABELS: Record<AvailabilityStatus, string> = {
  online: 'Online',
  in_booth: 'In Photobooth',
  away: 'Away',
  offline: 'Appear Offline',
};

export function ProfilePage() {
  const { navigate } = useRouter();
  const { pushToast } = useToast();
  const { accountBundle, apiFetch, setAccountBundle } = useAuth();

  const profile = accountBundle?.profile;

  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [username, setUsername] = useState(profile?.username ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatarUrl ?? '');
  const [connectionIntent, setConnectionIntent] = useState<ConnectionIntent>(
    (profile?.connectionIntent as ConnectionIntent) ?? 'creative_hangout'
  );
  const [availabilityStatus, setAvailabilityStatus] = useState<AvailabilityStatus>(
    (profile?.availabilityStatus as AvailabilityStatus) ?? 'online'
  );
  const [preferredBoothModes, setPreferredBoothModes] = useState<BoothModeId[]>(
    (profile?.preferredBoothModes as BoothModeId[]) ?? []
  );

  const [usernameStatus, setUsernameStatus] = useState<{
    state: 'idle' | 'checking' | 'available' | 'unavailable';
    message?: string;
  }>({ state: 'idle' });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');

  // Interests editor state
  const [catalog, setCatalog] = useState<InterestCatalogItem[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [selectedInterestIds, setSelectedInterestIds] = useState<string[]>(
    accountBundle?.interests.map((i) => i.id) ?? []
  );
  const [interestsSaving, setInterestsSaving] = useState(false);
  const [interestsError, setInterestsError] = useState('');

  // Sync local form state when accountBundle loads/updates
  useEffect(() => {
    if (!accountBundle?.profile) return;
    setDisplayName(accountBundle.profile.displayName);
    setUsername(accountBundle.profile.username);
    setBio(accountBundle.profile.bio);
    setAvatarUrl(accountBundle.profile.avatarUrl ?? '');
    setConnectionIntent(accountBundle.profile.connectionIntent as ConnectionIntent);
    setAvailabilityStatus(accountBundle.profile.availabilityStatus as AvailabilityStatus);
    setPreferredBoothModes(accountBundle.profile.preferredBoothModes as BoothModeId[]);
    setSelectedInterestIds(accountBundle.interests.map((i) => i.id));
  }, [accountBundle]);

  // Load curated interests catalog
  useEffect(() => {
    let active = true;
    setCatalogLoading(true);
    fetch(resolveApiUrl('/api/interests'))
      .then(async (res) => {
        if (!res.ok) throw new Error('Unable to load interests.');
        const data = (await res.json()) as { interests: InterestCatalogItem[] };
        if (active) setCatalog(data.interests ?? []);
      })
      .catch(() => {
        if (active) setInterestsError('Unable to load interest catalog right now.');
      })
      .finally(() => {
        if (active) setCatalogLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Debounced live username availability check when username changes from current value
  useEffect(() => {
    if (!profile) return;
    const normalized = username.trim().toLowerCase().replace(/^@+/, '');
    if (!normalized || normalized === profile.username) {
      setUsernameStatus({ state: 'idle' });
      return;
    }

    const localCheck = validateUsername(normalized);
    if (!localCheck.valid) {
      setUsernameStatus({ state: 'unavailable', message: localCheck.error });
      return;
    }

    let cancelled = false;
    setUsernameStatus({ state: 'checking', message: 'Checking handle availability...' });
    const timer = window.setTimeout(async () => {
      try {
        const res = await apiFetch<{ available: boolean; normalized: string; reason?: string }>(
          `/api/usernames/check?username=${encodeURIComponent(localCheck.normalized)}`
        );
        if (cancelled) return;
        setUsernameStatus(
          res.available
            ? { state: 'available', message: `@${res.normalized} is available.` }
            : { state: 'unavailable', message: res.reason ?? 'Username is already taken.' }
        );
      } catch {
        if (!cancelled) setUsernameStatus({ state: 'idle' });
      }
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [username, profile, apiFetch]);

  const groupedInterests = useMemo(() => {
    const map = new Map<string, InterestCatalogItem[]>();
    for (const item of catalog) {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    }
    return Array.from(map.entries());
  }, [catalog]);

  const toggleBoothMode = (mode: BoothModeId) => {
    setPreferredBoothModes((prev) => {
      if (prev.includes(mode)) return prev.filter((m) => m !== mode);
      if (prev.length >= 4) return prev;
      return [...prev, mode];
    });
  };

  const toggleInterest = (id: string) => {
    setSelectedInterestIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= MAX_INTERESTS) return prev;
      return [...prev, id];
    });
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileError('');

    const nameCheck = validateDisplayName(displayName);
    if (!nameCheck.valid) {
      setProfileError(nameCheck.error ?? 'Invalid display name.');
      return;
    }
    const userCheck = validateUsername(username);
    if (!userCheck.valid) {
      setProfileError(userCheck.error ?? 'Invalid username.');
      return;
    }
    if (usernameStatus.state === 'unavailable') {
      setProfileError(usernameStatus.message ?? 'Choose an available username.');
      return;
    }
    const bioCheck = validateBio(bio);
    if (!bioCheck.valid) {
      setProfileError(bioCheck.error ?? 'Invalid bio.');
      return;
    }
    const avatarCheck = validateAvatarUrl(avatarUrl);
    if (!avatarCheck.valid) {
      setProfileError(avatarCheck.error ?? 'Invalid avatar URL.');
      return;
    }

    setProfileSaving(true);
    try {
      const updated = await apiFetch<AccountBundle>('/api/me/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          displayName: nameCheck.value,
          username: userCheck.normalized,
          bio: bioCheck.value,
          avatarUrl: avatarCheck.value,
          connectionIntent,
          availabilityStatus,
          preferredBoothModes,
        }),
      });
      setAccountBundle(updated);
      pushToast({
        tone: 'success',
        title: 'Profile updated',
        description: `Saved changes for @${updated.profile?.username ?? userCheck.normalized}.`,
      });
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleSaveInterests = async () => {
    setInterestsError('');
    if (selectedInterestIds.length < MIN_INTERESTS || selectedInterestIds.length > MAX_INTERESTS) {
      setInterestsError(`Select between ${MIN_INTERESTS} and ${MAX_INTERESTS} interests.`);
      return;
    }

    setInterestsSaving(true);
    try {
      const updated = await apiFetch<AccountBundle>('/api/me/interests', {
        method: 'PUT',
        body: JSON.stringify({ interestIds: selectedInterestIds }),
      });
      setAccountBundle(updated);
      pushToast({
        tone: 'success',
        title: 'Interests saved',
        description: `${updated.interests.length} shared sparks updated in Cloud SQL.`,
      });
    } catch (err) {
      setInterestsError(err instanceof Error ? err.message : 'Unable to save interests.');
    } finally {
      setInterestsSaving(false);
    }
  };

  const initials = (profile?.displayName ?? accountBundle?.account.email ?? 'DB')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="space-y-8">
      <PageHeader
        kicker="Public Identity · Strict PII Separation"
        title="Profile"
        description="Customize how eligible 18+ connections see you—display name, @username, avatar, personal intro, interests, and booth preferences."
        action={
          <Button variant="secondary" onClick={() => navigate('/settings/privacy')}>
            Privacy Controls
          </Button>
        }
      />

      {/* Profile Identity Header Summary */}
      <Surface padding="md" className="flex flex-col sm:flex-row sm:items-center gap-5">
        {avatarUrl && avatarUrl.startsWith('https://') ? (
          <img
            src={avatarUrl}
            alt={displayName || 'Profile avatar'}
            className="w-16 h-16 rounded-2xl object-cover border border-hairline shrink-0"
          />
        ) : (
          <div className="w-16 h-16 rounded-2xl bg-subtle border border-hairline flex items-center justify-center font-display text-lg font-semibold text-ink shrink-0">
            {initials || 'DB'}
          </div>
        )}
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <h2 className="font-display text-xl font-semibold text-ink truncate">
              {profile?.displayName ?? 'Member'}
            </h2>
            <span className="text-sm font-mono text-muted">@{profile?.username ?? ''}</span>
          </div>
          <p className="text-sm text-muted">
            {profile?.bio || 'Add a short personal introduction so compatible members know your vibe.'}
          </p>
          <p className="text-xs font-mono text-muted pt-1">
            18+ Verified · {accountBundle?.interests.length ?? 0} Interests · Visibility:{' '}
            {accountBundle?.privacy.profileVisibility.replace(/_/g, ' ')}
          </p>
        </div>
      </Surface>

      {/* Public Profile Form */}
      <Surface padding="md" className="space-y-6">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold text-ink">Public Profile Details</h2>
          <p className="text-sm text-muted">
            Persisted to PostgreSQL. Only eligible 18+ viewers permitted by your privacy policy can
            see these fields.
          </p>
        </div>

        <form onSubmit={handleSaveProfile} noValidate className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Display name"
              type="text"
              maxLength={50}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
            <div className="space-y-1">
              <Input
                label="Username"
                type="text"
                maxLength={24}
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/^@+/, ''))}
                helperText="Unique handle (3–24 lowercase letters, numbers, underscores)."
              />
              {usernameStatus.state === 'checking' ? (
                <p className="text-xs text-muted flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>{usernameStatus.message}</span>
                </p>
              ) : null}
              {usernameStatus.state === 'available' ? (
                <p className="text-xs text-consent flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{usernameStatus.message}</span>
                </p>
              ) : null}
              {usernameStatus.state === 'unavailable' ? (
                <p role="alert" className="text-xs text-danger">
                  {usernameStatus.message}
                </p>
              ) : null}
            </div>
          </div>

          <Input
            label="Profile picture URL (optional)"
            type="url"
            placeholder="https://images.example.com/portrait.jpg"
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            helperText="Must be a valid https:// image URL."
          />

          <Textarea
            label="Personal introduction"
            maxLength={280}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            helperText={`${bio.trim().length} / 280 characters`}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
              label="Connection intent"
              value={connectionIntent}
              onChange={(e) => setConnectionIntent(e.target.value as ConnectionIntent)}
              options={VALID_CONNECTION_INTENTS.map((intent) => ({
                value: intent,
                label: CONNECTION_INTENT_LABELS[intent],
              }))}
            />
            <Select
              label="Availability status"
              value={availabilityStatus}
              onChange={(e) => setAvailabilityStatus(e.target.value as AvailabilityStatus)}
              options={VALID_AVAILABILITY_STATUSES.map((status) => ({
                value: status,
                label: AVAILABILITY_LABELS[status],
              }))}
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-ink">
              Preferred photobooth layouts{' '}
              <span className="text-xs font-normal text-muted">
                ({preferredBoothModes.length} / 4 selected)
              </span>
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {VALID_BOOTH_MODES.map((mode) => {
                const selected = preferredBoothModes.includes(mode);
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleBoothMode(mode)}
                    className={[
                      'px-3 py-2 rounded-lg text-left text-xs font-medium border transition-colors duration-150 cursor-pointer flex items-center justify-between gap-2',
                      selected
                        ? 'bg-subtle border-shutter text-ink'
                        : 'bg-canvas border-hairline text-muted hover:text-ink hover:border-hairline-strong',
                    ].join(' ')}
                  >
                    <span className="truncate">{BOOTH_MODE_LABELS[mode]}</span>
                    {selected ? <Check className="w-3.5 h-3.5 text-shutter shrink-0" /> : null}
                  </button>
                );
              })}
            </div>
          </div>

          {profileError ? (
            <Alert tone="danger" title="Could not save profile">
              {profileError}
            </Alert>
          ) : null}

          <div className="flex justify-end">
            <Button
              type="submit"
              variant="primary"
              loading={profileSaving}
              icon={<Save className="w-4 h-4" />}
            >
              Save Profile Changes
            </Button>
          </div>
        </form>
      </Surface>

      {/* Interests Editor */}
      <Surface padding="md" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-ink">Interests &amp; Hobbies</h2>
            <p className="text-sm text-muted">
              Choose {MIN_INTERESTS} to {MAX_INTERESTS} sparks that power transparent compatibility
              matching.
            </p>
          </div>
          <span className="text-xs font-mono text-muted">
            {selectedInterestIds.length} / {MAX_INTERESTS} selected
          </span>
        </div>

        {catalogLoading ? (
          <div className="py-6 flex items-center gap-2 text-sm text-muted">
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>Loading interest catalog...</span>
          </div>
        ) : (
          <div className="space-y-4">
            {groupedInterests.map(([category, items]) => (
              <div key={category} className="space-y-2">
                <p className="text-xs font-mono uppercase tracking-wide text-muted">{category}</p>
                <div className="flex flex-wrap gap-2">
                  {items.map((item) => {
                    const selected = selectedInterestIds.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleInterest(item.id)}
                        className={[
                          'px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors duration-150 cursor-pointer inline-flex items-center gap-1.5',
                          selected
                            ? 'bg-shutter text-shutter-ink border-transparent'
                            : 'bg-canvas text-ink-secondary border-hairline-strong hover:border-ink',
                        ].join(' ')}
                      >
                        {selected ? <Check className="w-3 h-3 shrink-0" /> : null}
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {interestsError ? (
          <Alert tone="danger" title="Interest selection issue">
            {interestsError}
          </Alert>
        ) : null}

        <div className="flex justify-end">
          <Button
            variant="primary"
            loading={interestsSaving}
            disabled={selectedInterestIds.length < MIN_INTERESTS}
            onClick={handleSaveInterests}
          >
            Save Interests
          </Button>
        </div>
      </Surface>

      {/* Private Account Boundary Card */}
      <Surface padding="md" className="space-y-2">
        <div className="flex items-center gap-2 text-ink">
          <Lock className="w-4 h-4 text-consent shrink-0" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold">
            Private Account Data (Never Exposed to Other Users)
          </h2>
        </div>
        <p className="text-sm text-muted leading-relaxed">
          Login email ({accountBundle?.account.email ?? 'private'}) · Date of birth (immutable
          server-side 18+ verification) · Firebase Auth UID · Blocked accounts list · Private
          gallery files.
        </p>
      </Surface>
    </div>
  );
}
