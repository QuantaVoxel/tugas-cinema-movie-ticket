import { cn } from '@/lib/utils';

export interface ScreenGraphicProps {
    className?: string;
    label?: string;
}

export function ScreenGraphic({
    className,
    label = 'Layar Bioskop',
}: ScreenGraphicProps) {
    return (
        <div
            aria-hidden="true"
            className={cn(
                'mx-auto mb-6 flex w-full max-w-[440px] flex-col items-center',
                className,
            )}
        >
            <svg
                viewBox="0 0 440 38"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="h-9 w-full drop-shadow-[0_10px_18px_rgba(20,24,33,0.10)] dark:drop-shadow-[0_12px_24px_rgba(2,4,10,0.52)]"
            >
                <path
                    d="M8 4.5C8 2 10 0 12.5 0H427.5C430 0 432 2 432 4.5L417.5 31.5C416.3 34.2 413.7 36 410.7 36H29.3C26.3 36 23.7 34.2 22.5 31.5L8 4.5Z"
                    fill="var(--bg-screen)"
                    stroke="var(--border-subtle)"
                    strokeWidth="1"
                />
                <path
                    d="M12.5 1H427.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    className="text-white/85 dark:text-white/25"
                />
            </svg>
            <span className="mt-1.5 font-mono text-[10px] leading-3 font-semibold tracking-[0.2em] text-[var(--text-muted)] uppercase">
                {label}
            </span>
        </div>
    );
}
