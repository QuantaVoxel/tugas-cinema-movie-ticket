import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface HeaderProps {
    time: string;
    venue: string;
    subtitle?: string;
    todayLabel: string;
    dateCaption?: string;
    rightSlot?: ReactNode;
    className?: string;
}

function splitTwoToneDate(label: string): { lead: string; rest: string } {
    const commaIndex = label.indexOf(',');
    if (commaIndex !== -1) {
        return {
            lead: label.slice(0, commaIndex + 1),
            rest: label.slice(commaIndex + 1),
        };
    }

    const spaceIndex = label.indexOf(' ');
    if (spaceIndex !== -1) {
        return {
            lead: label.slice(0, spaceIndex),
            rest: label.slice(spaceIndex),
        };
    }

    return { lead: label, rest: '' };
}

export function Header({
    time,
    venue,
    subtitle = 'Pesan tiket bioskop online',
    todayLabel,
    dateCaption = 'Hari ini',
    rightSlot,
    className,
}: HeaderProps) {
    const { lead, rest } = splitTwoToneDate(todayLabel);

    return (
        <header
            className={cn(
                'flex flex-wrap items-start justify-between gap-4 bg-[var(--bg-surface)] px-4 pt-4 pb-3 sm:px-7 sm:pt-5 lg:px-8 lg:pb-2.5',
                className,
            )}
        >
            <div className="min-w-0">
                <p className="text-[15px] leading-[20px] text-[var(--text-primary)]">
                    <span className="font-mono font-bold tabular-nums">
                        {time}
                    </span>
                    {venue ? (
                        <span className="font-medium text-[var(--text-secondary)]">
                            , {venue}
                        </span>
                    ) : null}
                </p>
                <p className="mt-0.5 text-[11px] leading-[15px] font-medium text-[var(--text-muted)]">
                    {subtitle}
                </p>
            </div>

            <div className="flex items-start gap-4 text-right">
                {rightSlot}
                <div>
                    <p className="font-display text-[15px] leading-[20px] text-[var(--text-primary)]">
                        <span className="font-bold">{lead}</span>
                        <span className="font-normal text-[var(--text-secondary)]">
                            {rest}
                        </span>
                    </p>
                    <p className="mt-0.5 text-[11px] leading-[15px] font-medium text-[var(--text-muted)]">
                        {dateCaption}
                    </p>
                </div>
            </div>
        </header>
    );
}
