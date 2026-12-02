import { Grid3X3, Heart, User } from 'lucide-react';
import type { ProfileThemeDefinition } from '../../lib/profile-customization';
import type {
  OtherProfileTabId,
  OwnProfileTabId,
  ProfileTabId,
} from '../../lib/profile-layout-engine';

export interface ProfileTabsProps {
  isOwnProfile: boolean;
  activeTab: ProfileTabId;
  onTabChange: (tab: ProfileTabId) => void;
  sharedCount?: number;
  theme: ProfileThemeDefinition;
  isMobilePreview?: boolean;
}

/**
 * Shared Instagram-style hairline tab bar used identically in the saved profile
 * and the Profile Customization Studio live preview.
 */
export function ProfileTabs({
  isOwnProfile,
  activeTab,
  onTabChange,
  sharedCount = 0,
  theme,
  isMobilePreview = false,
}: ProfileTabsProps) {
  const tabs: Array<{ id: OwnProfileTabId | OtherProfileTabId; label: string; icon: typeof Grid3X3 }> =
    isOwnProfile
      ? [
          { id: 'strips', label: 'Strips', icon: Grid3X3 },
          { id: 'favorites', label: 'Favorites', icon: Heart },
          { id: 'about', label: 'About', icon: User },
        ]
      : [
          { id: 'shared', label: `Shared Strips (${sharedCount})`, icon: Grid3X3 },
          { id: 'about', label: 'About', icon: User },
        ];

  return (
    <div
      data-profile-tabs="true"
      className={isMobilePreview ? 'px-4' : 'px-5 sm:px-8'}
    >
      <div className="border-t" style={{ borderColor: theme.border }}>
        <div
          role="tablist"
          aria-label={isOwnProfile ? 'Profile sections' : 'Member profile sections'}
          className={[
            'flex items-center justify-center',
            isMobilePreview ? 'gap-6' : 'gap-7 sm:gap-12',
          ].join(' ')}
        >
          {tabs.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange(id)}
                style={{
                  borderTopColor: active ? theme.ink : 'transparent',
                  color: active ? theme.ink : theme.muted,
                }}
                className="inline-flex items-center gap-2 py-3 text-xs font-semibold tracking-wide border-t-2 -mt-px transition-colors cursor-pointer whitespace-nowrap hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt rounded-b"
              >
                <Icon
                  className="w-4 h-4 shrink-0"
                  style={{ color: active ? theme.accent : theme.muted }}
                  aria-hidden="true"
                />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
