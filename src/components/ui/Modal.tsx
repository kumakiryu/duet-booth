import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

let activeModalScrollLocks = 0;
let savedBodyOverflow: string | null = null;

function acquireBodyScrollLock() {
  if (activeModalScrollLocks === 0) {
    savedBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  activeModalScrollLocks += 1;
}

function releaseBodyScrollLock() {
  activeModalScrollLocks = Math.max(0, activeModalScrollLocks - 1);
  if (activeModalScrollLocks === 0) {
    document.body.style.overflow = savedBodyOverflow ?? '';
    savedBodyOverflow = null;
  }
}

export function Modal({ open, onClose, title, description, children, footer }: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;

    if (dialogRef.current && !dialogRef.current.contains(document.activeElement)) {
      const firstInput = dialogRef.current.querySelector<HTMLElement>(
        'textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled])'
      );
      if (firstInput && firstInput.offsetParent !== null) {
        firstInput.focus();
      } else {
        closeButtonRef.current?.focus();
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey) {
          if (document.activeElement === first || !dialogRef.current.contains(document.activeElement)) {
            event.preventDefault();
            last.focus();
          }
        } else if (
          document.activeElement === last ||
          !dialogRef.current.contains(document.activeElement)
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    acquireBodyScrollLock();

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      releaseBodyScrollLock();
      if (previousFocus && document.contains(previousFocus)) {
        previousFocus.focus?.();
      }
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl bg-surface border border-hairline shadow-overlay overflow-hidden"
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-hairline shrink-0">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-semibold text-ink tracking-tight">
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="text-sm text-muted mt-1 leading-relaxed">
                {description}
              </p>
            ) : null}
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-muted hover:text-ink hover:bg-subtle transition-colors duration-150 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="px-6 py-5 text-sm text-ink-secondary leading-relaxed overflow-y-auto">
          {children}
        </div>

        {footer ? (
          <div className="flex items-center justify-end gap-3 px-6 py-4 bg-subtle/60 border-t border-hairline shrink-0">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
