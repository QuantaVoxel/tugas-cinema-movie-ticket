import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';

export type ThemeToggleVariant = 'segmented' | 'compact' | 'icon';
export type ThemeToggleSize = 'sm' | 'md';

export interface ThemeToggleProps {
    variant?: ThemeToggleVariant;
    size?: ThemeToggleSize;
    showTooltip?: boolean;
    className?: string;
}

function MoonIcon({ className }: { className?: string }) {
    return (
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
            className={className}
        >
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
    );
}

function SunIcon({ className }: { className?: string }) {
    return (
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
            className={className}
        >
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2" />
            <path d="M12 20v2" />
            <path d="m4.93 4.93 1.41 1.41" />
            <path d="m17.66 17.66 1.41 1.41" />
            <path d="M2 12h2" />
            <path d="M20 12h2" />
            <path d="m6.34 17.66-1.41 1.41" />
            <path d="m19.07 4.93-1.41 1.41" />
        </svg>
    );
}

export function ThemeToggle({
    variant = 'segmented',
    size = 'md',
    showTooltip = false,
    className,
}: ThemeToggleProps) {
    const { theme, setTheme, toggleTheme } = useTheme();
    const isDark = theme === 'dark';

    if (variant === 'compact' || variant === 'icon') {
        const nextLabel = isDark
            ? 'Ganti ke Mode Terang'
            : 'Ganti ke Mode Gelap';

        return (
            <div className={cn('group relative inline-flex', className)}>
                <button
                    type="button"
                    onClick={toggleTheme}
                    aria-label={nextLabel}
                    data-theme-mode={theme}
                    className={cn(
                        'focus-ring inline-flex cursor-pointer items-center justify-center border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]',
                        size === 'sm'
                            ? 'h-9 w-9 rounded-[10px]'
                            : 'h-11 w-11 rounded-[12px]',
                    )}
                >
                    {isDark ? (
                        <SunIcon className="text-[var(--status-warning-text)]" />
                    ) : (
                        <MoonIcon className="text-[var(--accent-secondary-ink)]" />
                    )}
                </button>
                {showTooltip && (
                    <span
                        role="tooltip"
                        className="pointer-events-none absolute top-1/2 left-[calc(100%+10px)] z-50 -translate-y-1/2 whitespace-nowrap rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] opacity-0 shadow-[var(--shadow-elevated)] transition-opacity duration-150 group-focus-within:opacity-100 group-focus-within:delay-0 group-hover:opacity-100 group-hover:delay-100"
                    >
                        {nextLabel}
                    </span>
                )}
            </div>
        );
    }

    return (
        <div
            role="group"
            aria-label="Pilih tema tampilan"
            className={cn(
                'inline-flex w-full items-center gap-1 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1',
                className,
            )}
        >
            <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-pressed={isDark}
                aria-label="Aktifkan Mode Gelap"
                className={cn(
                    'focus-ring inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[9px] px-2.5 text-xs transition-all duration-150 select-none',
                    size === 'sm' ? 'h-7' : 'h-8',
                    isDark
                        ? 'bg-[var(--bg-surface)] font-semibold text-[var(--text-primary)] shadow-[var(--shadow-card)]'
                        : 'font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]',
                )}
            >
                <MoonIcon
                    className={cn(
                        'h-3.5 w-3.5',
                        isDark
                            ? 'text-[var(--accent-secondary-ink)]'
                            : 'text-current',
                    )}
                />
                <span>Gelap</span>
            </button>

            <button
                type="button"
                onClick={() => setTheme('light')}
                aria-pressed={!isDark}
                aria-label="Aktifkan Mode Terang"
                className={cn(
                    'focus-ring inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[9px] px-2.5 text-xs transition-all duration-150 select-none',
                    size === 'sm' ? 'h-7' : 'h-8',
                    !isDark
                        ? 'bg-[var(--bg-surface)] font-semibold text-[var(--text-primary)] shadow-[var(--shadow-card)]'
                        : 'font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]',
                )}
            >
                <SunIcon
                    className={cn(
                        'h-3.5 w-3.5',
                        !isDark
                            ? 'text-[var(--status-warning-text)]'
                            : 'text-current',
                    )}
                />
                <span>Terang</span>
            </button>
        </div>
    );
}
