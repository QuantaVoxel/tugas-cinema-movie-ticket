import { useEffect, useId, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type DrawerSize = 'md' | 'lg' | 'xl';

export interface DrawerProps {
    open: boolean;
    onClose: () => void;
    title?: string;
    description?: string;
    headerExtra?: ReactNode;
    children: ReactNode;
    footer?: ReactNode;
    size?: DrawerSize;
    className?: string;
    bodyClassName?: string;
    footerClassName?: string;
    closeOnBackdrop?: boolean;
    closeOnEscape?: boolean;
    hideCloseButton?: boolean;
    ariaLabel?: string;
}

const SIZE_CLASSES: Record<DrawerSize, string> = {
    md: 'max-w-md',
    lg: 'max-w-xl',
    xl: 'max-w-2xl',
};

export function Drawer({
    open,
    onClose,
    title,
    description,
    headerExtra,
    children,
    footer,
    size = 'md',
    className,
    bodyClassName,
    footerClassName,
    closeOnBackdrop = true,
    closeOnEscape = true,
    hideCloseButton = false,
    ariaLabel,
}: DrawerProps) {
    const titleId = useId();
    const descriptionId = useId();
    const panelRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) {
            return;
        }

        const previousActiveElement =
            document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;

        const currentCount = Number(document.body.dataset.uiOverlayCount ?? '0');
        if (currentCount === 0) {
            document.body.dataset.uiPrevOverflow = document.body.style.overflow;
            document.body.style.overflow = 'hidden';
        }
        document.body.dataset.uiOverlayCount = String(currentCount + 1);

        panelRef.current?.focus({ preventScroll: true });

        return () => {
            const nextCount = Math.max(
                0,
                Number(document.body.dataset.uiOverlayCount ?? '1') - 1,
            );
            if (nextCount === 0) {
                document.body.style.overflow =
                    document.body.dataset.uiPrevOverflow ?? '';
                delete document.body.dataset.uiOverlayCount;
                delete document.body.dataset.uiPrevOverflow;
            } else {
                document.body.dataset.uiOverlayCount = String(nextCount);
            }

            if (previousActiveElement?.isConnected) {
                previousActiveElement.focus({ preventScroll: true });
            }
        };
    }, [open]);

    useEffect(() => {
        if (!open || !closeOnEscape) {
            return;
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.stopPropagation();
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [open, closeOnEscape, onClose]);

    if (!open) {
        return null;
    }

    const hasHeader = Boolean(title || description || headerExtra);

    return (
        <div
            className="fixed inset-0 z-50 flex justify-end sm:p-3"
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            aria-describedby={description ? descriptionId : undefined}
            aria-label={!title ? (ariaLabel ?? 'Panel samping') : undefined}
        >
            <div
                className="animate-ui-backdrop fixed inset-0 bg-[var(--bg-overlay)] backdrop-blur-[2px]"
                onClick={closeOnBackdrop ? onClose : undefined}
                aria-hidden="true"
            />
            <div
                ref={panelRef}
                tabIndex={-1}
                className={cn(
                    'animate-ui-drawer relative z-10 flex h-dvh w-full flex-col overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-elevated)] outline-none sm:h-[calc(100dvh-1.5rem)] sm:rounded-[24px]',
                    SIZE_CLASSES[size],
                    className,
                )}
            >
                {hasHeader && (
                    <div className="sticky top-0 z-10 shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4 sm:px-6">
                        <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0 flex-1">
                                {title && (
                                    <h2
                                        id={titleId}
                                        className="font-display text-base leading-6 font-bold text-[var(--text-primary)]"
                                    >
                                        {title}
                                    </h2>
                                )}
                                {description && (
                                    <p
                                        id={descriptionId}
                                        className="mt-0.5 text-xs leading-5 text-[var(--text-muted)]"
                                    >
                                        {description}
                                    </p>
                                )}
                            </div>
                            {!hideCloseButton && (
                                <button
                                    type="button"
                                    onClick={onClose}
                                    aria-label="Tutup panel"
                                    className="focus-ring inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                                >
                                    <svg
                                        width="16"
                                        height="16"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.75"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                    >
                                        <path d="M18 6 6 18" />
                                        <path d="m6 6 12 12" />
                                    </svg>
                                </button>
                            )}
                        </div>
                        {headerExtra && (
                            <div className="mt-3.5">{headerExtra}</div>
                        )}
                    </div>
                )}

                {!hasHeader && !hideCloseButton && (
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup panel"
                        className="focus-ring absolute top-4 right-4 z-20 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-[var(--shadow-card)] transition-colors hover:border-[var(--border-control)] hover:bg-[var(--bg-subtle)]"
                    >
                        <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.75"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="M18 6 6 18" />
                            <path d="m6 6 12 12" />
                        </svg>
                    </button>
                )}

                <div
                    className={cn(
                        'scrollbar-thin min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6',
                        bodyClassName,
                    )}
                >
                    {children}
                </div>

                {footer && (
                    <div
                        className={cn(
                            'sticky bottom-0 z-10 flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-5 py-3.5 sm:px-6',
                            footerClassName,
                        )}
                    >
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
}
