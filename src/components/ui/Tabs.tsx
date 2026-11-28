export interface TabItem<T extends string = string> {
  id: T;
  label: string;
}

export interface TabsProps<T extends string = string> {
  items: readonly TabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  ariaLabel: string;
}

/**
 * Interactive segmented control using semantic button elements.
 */
export function Tabs<T extends string = string>({
  items,
  activeId,
  onChange,
  ariaLabel,
}: TabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex items-center gap-1 p-1 rounded-xl bg-subtle border border-hairline max-w-full overflow-x-auto"
    >
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(item.id)}
            className={[
              'min-h-9 px-3.5 py-1.5 text-sm font-medium rounded-lg whitespace-nowrap shrink-0',
              'transition-colors duration-150 cursor-pointer',
              isActive
                ? 'bg-surface text-ink shadow-xs'
                : 'text-muted hover:text-ink',
            ].join(' ')}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
