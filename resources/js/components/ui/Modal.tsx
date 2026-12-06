import { useEffect, useId, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl';

export interface ModalProps {
    open: boolean;
    onClose: () => void;
    title?: string;
    description?: string;
    headerExtra?: ReactNode;
    children: ReactNode;
    footer?: ReactNode;
    size?: ModalSize;
    className?: string;
    bodyClassName?: string;
    footerClassName?: string;
    closeOnBackdrop?: boolean;
    closeOnEscape?: boolean;
    hideCloseButton?: boolean;
    ariaLabel?: string;
}

const SIZE_CLASSES: Record<ModalSize, string> = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    '2xl': 'max-w-5xl',
};

export function Modal({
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
}: ModalProps) {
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
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            aria-describedby={description ? descriptionId : undefined}
            aria-label={!title ? (ariaLabel ?? 'Dialog') : undefined}
        >
            <div
                className="animate-ui-backdrop fixed inset-0 bg-[#23262D]/40 backdrop-blur-[2px]"
                onClick={closeOnBackdrop ? onClose : undefined}
                aria-hidden="true"
            />
            <div
                ref={panelRef}
                tabIndex={-1}
                className={cn(
                    'animate-ui-modal relative z-10 flex max-h-[calc(100vh-2.5rem)] w-full flex-col overflow-hidden rounded-[24px] bg-white shadow-[0_30px_80px_rgba(30,40,60,0.18)] outline-none',
                    SIZE_CLASSES[size],
                    className,
                )}
            >
                {hasHeader && (
                    <div className="sticky top-0 z-10 shrink-0 border-b border-[#EEF0F2] bg-white px-5 py-4 sm:px-6">
                        <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0 flex-1">
                                {title && (
                                    <h2
                                        id={titleId}
                                        className="text-base leading-6 font-bold text-[#23262D]"
                                    >
                                        {title}
                                    </h2>
                                )}
                                {description && (
                                    <p
                                        id={descriptionId}
                                        className="mt-0.5 text-xs leading-5 text-[#8A8F98]"
                                    >
                                        {description}
                                    </p>
                                )}
                            </div>
                            {!hideCloseButton && (
                                <button
                                    type="button"
                                    onClick={onClose}
                                    aria-label="Tutup dialog"
                                    className="focus-ring-blue inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] bg-[#F3F4F6] text-[#6B7078] transition-colors hover:bg-[#E8E9EC] hover:text-[#23262D]"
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
                        aria-label="Tutup dialog"
                        className="focus-ring-blue absolute top-4 right-4 z-20 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] bg-white/90 text-[#23262D] shadow-[0_4px_12px_rgba(30,40,60,0.12)] transition-colors hover:bg-white"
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
                        'scrollbar-thin min-h-0 flex-1 overflow-y-auto p-5 sm:p-6',
                        bodyClassName,
                    )}
                >
                    {children}
                </div>

                {footer && (
                    <div
                        className={cn(
                            'sticky bottom-0 z-10 flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-[#EEF0F2] bg-[#F8F8F9] px-5 py-3.5 sm:px-6',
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
