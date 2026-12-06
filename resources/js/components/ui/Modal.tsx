import { useEffect, useId, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface ModalProps {
    open: boolean;
    onClose: () => void;
    title?: string;
    description?: string;
    children: ReactNode;
    footer?: ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ModalProps['size']>, string> = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
};

export function Modal({
    open,
    onClose,
    title,
    description,
    children,
    footer,
    size = 'md',
    className,
}: ModalProps) {
    const titleId = useId();
    const descriptionId = useId();

    useEffect(() => {
        if (!open) {
            return;
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [open, onClose]);

    if (!open) {
        return null;
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            aria-describedby={description ? descriptionId : undefined}
        >
            <div
                className="fixed inset-0 bg-[#23262D]/40 backdrop-blur-[2px] transition-opacity"
                onClick={onClose}
                aria-hidden="true"
            />
            <div
                className={cn(
                    'relative z-10 w-full overflow-hidden rounded-[24px] bg-white shadow-[0_30px_80px_rgba(30,40,60,0.18)]',
                    SIZE_CLASSES[size],
                    className,
                )}
            >
                {(title || description) && (
                    <div className="flex items-start justify-between gap-4 border-b border-[#EEF0F2] px-6 py-5">
                        <div>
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
                                    className="mt-1 text-xs leading-5 text-[#8A8F98]"
                                >
                                    {description}
                                </p>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Tutup dialog"
                            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] bg-[#F3F4F6] text-[#6B7078] transition-colors hover:bg-[#E8E9EC] hover:text-[#23262D]"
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
                    </div>
                )}

                {!title && !description && (
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup dialog"
                        className="absolute top-4 right-4 z-20 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] bg-white/90 text-[#23262D] shadow-[0_4px_12px_rgba(30,40,60,0.12)] transition-colors hover:bg-white"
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

                <div className="p-6">{children}</div>

                {footer && (
                    <div className="flex items-center justify-end gap-3 border-t border-[#EEF0F2] bg-[#F8F8F9] px-6 py-4">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
}
