import { usePage } from '@inertiajs/react';
import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { cn } from '@/lib/utils';

export interface MobileNavDrawerProps {
    open: boolean;
    onClose: () => void;
    id?: string;
    ariaLabel?: string;
    header?: ReactNode;
    children: ReactNode;
    footer?: ReactNode;
    returnFocusRef?: RefObject<HTMLButtonElement | null>;
    className?: string;
}

export function MobileNavDrawer({
    open,
    onClose,
    id,
    ariaLabel = 'Menu navigasi',
    header,
    children,
    footer,
    returnFocusRef,
    className,
}: MobileNavDrawerProps) {
    const { url } = usePage();
    const panelRef = useRef<HTMLDivElement>(null);
    const closeButtonRef = useRef<HTMLButtonElement>(null);
    const wasOpenRef = useRef(false);
    const lastUrlRef = useRef(url);

    // Auto-close drawer when navigating to another page.
    useEffect(() => {
        if (lastUrlRef.current !== url) {
            lastUrlRef.current = url;
            if (open) {
                onClose();
            }
        }
    }, [url, open, onClose]);

    // Lock body scroll and manage focus when opening/closing.
    useEffect(() => {
        if (!open) {
            if (wasOpenRef.current) {
                wasOpenRef.current = false;
                if (returnFocusRef?.current?.isConnected) {
                    returnFocusRef.current.focus({ preventScroll: true });
                }
            }
            return;
        }

        wasOpenRef.current = true;
        const previousActiveElement =
            document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;

        const currentCount = Number(
            document.body.dataset.uiOverlayCount ?? '0',
        );
        if (currentCount === 0) {
            document.body.dataset.uiPrevOverflow = document.body.style.overflow;
            document.body.style.overflow = 'hidden';
        }
        document.body.dataset.uiOverlayCount = String(currentCount + 1);

        const targetFocus = closeButtonRef.current ?? panelRef.current;
        targetFocus?.focus({ preventScroll: true });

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

            if (returnFocusRef?.current?.isConnected) {
                returnFocusRef.current.focus({ preventScroll: true });
            } else if (previousActiveElement?.isConnected) {
                previousActiveElement.focus({ preventScroll: true });
            }
        };
    }, [open, returnFocusRef]);

    // Close on Escape key.
    useEffect(() => {
        if (!open) {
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
    }, [open, onClose]);

    if (!open) {
        return null;
    }

    return (
        <div
            id={id}
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            className="fixed inset-0 z-50 flex justify-start lg:hidden"
        >
            <div
                onClick={onClose}
                aria-hidden="true"
                className="fixed inset-0 animate-ui-backdrop bg-[var(--bg-overlay)] backdrop-blur-[2px]"
            />

            <div
                ref={panelRef}
                tabIndex={-1}
                className={cn(
                    'relative z-10 flex h-dvh w-[288px] max-w-[85vw] animate-ui-drawer-left flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-elevated)] outline-none',
                    className,
                )}
            >
                <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3.5">
                    <div className="min-w-0 flex-1">{header}</div>
                    <button
                        ref={closeButtonRef}
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup menu navigasi"
                        className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] focus-ring transition-colors hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                    >
                        <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.9"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="M18 6 6 18" />
                            <path d="m6 6 12 12" />
                        </svg>
                    </button>
                </div>

                <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-3 py-4">
                    {children}
                </div>

                {footer && (
                    <div className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
}
