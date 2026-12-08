import { useRef } from 'react';
import { cn } from '@/lib/utils';
import type { DateChip as DateChipItem } from '@/types';

export interface DateChipProps {
    chip: DateChipItem;
    onSelect?: (date: string) => void;
    className?: string;
}

export function DateChip({ chip, onSelect, className }: DateChipProps) {
    const isActive = chip.is_active;

    return (
        <button
            type="button"
            disabled={!chip.has_showtimes && !isActive}
            aria-pressed={isActive}
            aria-label={`${chip.weekday_short} ${chip.day_number}${chip.has_showtimes ? '' : ', tidak ada jadwal'}`}
            onClick={() => onSelect?.(chip.date)}
            className={cn(
                'flex h-16 w-[48px] shrink-0 cursor-pointer flex-col items-center justify-between rounded-[12px] border py-2 focus-ring transition-all duration-150 ease-out select-none disabled:cursor-not-allowed disabled:opacity-40 lg:h-[58px]',
                isActive
                    ? 'border-transparent bg-[var(--accent-secondary)] text-[var(--text-on-accent)] shadow-[0_8px_20px_var(--accent-secondary-glow)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:-translate-y-px hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)]',
                className,
            )}
        >
            <span
                aria-hidden="true"
                className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    isActive
                        ? 'bg-white'
                        : chip.has_showtimes
                          ? 'bg-[var(--accent-secondary-ink)]'
                          : 'bg-[var(--border-control)]/60',
                )}
            />
            <span className="font-display text-[18px] leading-[22px] font-bold tracking-tight tabular-nums">
                {chip.day_number}
            </span>
            <span
                className={cn(
                    'text-[10px] leading-[12px] font-medium',
                    isActive ? 'text-white/90' : 'text-[var(--text-secondary)]',
                )}
            >
                {chip.weekday_short}
            </span>
        </button>
    );
}

export interface DatePickerProps {
    chips: DateChipItem[];
    onSelectDate?: (date: string) => void;
    onPrev?: () => void;
    onNext?: () => void;
    canPrev?: boolean;
    canNext?: boolean;
    className?: string;
}

export function DatePicker({
    chips,
    onSelectDate,
    onPrev,
    onNext,
    canPrev = true,
    canNext = true,
    className,
}: DatePickerProps) {
    const scrollRef = useRef<HTMLDivElement | null>(null);
    const visibleChips = chips.slice(0, 9);

    const handleStep = (direction: 'prev' | 'next') => {
        if (direction === 'prev' && onPrev) {
            onPrev();
            return;
        }
        if (direction === 'next' && onNext) {
            onNext();
            return;
        }
        if (scrollRef.current) {
            scrollRef.current.scrollBy({
                left: direction === 'prev' ? -160 : 160,
                behavior: 'smooth',
            });
        }
    };

    return (
        <div
            className={cn(
                'flex items-center gap-2 bg-[var(--bg-surface)] px-4 pb-3.5 sm:px-7 lg:px-8',
                className,
            )}
        >
            <button
                type="button"
                disabled={!canPrev}
                onClick={() => handleStep('prev')}
                aria-label="Tanggal sebelumnya"
                className="inline-flex h-16 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[12px] border border-[var(--border-control)] bg-[var(--bg-elevated)] text-[var(--text-primary)] focus-ring transition-all duration-150 ease-out hover:-translate-y-px hover:border-[var(--border-control-hover)] hover:bg-[var(--bg-subtle)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-40 sm:w-9 lg:h-[58px]"
            >
                <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <path d="m15 18-6-6 6-6" />
                </svg>
            </button>

            <div
                ref={scrollRef}
                role="group"
                aria-label="Pilih tanggal tayang"
                className="scrollbar-subtle flex flex-1 items-center gap-2 overflow-x-auto py-0.5 lg:justify-between"
            >
                {visibleChips.map((chip) => (
                    <DateChip
                        key={chip.date}
                        chip={chip}
                        onSelect={onSelectDate}
                    />
                ))}
            </div>

            <button
                type="button"
                disabled={!canNext}
                onClick={() => handleStep('next')}
                aria-label="Tanggal berikutnya"
                className="inline-flex h-16 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[12px] border border-[var(--border-control)] bg-[var(--bg-elevated)] text-[var(--text-primary)] focus-ring transition-all duration-150 ease-out hover:-translate-y-px hover:border-[var(--border-control-hover)] hover:bg-[var(--bg-subtle)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-40 sm:w-9 lg:h-[58px]"
            >
                <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <path d="m9 18 6-6-6-6" />
                </svg>
            </button>
        </div>
    );
}
