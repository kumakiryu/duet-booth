import type { ReactNode } from 'react';
import { X } from 'lucide-react';

export interface UnifiedCameraWorkspaceProps {
  topBar: ReactNode;
  stage: ReactNode;
  dock: ReactNode;
  /** When true, displays the post-capture review view instead of the live stage & dock. */
  showReview?: boolean;
  reviewContent?: ReactNode;
  /** Collapsible chat drawer (used in Together Booth & Random Match). */
  chatOpen?: boolean;
  onCloseChat?: () => void;
  chatContent?: ReactNode;
  /** Optional modals / dialogs rendered alongside the workspace */
  modals?: ReactNode;
  testId?: string;
}

/**
 * Shared viewport-filling camera workspace frame for Solo Photobooth, Together Booth,
 * and Random Match. Fits Top Bar + Live Camera Stage + Unified Control Dock cleanly within
 * mobile (360x740, 390x844) and desktop (1440x900) viewports without vertical page scrolling.
 */
export function UnifiedCameraWorkspace({
  topBar,
  stage,
  dock,
  showReview = false,
  reviewContent,
  chatOpen = false,
  onCloseChat,
  chatContent,
  modals,
  testId = 'unified-camera-workspace',
}: UnifiedCameraWorkspaceProps) {
  return (
    <div
      data-testid={testId}
      className={[
        'flex flex-col gap-1.5 sm:gap-2 min-h-0',
        showReview
          ? 'min-h-[calc(100dvh-4.5rem-env(safe-area-inset-bottom))] lg:min-h-[calc(100dvh-2rem)] pb-4'
          : 'h-[calc(100dvh-4.25rem-env(safe-area-inset-bottom))] lg:h-[calc(100dvh-1.5rem)] overflow-hidden',
      ].join(' ')}
    >
      {topBar}

      {showReview && reviewContent ? (
        <div className="flex-1 min-h-0 overflow-y-auto px-0.5 space-y-4">
          {reviewContent}
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex gap-2.5 relative">
          {/* Primary Camera Column (Stage + Unified Control Dock) */}
          <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 sm:gap-2">
            <div className="flex-1 min-h-0 flex flex-col">{stage}</div>
            {dock}
          </div>

          {/* Desktop Side Chat Drawer (non-intrusive, never shifts capture controls below fold) */}
          {chatOpen && chatContent ? (
            <aside
              aria-label="Session chat"
              data-testid="workspace-chat-drawer-desktop"
              className="hidden lg:flex w-80 xl:w-96 shrink-0 min-h-0 flex-col rounded-2xl bg-surface border border-hairline overflow-hidden"
            >
              <div className="shrink-0 flex items-center justify-between px-3 py-2 border-b border-hairline">
                <span className="font-display text-sm font-semibold text-ink">Chat</span>
                {onCloseChat ? (
                  <button
                    type="button"
                    aria-label="Close chat"
                    onClick={onCloseChat}
                    className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
              <div className="flex-1 min-h-0 overflow-hidden flex flex-col">{chatContent}</div>
            </aside>
          ) : null}
        </div>
      )}

      {/* Mobile / Tablet Chat Bottom Sheet */}
      {chatOpen && chatContent ? (
        <div
          className="lg:hidden fixed inset-0 z-40 flex flex-col justify-end bg-black/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Session chat"
          data-testid="workspace-chat-sheet-mobile"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseChat?.();
          }}
        >
          <div className="max-h-[72dvh] rounded-t-2xl bg-surface border-t border-hairline flex flex-col overflow-hidden pb-[calc(3.5rem+env(safe-area-inset-bottom))]">
            <div className="shrink-0 flex items-center justify-between px-3.5 py-2.5 border-b border-hairline">
              <span className="font-display text-sm font-semibold text-ink">Chat</span>
              {onCloseChat ? (
                <button
                  type="button"
                  aria-label="Close chat"
                  onClick={onCloseChat}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
            <div className="flex-1 min-h-0 overflow-hidden flex flex-col">{chatContent}</div>
          </div>
        </div>
      ) : null}

      {modals}
    </div>
  );
}
