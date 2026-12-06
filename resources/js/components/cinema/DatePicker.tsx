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
                'flex h-16 w-[46px] shrink-0 cursor-pointer flex-col items-center justify-between rounded-[12px] py-2 transition-all duration-150 ease-out select-none focus-visible:ring-2 focus-visible:ring-[#6DBFE6] focus-visible:ring-offset-1 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-45 lg:h-[58px]',
                isActive
                    ? 'bg-[#6DBFE6] text-white shadow-[0_8px_18px_rgba(109,191,230,0.32)]'
                    : 'bg-[#F3F4F6] text-[#23262D] hover:-translate-y-px hover:bg-[#E8E9EC]',
                className,
            )}
        >
            <span
                aria-hidden="true"
                className={cn(
                    'h-1 w-1 rounded-full',
                    isActive
                        ? 'bg-white'
                        : chip.has_showtimes
                          ? 'bg-[#D0D4DC]'
                          : 'bg-[#E2E4E8]',
                )}
            />
            <span className="text-[18px] leading-[22px] font-bold tracking-tight">
                {chip.day_number}
            </span>
            <span
                className={cn(
                    'text-[10px] leading-[12px] font-medium',
                    isActive ? 'text-white' : 'text-[#6B7078]',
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
                'flex items-center gap-2 bg-white px-6 pb-4 sm:px-9 lg:pb-3.5',
                className,
            )}
        >
            <button
                type="button"
                disabled={!canPrev}
                onClick={() => handleStep('prev')}
                aria-label="Tanggal sebelumnya"
                className="inline-flex h-16 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[12px] border border-[#E6E8EB] bg-white text-[#23262D] transition-all duration-150 ease-out hover:-translate-y-px hover:border-[#D5D8DD] hover:bg-[#F8F8F9] focus-visible:ring-2 focus-visible:ring-[#6DBFE6] focus-visible:outline-none active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-40 lg:h-[58px]"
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
                className="inline-flex h-16 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[12px] border border-[#E6E8EB] bg-white text-[#23262D] transition-all duration-150 ease-out hover:-translate-y-px hover:border-[#D5D8DD] hover:bg-[#F8F8F9] focus-visible:ring-2 focus-visible:ring-[#6DBFE6] focus-visible:outline-none active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-40 lg:h-[58px]"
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
