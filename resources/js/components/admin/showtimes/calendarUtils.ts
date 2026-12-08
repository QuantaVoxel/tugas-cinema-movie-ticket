const MONTH_NAMES_ID = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
];

const SHORT_MONTH_NAMES_ID = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
];

export const WEEKDAY_LABELS_MON_FIRST = [
    'Sen',
    'Sel',
    'Rab',
    'Kam',
    'Jum',
    'Sab',
    'Min',
];

export const DAY_OF_WEEK_OPTIONS = [
    { value: 1, shortLabel: 'Sen', fullLabel: 'Senin' },
    { value: 2, shortLabel: 'Sel', fullLabel: 'Selasa' },
    { value: 3, shortLabel: 'Rab', fullLabel: 'Rabu' },
    { value: 4, shortLabel: 'Kam', fullLabel: 'Kamis' },
    { value: 5, shortLabel: 'Jum', fullLabel: 'Jumat' },
    { value: 6, shortLabel: 'Sab', fullLabel: 'Sabtu' },
    { value: 0, shortLabel: 'Min', fullLabel: 'Minggu' },
] as const;

export function getTodayLocalDateString(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

export function parseLocalDate(dateString: string): Date {
    const [yearText, monthText, dayText] = dateString.split('-');
    const year = Number(yearText);
    const month = Number(monthText);
    const day = Number(dayText);

    if (!year || !month || !day) {
        return new Date();
    }

    return new Date(year, month - 1, day);
}

export function formatLocalDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

export function addDaysToDateString(dateString: string, days: number): string {
    const date = parseLocalDate(dateString);
    date.setDate(date.getDate() + days);

    return formatLocalDate(date);
}

export function getMondayOfWeek(dateString: string): string {
    const date = parseLocalDate(dateString);
    const dayOfWeek = date.getDay(); // 0 = Sun ... 6 = Sat
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    date.setDate(date.getDate() + diffToMonday);

    return formatLocalDate(date);
}

export function buildWeekDates(anchorDateString: string): string[] {
    const monday = getMondayOfWeek(anchorDateString);

    return Array.from({ length: 7 }, (_, index) =>
        addDaysToDateString(monday, index),
    );
}

export function buildMonthGridDates(yearMonth: string): string[] {
    const [yearText, monthText] = yearMonth.split('-');
    const year = Number(yearText);
    const month = Number(monthText);

    const firstDayOfMonth = new Date(year, month - 1, 1);
    const lastDayOfMonth = new Date(year, month, 0);

    const gridStart = getMondayOfWeek(formatLocalDate(firstDayOfMonth));
    const lastDateStr = formatLocalDate(lastDayOfMonth);
    const lastMonday = getMondayOfWeek(lastDateStr);
    const gridEnd = addDaysToDateString(lastMonday, 6);

    const dates: string[] = [];
    let cursor = gridStart;

    while (cursor <= gridEnd && dates.length < 42) {
        dates.push(cursor);
        cursor = addDaysToDateString(cursor, 1);
    }

    return dates;
}

export function shiftYearMonth(yearMonth: string, deltaMonths: number): string {
    const [yearText, monthText] = yearMonth.split('-');
    const date = new Date(
        Number(yearText),
        Number(monthText) - 1 + deltaMonths,
        1,
    );
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');

    return `${year}-${month}`;
}

export function formatMonthHeading(yearMonth: string): string {
    const [yearText, monthText] = yearMonth.split('-');
    const monthIndex = Number(monthText) - 1;
    const monthName = MONTH_NAMES_ID[monthIndex] ?? monthText;

    return `${monthName} ${yearText}`;
}

export function formatWeekRangeHeading(weekDates: string[]): string {
    if (weekDates.length === 0) {
        return '';
    }

    const first = parseLocalDate(weekDates[0]);
    const last = parseLocalDate(weekDates[weekDates.length - 1]);

    const firstDay = first.getDate();
    const lastDay = last.getDate();
    const firstMonth = SHORT_MONTH_NAMES_ID[first.getMonth()] ?? '';
    const lastMonth = SHORT_MONTH_NAMES_ID[last.getMonth()] ?? '';
    const lastYear = last.getFullYear();

    if (first.getMonth() === last.getMonth()) {
        return `${firstDay} – ${lastDay} ${lastMonth} ${lastYear}`;
    }

    if (first.getFullYear() === last.getFullYear()) {
        return `${firstDay} ${firstMonth} – ${lastDay} ${lastMonth} ${lastYear}`;
    }

    return `${firstDay} ${firstMonth} ${first.getFullYear()} – ${lastDay} ${lastMonth} ${lastYear}`;
}

export function formatReadableDate(dateString: string): string {
    const date = parseLocalDate(dateString);
    const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const dayName = dayNames[date.getDay()] ?? '';
    const monthName = SHORT_MONTH_NAMES_ID[date.getMonth()] ?? '';

    return `${dayName}, ${date.getDate()} ${monthName} ${date.getFullYear()}`;
}
