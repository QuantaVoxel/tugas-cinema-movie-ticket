import { useMemo, useState } from 'react';
import { Badge, Button, Modal, Tabs, type TabItem } from '@/components/ui';
import { usePage } from '@inertiajs/react';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';
import {
    WEEKDAY_LABELS_MON_FIRST,
    addDaysToDateString,
    buildMonthGridDates,
    buildWeekDates,
    formatMonthHeading,
    formatReadableDate,
    formatWeekRangeHeading,
    getTodayLocalDateString,
    parseLocalDate,
    shiftYearMonth,
} from './calendarUtils';
import type {
    AdminShowtimeItem,
    CalendarGranularity,
    ShowtimeCalendarRange,
    ShowtimeFilters,
} from './types';

export interface ShowtimeCalendarViewProps {
    calendarShowtimes: AdminShowtimeItem[];
    calendarMonth: string;
    calendarRange: ShowtimeCalendarRange;
    filters: ShowtimeFilters;
    cleaningBufferMinutes: number;
    canCreate: boolean;
    onNavigateMonth: (yearMonth: string) => void;
    onClearShowDateFilter: () => void;
    onQuickCreate: (dateString: string, mode?: 'single' | 'batch') => void;
    onEdit: (showtime: AdminShowtimeItem) => void;
    onDelete: (showtime: AdminShowtimeItem) => void;
}

const GRANULARITY_TABS: readonly TabItem<CalendarGranularity>[] = [
    { value: 'week', label: 'Mingguan' },
    { value: 'month', label: 'Bulanan' },
];

