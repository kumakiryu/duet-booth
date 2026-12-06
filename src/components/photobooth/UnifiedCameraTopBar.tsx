import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Flag,
  FlipHorizontal2,
  Grid2x2,
  Info,
  LogOut,
  MessageCircle,
  Moon,
  MoreHorizontal,
  ShieldBan,
  Shuffle,
  Sun,
} from 'lucide-react';
import type { CameraDeviceInfo } from '../../lib/photobooth/camera-manager';

export interface UnifiedCameraTopBarProps {
  mode: 'solo' | 'dual';
  title: string;
  statusText: string;
  statusTone?: 'neutral' | 'success' | 'warning' | 'danger';
  isRandomMatch?: boolean;
  onBackOrLeave: () => void;
  backOrLeaveLabel?: string;
  leaveBusy?: boolean;
  /** Quick visual preferences */
  mirrored: boolean;
  onToggleMirror: () => void;
  showGuide: boolean;
  onToggleGuide: () => void;
  isDarkroom: boolean;
  onToggleTheme: () => void;
  /** Camera device selector (shown inside menu when devices exist) */
  devices?: readonly CameraDeviceInfo[];
  selectedDeviceId?: string | null;
  onSelectDevice?: (deviceId: string) => void;
  deviceSwitchDisabled?: boolean;
  /** Dual session actions */
  chatOpen?: boolean;
  unreadChatCount?: number;
  onToggleChat?: () => void;
  onNextMatch?: () => void;
  nextMatchBusy?: boolean;
  onReport?: () => void;
  onBlock?: () => void;
  onOpenConnectionInfo?: () => void;
}

const TONE_DOT: Record<'neutral' | 'success' | 'warning' | 'danger', string> = {
  neutral: 'bg-muted',
  success: 'bg-emerald-500',
  warning: 'bg-warning',
  danger: 'bg-danger',
};

/**
 * Compact, single-row top bar shared across Solo Photobooth, Together Booth, and Random Match.
 * Keeps navigation, session status, chat toggle, and safety actions immediately accessible
 * without consuming vertical camera space.
 */
