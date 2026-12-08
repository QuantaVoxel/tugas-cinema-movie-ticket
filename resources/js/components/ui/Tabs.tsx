import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface TabItem<T extends string = string> {
    value: T;
    label: string;
    count?: number;
    icon?: ReactNode;
    disabled?: boolean;
    badgeVariant?: 'neutral' | 'red' | 'blue';
}

export type TabsVariant = 'segmented' | 'pills' | 'underline';
export type TabsSize = 'sm' | 'md';

export interface TabsProps<T extends string = string> {
    items: readonly TabItem<T>[];
    value: T;
    onChange: (value: T) => void;
    variant?: TabsVariant;
    size?: TabsSize;
    fullWidth?: boolean;
    ariaLabel?: string;
    className?: string;
    idPrefix?: string;
}

export interface TabPanelProps {
    active: boolean;
    id?: string;
    labelledBy?: string;
    children: ReactNode;
    className?: string;
    keepMounted?: boolean;
}

export function Tabs<T extends string = string>({
    items,
    value,
    onChange,
    variant = 'segmented',
    size = 'md',
    fullWidth = false,
    ariaLabel = 'Pilihan tampilan',
    className,
    idPrefix,
}: TabsProps<T>) {
    const generatedId = useId();
    const baseId = idPrefix ?? generatedId;
    const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

    const handleKeyDown = (
        event: KeyboardEvent<HTMLButtonElement>,
        currentIndex: number,
    ) => {
        const enabledIndices = items
            .map((item, idx) => (item.disabled ? -1 : idx))
            .filter((idx) => idx !== -1);

        if (enabledIndices.length <= 1) {
            return;
        }

        const currentPosition = enabledIndices.indexOf(currentIndex);
        let nextIndex: number | null = null;

        if (event.key === 'ArrowRight') {
            nextIndex =
                enabledIndices[(currentPosition + 1) % enabledIndices.length];
        } else if (event.key === 'ArrowLeft') {
            nextIndex =
                enabledIndices[
                    (currentPosition - 1 + enabledIndices.length) %
                        enabledIndices.length
                ];
        } else if (event.key === 'Home') {
            nextIndex = enabledIndices[0];
        } else if (event.key === 'End') {
            nextIndex = enabledIndices[enabledIndices.length - 1];
        }

        if (nextIndex !== null) {
            event.preventDefault();
            const targetItem = items[nextIndex];
            if (targetItem) {
                onChange(targetItem.value);
                tabRefs.current[nextIndex]?.focus();
            }
        }
    };

    const isSm = size === 'sm';

    return (
        <div
            role="tablist"
            aria-label={ariaLabel}
            aria-orientation="horizontal"
            className={cn(
                'scrollbar-subtle max-w-full overflow-x-auto',
                variant === 'segmented' &&
                    'inline-flex items-center gap-1 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1',
                variant === 'pills' && 'inline-flex items-center gap-1.5',
                variant === 'underline' &&
                    'flex items-center gap-1 border-b border-[var(--border-subtle)]',
                fullWidth && 'flex w-full',
                className,
            )}
        >
            {items.map((item, index) => {
                const isSelected = item.value === value;
                const tabId = `${baseId}-tab-${item.value}`;
                const panelId = `${baseId}-panel-${item.value}`;

                const badgeClass =
                    item.badgeVariant === 'red'
                        ? isSelected && variant === 'pills'
                            ? 'bg-white/20 text-[var(--text-on-accent)]'
                            : 'border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]'
                        : item.badgeVariant === 'blue'
                          ? isSelected && variant === 'pills'
                              ? 'bg-white/20 text-[var(--text-on-accent)]'
                              : 'border border-[var(--status-info-border)] bg-[var(--status-info-bg)] text-[var(--status-info-text)]'
                          : isSelected && variant === 'pills'
                            ? 'bg-white/20 text-[var(--text-on-accent)]'
                            : isSelected && variant === 'segmented'
                              ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]';

                return (
                    <button
                        key={item.value}
                        ref={(element) => {
                            tabRefs.current[index] = element;
                        }}
                        id={tabId}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        aria-controls={idPrefix ? panelId : undefined}
                        aria-disabled={item.disabled || undefined}
                        disabled={item.disabled}
                        tabIndex={isSelected ? 0 : -1}
                        onClick={() => {
                            if (!item.disabled) {
                                onChange(item.value);
                            }
                        }}
                        onKeyDown={(event) => handleKeyDown(event, index)}
                        className={cn(
                            'focus-ring relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap transition-all duration-150 ease-out select-none disabled:pointer-events-none disabled:opacity-45',
                            fullWidth && 'flex-1',
                            variant === 'segmented' &&
                                cn(
                                    'rounded-[10px]',
                                    isSm
                                        ? 'px-3 py-1.5 text-xs'
                                        : 'px-3.5 py-2 text-xs sm:text-[13px]',
                                    isSelected
                                        ? 'bg-[var(--bg-surface)] font-semibold text-[var(--text-primary)] shadow-[var(--shadow-card)]'
                                        : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                                ),
                            variant === 'pills' &&
                                cn(
                                    'rounded-[12px]',
                                    isSm
                                        ? 'px-3 py-1.5 text-xs'
                                        : 'px-4 py-2 text-xs sm:text-[13px]',
                                    isSelected
                                        ? 'bg-[var(--accent-secondary)] font-semibold text-[var(--text-on-accent)] shadow-[0_4px_14px_var(--accent-secondary-glow)]'
                                        : 'border border-[var(--border-subtle)] bg-[var(--bg-subtle)] font-medium text-[var(--text-secondary)] hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]',
                                ),
                            variant === 'underline' &&
                                cn(
                                    'rounded-t-[8px]',
                                    isSm
                                        ? 'px-3 py-2 text-xs'
                                        : 'px-4 py-2.5 text-xs sm:text-[13px]',
                                    isSelected
                                        ? 'font-semibold text-[var(--text-primary)]'
                                        : 'font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
                                ),
                        )}
                    >
                        {item.icon && (
                            <span className="shrink-0" aria-hidden="true">
                                {item.icon}
                            </span>
                        )}
                        <span>{item.label}</span>
                        {typeof item.count === 'number' && (
                            <span
                                className={cn(
                                    'inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] leading-none font-bold',
                                    badgeClass,
                                )}
                            >
                                {item.count}
                            </span>
                        )}
                        {variant === 'underline' && isSelected && (
                            <span
                                aria-hidden="true"
                                className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-[var(--accent-primary)]"
                            />
                        )}
                    </button>
                );
            })}
        </div>
    );
}

export function TabPanel({
    active,
    id,
    labelledBy,
    children,
    className,
    keepMounted = false,
}: TabPanelProps) {
    if (!active && !keepMounted) {
        return null;
    }

    return (
        <div
            role="tabpanel"
            id={id}
            aria-labelledby={labelledBy}
            hidden={!active}
            tabIndex={0}
            className={cn('focus-ring outline-none', className)}
        >
            {children}
        </div>
    );
}
