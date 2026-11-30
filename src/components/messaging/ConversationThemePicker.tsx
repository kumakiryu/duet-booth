import { Check, Palette } from 'lucide-react';
import {
  CONVERSATION_THEME_LIST,
  type ConversationThemeId,
} from '../../lib/messaging';

export function ConversationThemePicker({
  activeTheme,
  busy,
  onSelect,
}: {
  activeTheme: ConversationThemeId;
  busy?: boolean;
  onSelect: (theme: ConversationThemeId) => void;
}) {
  return (
    <div
      className="p-3 rounded-2xl bg-surface border border-hairline shadow-overlay w-72 max-w-[calc(100vw-2rem)] space-y-2.5"
      role="region"
      aria-label="Conversation themes"
    >
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
          <Palette className="w-3.5 h-3.5 text-shutter" aria-hidden="true" />
          <span>Conversation Theme</span>
        </div>
        <span className="text-[11px] font-mono text-muted">6 styles</span>
      </div>

      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Select chat theme">
        {CONVERSATION_THEME_LIST.map((theme) => {
          const isSelected = theme.id === activeTheme;
          return (
            <button
              key={theme.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={busy}
              onClick={() => onSelect(theme.id)}
              className={[
                'group text-left p-2.5 rounded-xl border transition-all duration-150 cursor-pointer disabled:opacity-60',
                isSelected
                  ? 'border-shutter bg-subtle ring-1 ring-shutter/30'
                  : 'border-hairline bg-canvas hover:border-muted/50 hover:bg-subtle/60',
              ].join(' ')}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="inline-flex items-center gap-1" aria-hidden="true">
                  <span
                    className="w-4 h-4 rounded-full border border-black/15"
                    style={{ backgroundColor: theme.swatchSurface }}
                  />
                  <span
                    className="w-4 h-4 -ml-1.5 rounded-full border border-white/60 shadow-xs"
                    style={{ backgroundColor: theme.swatchBubble }}
                  />
                </span>
                {isSelected ? (
                  <Check className="w-3.5 h-3.5 text-shutter shrink-0" aria-hidden="true" />
                ) : null}
              </div>
              <p className="text-xs font-medium text-ink leading-tight truncate">{theme.label}</p>
            </button>
          );
        })}
      </div>
      <p className="px-1 text-[11px] text-muted leading-snug">
        Theme preference applies to your conversation view and syncs across your devices.
      </p>
    </div>
  );
}