export function ShowtimeCalendarView({
    calendarShowtimes,
    calendarMonth,
    calendarRange,
    filters,
    cleaningBufferMinutes,
    canCreate,
    onNavigateMonth,
    onClearShowDateFilter,
    onQuickCreate,
    onEdit,
    onDelete,
}: ShowtimeCalendarViewProps) {
    const { props } = usePage<SharedProps>();
    const currency = props.currency;
    const todayString = useMemo(() => getTodayLocalDateString(), []);

    const [granularity, setGranularity] =
        useState<CalendarGranularity>('month');
    const [weekAnchorDate, setWeekAnchorDate] = useState<string>(() => {
        if (filters.show_date) {
            return filters.show_date;
        }
        if (todayString.startsWith(calendarMonth)) {
            return todayString;
        }
        return `${calendarMonth}-01`;
    });
    const [mobileSelectedDay, setMobileSelectedDay] = useState<string>(() => {
        if (filters.show_date) {
            return filters.show_date;
        }
        return todayString;
    });
    const [dayAgendaDate, setDayAgendaDate] = useState<string | null>(null);

    const showtimesByDate = useMemo(() => {
        const grouped = new Map<string, AdminShowtimeItem[]>();

        for (const item of calendarShowtimes) {
            const existing = grouped.get(item.show_date);
            if (existing) {
                existing.push(item);
            } else {
                grouped.set(item.show_date, [item]);
            }
        }

        for (const list of grouped.values()) {
            list.sort((a, b) =>
                a.start_time_local.localeCompare(b.start_time_local),
            );
        }

        return grouped;
    }, [calendarShowtimes]);

    const monthGridDates = useMemo(
        () => buildMonthGridDates(calendarMonth),
        [calendarMonth],
    );

    const weekDates = useMemo(
        () => buildWeekDates(weekAnchorDate),
        [weekAnchorDate],
    );

    const visibleDayAgendaItems = useMemo(() => {
        if (!dayAgendaDate) {
            return [];
        }
        return showtimesByDate.get(dayAgendaDate) ?? [];
    }, [dayAgendaDate, showtimesByDate]);

    const handlePrev = () => {
        if (granularity === 'month') {
            onNavigateMonth(shiftYearMonth(calendarMonth, -1));
            return;
        }

        const nextAnchor = addDaysToDateString(weekAnchorDate, -7);
        setWeekAnchorDate(nextAnchor);
        setMobileSelectedDay(nextAnchor);
        const nextWeek = buildWeekDates(nextAnchor);

        if (
            nextWeek[0] < calendarRange.start ||
            nextWeek[nextWeek.length - 1] > calendarRange.end
        ) {
            onNavigateMonth(nextAnchor.slice(0, 7));
        }
    };

    const handleNext = () => {
        if (granularity === 'month') {
            onNavigateMonth(shiftYearMonth(calendarMonth, 1));
            return;
        }

        const nextAnchor = addDaysToDateString(weekAnchorDate, 7);
        setWeekAnchorDate(nextAnchor);
        setMobileSelectedDay(nextAnchor);
        const nextWeek = buildWeekDates(nextAnchor);

        if (
            nextWeek[0] < calendarRange.start ||
            nextWeek[nextWeek.length - 1] > calendarRange.end
        ) {
            onNavigateMonth(nextAnchor.slice(0, 7));
        }
    };

    const handleToday = () => {
        setWeekAnchorDate(todayString);
        setMobileSelectedDay(todayString);
        const todayMonth = todayString.slice(0, 7);
        if (todayMonth !== calendarMonth) {
            onNavigateMonth(todayMonth);
        }
    };

    const handleSwitchGranularity = (nextMode: CalendarGranularity) => {
        setGranularity(nextMode);
        if (nextMode === 'week') {
            const preferredAnchor = filters.show_date
                ? filters.show_date
                : todayString.startsWith(calendarMonth)
                  ? todayString
                  : `${calendarMonth}-01`;
            setWeekAnchorDate(preferredAnchor);
            setMobileSelectedDay(preferredAnchor);
        }
    };

    const headingLabel =
        granularity === 'month'
            ? formatMonthHeading(calendarMonth)
            : formatWeekRangeHeading(weekDates);

    const visibleRangeCount = useMemo(() => {
        const targetDates =
            granularity === 'month' ? monthGridDates : weekDates;
        let count = 0;

        for (const dateStr of targetDates) {
            if (granularity === 'month' && !dateStr.startsWith(calendarMonth)) {
                continue;
            }
            count += showtimesByDate.get(dateStr)?.length ?? 0;
        }

        return count;
    }, [
        granularity,
        monthGridDates,
        weekDates,
        calendarMonth,
        showtimesByDate,
    ]);

    const mobileDayItems = showtimesByDate.get(mobileSelectedDay) ?? [];

    return (
        <section
            aria-label="Kalender Jadwal Tayang"
            className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]"
        >
            {/* Calendar Header Controls */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
                        <button
                            type="button"
                            onClick={handlePrev}
                            aria-label={
                                granularity === 'month'
                                    ? 'Bulan sebelumnya'
                                    : 'Minggu sebelumnya'
                            }
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[8px] text-[var(--text-secondary)] focus-ring transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                        >
                            <svg
                                width="15"
                                height="15"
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
                        <button
                            type="button"
                            onClick={handleToday}
                            className="cursor-pointer rounded-[8px] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] focus-ring transition-colors hover:bg-[var(--bg-subtle)]"
                        >
                            Hari Ini
                        </button>
                        <button
                            type="button"
                            onClick={handleNext}
                            aria-label={
                                granularity === 'month'
                                    ? 'Bulan berikutnya'
                                    : 'Minggu berikutnya'
                            }
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[8px] text-[var(--text-secondary)] focus-ring transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                        >
                            <svg
                                width="15"
                                height="15"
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

                    <h2 className="font-display text-sm font-bold text-[var(--text-primary)] sm:text-base">
                        {headingLabel}
                    </h2>

                    <Badge variant="neutral" className="font-mono tabular-nums">
                        {visibleRangeCount} slot
                    </Badge>

                    {filters.show_date && (
                        <button
                            type="button"
                            onClick={onClearShowDateFilter}
                            title="Klik untuk menghapus sorotan filter tanggal"
                            className="inline-flex cursor-pointer items-center gap-1 rounded-[8px] border border-[var(--status-info-border)] bg-[var(--status-info-bg)] px-2 py-1 text-[11px] font-medium text-[var(--status-info-text)] focus-ring transition-colors hover:opacity-85"
                        >
                            <span>Fokus: {filters.show_date}</span>
                            <span aria-hidden="true">×</span>
                        </button>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="hidden items-center gap-3 text-[11px] text-[var(--text-muted)] xl:flex">
                        <span className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-[var(--accent-secondary-ink)]" />
                            Aktif
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-[var(--text-faint)]" />
                            Dibatalkan
                        </span>
                        <span className="text-[var(--text-faint)]">·</span>
                        <span>Klik sel kosong untuk tambah cepat</span>
                    </div>

                    <Tabs
                        items={GRANULARITY_TABS}
                        value={granularity}
                        onChange={handleSwitchGranularity}
                        variant="segmented"
                        size="sm"
                        ariaLabel="Skala kalender"
                    />
                </div>
            </div>

            {/* MONTH VIEW */}
            {granularity === 'month' && (
                <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                    {/* Weekday Headers */}
                    <div className="grid shrink-0 grid-cols-7 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55">
                        {WEEKDAY_LABELS_MON_FIRST.map((dayName, index) => (
                            <div
                                key={dayName}
                                className={cn(
                                    'px-2 py-2 text-center text-[11px] font-semibold tracking-wide uppercase',
                                    index >= 5
                                        ? 'text-[var(--accent-primary-ink)]'
                                        : 'text-[var(--text-muted)]',
                                )}
                            >
                                {dayName}
                            </div>
                        ))}
                    </div>

                    {/* Month Grid */}
                    <div
                        className="grid scrollbar-thin min-h-0 flex-1 grid-cols-7 overflow-y-auto"
                        style={{
                            gridAutoRows: 'minmax(108px, 1fr)',
                        }}
                    >
                        {monthGridDates.map((dateString) => {
                            const isCurrentMonth =
                                dateString.startsWith(calendarMonth);
                            const isToday = dateString === todayString;
                            const isFocusedFilter =
                                filters.show_date === dateString;
                            const isPast = dateString < todayString;
                            const dayNumber =
                                parseLocalDate(dateString).getDate();
                            const items = showtimesByDate.get(dateString) ?? [];
                            const visibleItems = items.slice(0, 3);
                            const remainingCount = Math.max(
                                0,
                                items.length - visibleItems.length,
                            );

                            return (
                                <div
                                    key={dateString}
                                    role="button"
                                    tabIndex={0}
                                    aria-label={`Tanggal ${formatReadableDate(dateString)}, ${items.length} jadwal. Klik untuk tambah jadwal baru.`}
                                    onClick={() =>
                                        canCreate && onQuickCreate(dateString)
                                    }
                                    onKeyDown={(event) => {
                                        if (
                                            canCreate &&
                                            (event.key === 'Enter' ||
                                                event.key === ' ')
                                        ) {
                                            event.preventDefault();
                                            onQuickCreate(dateString);
                                        }
                                    }}
                                    className={cn(
                                        'group relative flex min-h-0 flex-col border-r border-b border-[var(--border-subtle)] p-1.5 text-left focus-ring transition-colors [&:nth-child(7n)]:border-r-0',
                                        canCreate
                                            ? 'cursor-pointer hover:bg-[var(--bg-elevated)]/65'
                                            : 'cursor-default',
                                        !isCurrentMonth &&
                                            'bg-[var(--bg-canvas)]/45 opacity-60',
                                        isFocusedFilter &&
                                            'bg-[var(--status-info-bg)]/50 ring-1 ring-[var(--accent-secondary-ink)] ring-inset',
                                    )}
                                >
                                    <div className="mb-1 flex items-center justify-between gap-1">
                                        <span
                                            className={cn(
                                                'inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 font-mono text-[11px] font-bold tabular-nums',
                                                isToday
                                                    ? 'bg-[var(--accent-secondary)] text-[var(--text-on-accent)] shadow-[0_2px_8px_var(--accent-secondary-glow)]'
                                                    : isPast
                                                      ? 'text-[var(--text-faint)]'
                                                      : 'text-[var(--text-primary)]',
                                            )}
                                        >
                                            {dayNumber}
                                        </span>

                                        <div className="flex items-center gap-1">
                                            {items.length > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={(event) => {
                                                        event.stopPropagation();
                                                        setDayAgendaDate(
                                                            dateString,
                                                        );
                                                    }}
                                                    title="Lihat seluruh agenda hari ini"
                                                    className="cursor-pointer rounded-[6px] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)] tabular-nums transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                                                >
                                                    {items.length}
                                                </button>
                                            )}
                                            {canCreate && (
                                                <button
                                                    type="button"
                                                    onClick={(event) => {
                                                        event.stopPropagation();
                                                        onQuickCreate(
                                                            dateString,
                                                        );
                                                    }}
                                                    aria-label={`Tambah jadwal ${dateString}`}
                                                    title="Tambah jadwal pada tanggal ini"
                                                    className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-bold text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-100 hover:border-[var(--border-control)] hover:text-[var(--text-primary)] focus:opacity-100"
                                                >
                                                    +
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    <div className="min-h-0 flex-1 space-y-1 overflow-hidden">
                                        {visibleItems.map((item) => {
                                            const isActive =
                                                item.status === 'active';

                                            return (
                                                <button
                                                    key={item.id}
                                                    type="button"
                                                    onClick={(event) => {
                                                        event.stopPropagation();
                                                        onEdit(item);
                                                    }}
                                                    title={`${item.start_time_local}–${item.end_time_local} · ${item.movie.title} (${item.studio.cinema.name} · ${item.studio.name})`}
                                                    className={cn(
                                                        'flex w-full cursor-pointer items-center gap-1.5 rounded-[7px] border px-1.5 py-1 text-left text-[11px] focus-ring transition-colors',
                                                        isActive
                                                            ? 'border-[var(--status-info-border)] bg-[var(--status-info-bg)] text-[var(--text-primary)] hover:border-[var(--accent-secondary-ink)]'
                                                            : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)] line-through opacity-75 hover:opacity-100',
                                                    )}
                                                >
                                                    <span className="shrink-0 font-mono text-[10px] font-bold text-[var(--accent-secondary-ink)] tabular-nums">
                                                        {item.start_time_local}
                                                    </span>
                                                    <span className="min-w-0 flex-1 truncate font-medium">
                                                        {item.movie.title}
                                                    </span>
                                                    <span className="hidden shrink-0 rounded bg-[var(--bg-surface)]/70 px-1 font-mono text-[9px] text-[var(--text-muted)] xl:inline">
                                                        {item.studio.name}
                                                    </span>
                                                </button>
                                            );
                                        })}

                                        {remainingCount > 0 && (
                                            <button
                                                type="button"
                                                onClick={(event) => {
                                                    event.stopPropagation();
                                                    setDayAgendaDate(
                                                        dateString,
                                                    );
                                                }}
                                                className="w-full cursor-pointer rounded-[6px] px-1.5 py-0.5 text-left text-[10px] font-semibold text-[var(--accent-secondary-ink)] focus-ring transition-colors hover:bg-[var(--bg-subtle)]"
                                            >
                                                +{remainingCount} lainnya
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* WEEK VIEW */}
            {granularity === 'week' && (
                <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                    {/* Mobile Day Picker (< md) */}
                    <div className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 px-3 py-2 md:hidden">
                        {weekDates.map((dateString, index) => {
                            const dayNumber =
                                parseLocalDate(dateString).getDate();
                            const count =
                                showtimesByDate.get(dateString)?.length ?? 0;
                            const isSelected = dateString === mobileSelectedDay;

                            return (
                                <button
                                    key={dateString}
                                    type="button"
                                    onClick={() =>
                                        setMobileSelectedDay(dateString)
                                    }
                                    className={cn(
                                        'flex min-w-[54px] shrink-0 cursor-pointer flex-col items-center rounded-[10px] border px-2 py-1.5 text-center transition-colors',
                                        isSelected
                                            ? 'border-[var(--accent-secondary-ink)] bg-[var(--accent-secondary)] text-[var(--text-on-accent)]'
                                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]',
                                    )}
                                >
                                    <span className="text-[10px] font-semibold">
                                        {WEEKDAY_LABELS_MON_FIRST[index]}
                                    </span>
                                    <span className="font-mono text-xs font-bold tabular-nums">
                                        {dayNumber}
                                    </span>
                                    <span className="text-[9px] opacity-80">
                                        {count} slot
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Mobile Week Day List (< md) */}
                    <div className="scrollbar-thin min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3 md:hidden">
                        <div className="flex items-center justify-between gap-2">
                            <p className="font-display text-xs font-bold text-[var(--text-primary)]">
                                {formatReadableDate(mobileSelectedDay)}
                            </p>
                            {canCreate && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        onQuickCreate(mobileSelectedDay)
                                    }
                                >
                                    + Tambah Slot
                                </Button>
                            )}
                        </div>

                        {mobileDayItems.length === 0 ? (
                            <button
                                type="button"
                                disabled={!canCreate}
                                onClick={() =>
                                    canCreate &&
                                    onQuickCreate(mobileSelectedDay)
                                }
                                className="flex w-full cursor-pointer flex-col items-center justify-center rounded-[14px] border border-dashed border-[var(--border-control)] bg-[var(--bg-elevated)]/50 px-4 py-8 text-center text-xs text-[var(--text-muted)] transition-colors hover:border-[var(--accent-secondary-ink)] hover:text-[var(--text-primary)]"
                            >
                                <span className="font-semibold">
                                    Belum ada jadwal tayang
                                </span>
                                <span className="mt-1 text-[11px]">
                                    Ketuk untuk buat jadwal pada tanggal ini
                                </span>
                            </button>
                        ) : (
                            mobileDayItems.map((item) => (
                                <WeekShowtimeCard
                                    key={item.id}
                                    item={item}
                                    onEdit={onEdit}
                                    onDelete={onDelete}
                                />
                            ))
                        )}
                    </div>

                    {/* Desktop 7-Column Week View (>= md) */}
                    <div className="hidden min-h-0 flex-1 grid-cols-7 overflow-hidden md:grid">
                        {weekDates.map((dateString, index) => {
                            const dayNumber =
                                parseLocalDate(dateString).getDate();
                            const isToday = dateString === todayString;
                            const isFocusedFilter =
                                filters.show_date === dateString;
                            const items = showtimesByDate.get(dateString) ?? [];

                            return (
                                <div
                                    key={dateString}
                                    className={cn(
                                        'flex min-h-0 flex-col border-r border-[var(--border-subtle)] last:border-r-0',
                                        isFocusedFilter &&
                                            'bg-[var(--status-info-bg)]/25',
                                    )}
                                >
                                    <div className="flex shrink-0 items-center justify-between gap-1 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-2.5 py-2">
                                        <div className="flex items-center gap-1.5">
                                            <span
                                                className={cn(
                                                    'text-[11px] font-semibold',
                                                    index >= 5
                                                        ? 'text-[var(--accent-primary-ink)]'
                                                        : 'text-[var(--text-muted)]',
                                                )}
                                            >
                                                {
                                                    WEEKDAY_LABELS_MON_FIRST[
                                                        index
                                                    ]
                                                }
                                            </span>
                                            <span
                                                className={cn(
                                                    'inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 font-mono text-xs font-bold tabular-nums',
                                                    isToday
                                                        ? 'bg-[var(--accent-secondary)] text-[var(--text-on-accent)]'
                                                        : 'text-[var(--text-primary)]',
                                                )}
                                            >
                                                {dayNumber}
                                            </span>
                                        </div>

                                        {canCreate && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onQuickCreate(dateString)
                                                }
                                                aria-label={`Tambah jadwal ${dateString}`}
                                                title="Tambah jadwal pada hari ini"
                                                className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-bold text-[var(--text-secondary)] focus-ring transition-colors hover:border-[var(--border-control)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                                            >
                                                +
                                            </button>
                                        )}
                                    </div>

                                    <div
                                        onClick={() =>
                                            canCreate &&
                                            items.length === 0 &&
                                            onQuickCreate(dateString)
                                        }
                                        className={cn(
                                            'flex scrollbar-thin min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2',
                                            canCreate &&
                                                items.length === 0 &&
                                                'cursor-pointer',
                                        )}
                                    >
                                        {items.length === 0 ? (
                                            <div className="flex flex-1 flex-col items-center justify-center rounded-[12px] border border-dashed border-[var(--border-subtle)] p-3 text-center transition-colors hover:border-[var(--border-control)]">
                                                <span className="text-[11px] font-medium text-[var(--text-faint)]">
                                                    Slot kosong
                                                </span>
                                                {canCreate && (
                                                    <span className="mt-1 text-[10px] font-semibold text-[var(--accent-secondary-ink)]">
                                                        + Klik untuk buat
                                                    </span>
                                                )}
                                            </div>
                                        ) : (
                                            <>
                                                {items.map((item) => (
                                                    <WeekShowtimeCard
                                                        key={item.id}
                                                        item={item}
                                                        onEdit={onEdit}
                                                        onDelete={onDelete}
                                                    />
                                                ))}
                                                {canCreate && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            onQuickCreate(
                                                                dateString,
                                                            )
                                                        }
                                                        className="mt-auto w-full cursor-pointer rounded-[10px] border border-dashed border-[var(--border-subtle)] py-1.5 text-center text-[11px] font-medium text-[var(--text-muted)] focus-ring transition-colors hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                                                    >
                                                        + Tambah Slot
                                                    </button>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Day Agenda Modal (when clicking +N lainnya or day count badge) */}
            <Modal
                open={dayAgendaDate !== null}
                onClose={() => setDayAgendaDate(null)}
                size="md"
                title={
                    dayAgendaDate
                        ? `Agenda Tayang · ${formatReadableDate(dayAgendaDate)}`
                        : 'Agenda Tayang'
                }
                description={`Seluruh jadwal tayang pada tanggal terpilih (jeda bersih +${cleaningBufferMinutes} mnt).`}
                footer={
                    dayAgendaDate && canCreate ? (
                        <>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    const targetDate = dayAgendaDate;
                                    setDayAgendaDate(null);
                                    onQuickCreate(targetDate, 'batch');
                                }}
                            >
                                + Buat Batch Mulai Tanggal Ini
                            </Button>
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={() => {
                                    const targetDate = dayAgendaDate;
                                    setDayAgendaDate(null);
                                    onQuickCreate(targetDate, 'single');
                                }}
                            >
                                + Tambah Jadwal
                            </Button>
                        </>
                    ) : undefined
                }
            >
                <div className="max-h-[55vh] space-y-2.5 overflow-y-auto pr-1">
                    {visibleDayAgendaItems.length === 0 ? (
                        <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                            Belum ada jadwal tayang pada tanggal ini.
                        </p>
                    ) : (
                        visibleDayAgendaItems.map((item) => {
                            const isActive = item.status === 'active';

                            return (
                                <div
                                    key={item.id}
                                    className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3"
                                >
                                    <div className="min-w-0 flex-1 space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-mono text-xs font-bold text-[var(--accent-secondary-ink)] tabular-nums">
                                                {item.start_time_local} –{' '}
                                                {item.end_time_local}
                                            </span>
                                            <Badge
                                                variant={
                                                    isActive ? 'info' : 'muted'
                                                }
                                            >
                                                {isActive
                                                    ? 'Aktif'
                                                    : 'Dibatalkan'}
                                            </Badge>
                                        </div>
                                        <p className="truncate font-display text-xs font-bold text-[var(--text-primary)]">
                                            {item.movie.title}
                                        </p>
                                        <p className="text-[11px] text-[var(--text-muted)]">
                                            {item.studio.cinema.name} ·{' '}
                                            {item.studio.name} ·{' '}
                                            <span className="font-mono tabular-nums">
                                                {formatCurrency(
                                                    item.regular_price,
                                                    currency,
                                                )}
                                            </span>{' '}
                                            / VIP{' '}
                                            <span className="font-mono tabular-nums">
                                                {formatCurrency(
                                                    item.vip_price,
                                                    currency,
                                                )}
                                            </span>
                                        </p>
                                    </div>

                                    <div className="flex shrink-0 items-center gap-1.5">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => {
                                                setDayAgendaDate(null);
                                                onEdit(item);
                                            }}
                                        >
                                            Edit
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            disabled={!item.can_delete}
                                            onClick={() => {
                                                setDayAgendaDate(null);
                                                onDelete(item);
                                            }}
                                            className={cn(
                                                item.can_delete &&
                                                    'text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)]',
                                            )}
                                        >
                                            Hapus
                                        </Button>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </Modal>
        </section>
    );
}

function WeekShowtimeCard({
    item,
    onEdit,
    onDelete,
}: {
    item: AdminShowtimeItem;
    onEdit: (showtime: AdminShowtimeItem) => void;
    onDelete: (showtime: AdminShowtimeItem) => void;
}) {
    const isActive = item.status === 'active';

    return (
        <div
            role="button"
            tabIndex={0}
            onClick={() => onEdit(item)}
            onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onEdit(item);
                }
            }}
            className={cn(
                'group cursor-pointer space-y-1.5 rounded-[12px] border p-2.5 text-left focus-ring transition-colors',
                isActive
                    ? 'border-[var(--status-info-border)] bg-[var(--bg-elevated)] hover:border-[var(--accent-secondary-ink)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)]/65 opacity-75 hover:opacity-100',
            )}
        >
            <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-[11px] font-bold text-[var(--accent-secondary-ink)] tabular-nums">
                    {item.start_time_local} – {item.end_time_local}
                </span>
                {item.can_delete && (
                    <button
                        type="button"
                        aria-label={`Hapus jadwal ${item.movie.title} ${item.start_time_local}`}
                        onClick={(event) => {
                            event.stopPropagation();
                            onDelete(item);
                        }}
                        className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded text-[11px] text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-100 hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger-text)] focus:opacity-100"
                    >
                        ×
                    </button>
                )}
            </div>

            <p className="line-clamp-2 font-display text-xs leading-snug font-bold text-[var(--text-primary)]">
                {item.movie.title}
            </p>

            <p className="truncate text-[10px] text-[var(--text-muted)]">
                {item.studio.cinema.name} · {item.studio.name}
            </p>

            <div className="flex items-center justify-between gap-1 pt-0.5 text-[10px]">
                <span className="font-mono text-[var(--text-secondary)] tabular-nums">
                    {item.locked_seats_count}/{item.studio.total_seats} kursi
                </span>
                {!isActive && (
                    <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--text-muted)]">
                        Batal
                    </span>
                )}
            </div>
        </div>
    );
}
