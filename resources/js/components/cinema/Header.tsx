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
    subtitle = 'buy tickets online',
    todayLabel,
    dateCaption = 'today is',
    rightSlot,
    className,
}: HeaderProps) {
    const { lead, rest } = splitTwoToneDate(todayLabel);

    return (
        <header
            className={cn(
                'flex flex-wrap items-start justify-between gap-4 bg-white px-6 pt-5 pb-3 sm:px-9 sm:pt-6 lg:pt-5 lg:pb-2.5',
                className,
            )}
        >
            <div>
                <p className="text-[15px] leading-[20px] text-[#23262D]">
                    <span className="font-bold">{time}</span>
                    {venue ? (
                        <span className="font-normal">, {venue}</span>
                    ) : null}
                </p>
                <p className="mt-0.5 text-[10px] leading-[14px] font-normal text-[#A9ADB5]">
                    {subtitle}
                </p>
            </div>

            <div className="flex items-start gap-4 text-right">
                {rightSlot}
                <div>
                    <p className="text-[15px] leading-[20px] text-[#23262D]">
                        <span className="font-bold">{lead}</span>
                        <span className="font-normal">{rest}</span>
                    </p>
                    <p className="mt-0.5 text-[10px] leading-[14px] font-normal text-[#A9ADB5]">
                        {dateCaption}
                    </p>
                </div>
            </div>
        </header>
    );
}