export function UnifiedCameraTopBar({
  mode,
  title,
  statusText,
  statusTone = 'neutral',
  isRandomMatch = false,
  onBackOrLeave,
  backOrLeaveLabel,
  leaveBusy = false,
  mirrored,
  onToggleMirror,
  showGuide,
  onToggleGuide,
  isDarkroom,
  onToggleTheme,
  devices = [],
  selectedDeviceId,
  onSelectDevice,
  deviceSwitchDisabled = false,
  chatOpen = false,
  unreadChatCount = 0,
  onToggleChat,
  onNextMatch,
  nextMatchBusy = false,
  onReport,
  onBlock,
  onOpenConnectionInfo,
}: UnifiedCameraTopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  const leaveText = backOrLeaveLabel ?? (mode === 'dual' ? 'Leave Booth' : 'Back');

  return (
    <header
      className="shrink-0 h-11 flex items-center justify-between gap-2 px-1"
      data-testid="unified-camera-topbar"
    >
      {/* Left: Back / Leave + Title & concise status */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          disabled={leaveBusy}
          onClick={onBackOrLeave}
          aria-label={leaveText}
          data-testid="workspace-leave-btn"
          className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-xl bg-surface border border-hairline text-xs font-medium text-ink hover:border-hairline-strong transition-colors cursor-pointer shrink-0 disabled:opacity-50"
        >
          {mode === 'dual' ? (
            <LogOut className="w-3.5 h-3.5 text-danger" aria-hidden="true" />
          ) : (
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">{leaveText}</span>
        </button>

        <div className="min-w-0 leading-tight">
          <div className="flex items-center gap-1.5 min-w-0">
            <h1 className="font-display text-sm sm:text-base font-semibold text-ink truncate">
              {title}
            </h1>
            {isRandomMatch ? (
              <span className="hidden xs:inline-block text-[10px] font-medium text-shutter shrink-0">
                · Match
              </span>
            ) : null}
          </div>
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${TONE_DOT[statusTone]}`}
              aria-hidden="true"
            />
            <span
              className="text-[11px] text-muted truncate"
              data-testid="workspace-status-text"
            >
              {statusText}
            </span>
          </div>
        </div>
      </div>

      {/* Right: Compact quick actions + Safety/More menu */}
      <div className="flex items-center gap-1.5 shrink-0">
        {mode === 'dual' && isRandomMatch && onNextMatch ? (
          <button
            type="button"
            disabled={nextMatchBusy}
            onClick={onNextMatch}
            data-testid="workspace-next-match-btn"
            className="inline-flex items-center gap-1 h-9 px-2.5 rounded-xl bg-surface border border-hairline text-xs font-medium text-ink hover:border-hairline-strong transition-colors cursor-pointer disabled:opacity-50"
          >
            <Shuffle className="w-3.5 h-3.5 text-shutter" aria-hidden="true" />
            <span>Next</span>
          </button>
        ) : null}

        {mode === 'dual' && onToggleChat ? (
          <button
            type="button"
            aria-pressed={chatOpen}
            aria-label={chatOpen ? 'Close chat' : 'Open chat'}
            data-testid="workspace-chat-toggle-btn"
            onClick={onToggleChat}
            className={[
              'relative inline-flex items-center justify-center gap-1.5 h-9 px-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer',
              chatOpen
                ? 'bg-shutter text-shutter-ink border-shutter'
                : 'bg-surface text-ink border-hairline hover:border-hairline-strong',
            ].join(' ')}
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Chat</span>
            {!chatOpen && unreadChatCount > 0 ? (
              <span
                className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-shutter text-shutter-ink text-[10px] font-bold flex items-center justify-center"
                data-testid="workspace-chat-unread-badge"
              >
                {unreadChatCount > 9 ? '9+' : unreadChatCount}
              </span>
            ) : null}
          </button>
        ) : null}

        <button
          type="button"
          aria-pressed={mirrored}
          aria-label="Mirror camera"
          title="Mirror camera"
          onClick={onToggleMirror}
          className={[
            'hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-xl border transition-colors cursor-pointer',
            mirrored
              ? 'bg-subtle text-ink border-hairline-strong'
              : 'bg-surface text-muted border-hairline hover:text-ink',
          ].join(' ')}
        >
          <FlipHorizontal2 className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          aria-pressed={showGuide}
          aria-label="Toggle framing guide"
          title="Framing guide"
          onClick={onToggleGuide}
          className={[
            'hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-xl border transition-colors cursor-pointer',
            showGuide
              ? 'bg-subtle text-ink border-hairline-strong'
              : 'bg-surface text-muted border-hairline hover:text-ink',
          ].join(' ')}
        >
          <Grid2x2 className="w-4 h-4" aria-hidden="true" />
        </button>

        {/* Safety & Booth Options Menu */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label="Booth and safety menu"
            data-testid="workspace-menu-btn"
            onClick={() => setMenuOpen((v) => !v)}
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-surface border border-hairline text-ink hover:border-hairline-strong transition-colors cursor-pointer"
          >
            <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
          </button>

          {menuOpen ? (
            <div
              role="menu"
              data-testid="workspace-menu-popover"
              className="absolute right-0 mt-1.5 w-60 rounded-2xl bg-surface border border-hairline shadow-xl p-1.5 z-50 space-y-1"
            >
              {/* Camera Device Switcher (when > 1 camera exists) */}
              {devices.length > 1 && onSelectDevice ? (
                <div className="px-2 py-1.5 border-b border-hairline">
                  <label
                    htmlFor="workspace-camera-select"
                    className="flex items-center gap-1.5 text-[11px] font-medium text-muted mb-1"
                  >
                    <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Camera</span>
                  </label>
                  <select
                    id="workspace-camera-select"
                    value={selectedDeviceId ?? ''}
                    disabled={deviceSwitchDisabled}
                    onChange={(e) => {
                      onSelectDevice(e.target.value);
                      setMenuOpen(false);
                    }}
                    className="w-full h-8 rounded-lg bg-canvas border border-hairline px-2 text-xs text-ink"
                  >
                    {devices.map((dev) => (
                      <option key={dev.deviceId} value={dev.deviceId}>
                        {dev.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onToggleMirror();
                  setMenuOpen(false);
                }}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-ink hover:bg-subtle transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <FlipHorizontal2 className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
                  Mirror camera
                </span>
                <span className="text-[11px] text-muted">{mirrored ? 'On' : 'Off'}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onToggleGuide();
                  setMenuOpen(false);
                }}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-ink hover:bg-subtle transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Grid2x2 className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
                  Framing guide
                </span>
                <span className="text-[11px] text-muted">{showGuide ? 'On' : 'Off'}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onToggleTheme();
                  setMenuOpen(false);
                }}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-ink hover:bg-subtle transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  {isDarkroom ? (
                    <Sun className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
                  ) : (
                    <Moon className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
                  )}
                  {isDarkroom ? 'Light studio' : 'Darkroom mode'}
                </span>
              </button>

              {mode === 'dual' && onOpenConnectionInfo ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onOpenConnectionInfo();
                    setMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-ink hover:bg-subtle transition-colors cursor-pointer"
                >
                  <Info className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
                  Connection status
                </button>
              ) : null}

              {mode === 'dual' && (onReport || onBlock) ? (
                <div className="pt-1 mt-1 border-t border-hairline space-y-0.5">
                  {onReport ? (
                    <button
                      type="button"
                      role="menuitem"
                      data-testid="workspace-menu-report-btn"
                      onClick={() => {
                        setMenuOpen(false);
                        onReport();
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-ink hover:bg-subtle transition-colors cursor-pointer"
                    >
                      <Flag className="w-3.5 h-3.5 text-warning" aria-hidden="true" />
                      Report user
                    </button>
                  ) : null}
                  {onBlock ? (
                    <button
                      type="button"
                      role="menuitem"
                      data-testid="workspace-menu-block-btn"
                      onClick={() => {
                        setMenuOpen(false);
                        onBlock();
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-danger hover:bg-subtle transition-colors cursor-pointer"
                    >
                      <ShieldBan className="w-3.5 h-3.5" aria-hidden="true" />
                      Block user
                    </button>
                  ) : null}
                </div>
              ) : null}

              {mode === 'dual' ? (
                <div className="pt-1 mt-1 border-t border-hairline">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onBackOrLeave();
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-danger hover:bg-subtle transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    Leave Booth
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
