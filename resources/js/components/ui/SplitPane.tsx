import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type SplitPaneRatio = '1/3' | '2/5' | '1/2' | '3/5';
export type SplitPaneHeight = 'viewport' | 'fill' | 'auto';
export type SplitPaneSurface = 'card' | 'unified' | 'plain';
export type SplitPaneGap = 'none' | 'sm' | 'md';

export interface SplitPaneProps {
    left: ReactNode;
    right: ReactNode;
    leftHeader?: ReactNode;
    leftFooter?: ReactNode;
    rightHeader?: ReactNode;
    rightFooter?: ReactNode;
    ratio?: SplitPaneRatio;
    height?: SplitPaneHeight;
    surface?: SplitPaneSurface;
    gap?: SplitPaneGap;
    className?: string;
    leftClassName?: string;
    rightClassName?: string;
    leftBodyClassName?: string;
    rightBodyClassName?: string;
    leftAriaLabel?: string;
    rightAriaLabel?: string;
}

const RATIO_CLASSES: Record<SplitPaneRatio, { left: string; right: string }> = {
    '1/3': { left: 'lg:col-span-4', right: 'lg:col-span-8' },
    '2/5': { left: 'lg:col-span-5', right: 'lg:col-span-7' },
    '1/2': { left: 'lg:col-span-6', right: 'lg:col-span-6' },
    '3/5': { left: 'lg:col-span-7', right: 'lg:col-span-5' },
};

const HEIGHT_CLASSES: Record<SplitPaneHeight, string> = {
    viewport: 'lg:h-[calc(100vh-11.5rem)] lg:min-h-[480px]',
    fill: 'lg:h-full lg:min-h-0 lg:flex-1',
    auto: '',
};

const GAP_CLASSES: Record<SplitPaneGap, string> = {
    none: 'gap-0',
    sm: 'gap-3.5',
    md: 'gap-4 lg:gap-5',
};

export function SplitPane({
    left,
    right,
    leftHeader,
    leftFooter,
    rightHeader,
    rightFooter,
    ratio = '2/5',
    height = 'viewport',
    surface = 'card',
    gap,
    className,
    leftClassName,
    rightClassName,
    leftBodyClassName,
    rightBodyClassName,
    leftAriaLabel,
    rightAriaLabel,
}: SplitPaneProps) {
    const resolvedGap: SplitPaneGap =
        gap ?? (surface === 'unified' ? 'none' : 'md');
    const ratioSpec = RATIO_CLASSES[ratio];

    const paneSurfaceClass =
        surface === 'card'
            ? 'rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] overflow-hidden'
            : surface === 'unified'
              ? 'bg-[var(--bg-surface)] overflow-hidden'
              : '';

    const scrollablePaneClass =
        height === 'auto' ? '' : 'lg:min-h-0 lg:overflow-y-auto scrollbar-thin';

    return (
        <div
            className={cn(
                'grid grid-cols-1 lg:grid-cols-12',
                HEIGHT_CLASSES[height],
                GAP_CLASSES[resolvedGap],
                surface === 'unified' &&
                    'overflow-hidden rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] lg:divide-x lg:divide-[var(--border-subtle)]',
                className,
            )}
        >
            <section
                aria-label={leftAriaLabel}
                className={cn(
                    'flex min-w-0 flex-col lg:min-h-0',
                    ratioSpec.left,
                    paneSurfaceClass,
                    surface === 'unified' &&
                        'border-b border-[var(--border-subtle)] lg:border-b-0',
                    leftClassName,
                )}
            >
                {leftHeader && (
                    <div className="shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 sm:px-5">
                        {leftHeader}
                    </div>
                )}
                <div
                    className={cn(
                        'min-w-0 flex-1',
                        scrollablePaneClass,
                        leftBodyClassName,
                    )}
                >
                    {left}
                </div>
                {leftFooter && (
                    <div className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 sm:px-5">
                        {leftFooter}
                    </div>
                )}
            </section>

            <section
                aria-label={rightAriaLabel}
                className={cn(
                    'flex min-w-0 flex-col lg:min-h-0',
                    ratioSpec.right,
                    paneSurfaceClass,
                    rightClassName,
                )}
            >
                {rightHeader && (
                    <div className="shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 sm:px-5">
                        {rightHeader}
                    </div>
                )}
                <div
                    className={cn(
                        'min-w-0 flex-1',
                        scrollablePaneClass,
                        rightBodyClassName,
                    )}
                >
                    {right}
                </div>
                {rightFooter && (
                    <div className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 sm:px-5">
                        {rightFooter}
                    </div>
                )}
            </section>
        </div>
    );
}
