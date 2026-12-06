import { cn } from '@/lib/utils';

export interface ScreenGraphicProps {
    className?: string;
}

export function ScreenGraphic({ className }: ScreenGraphicProps) {
    return (
        <div
            aria-hidden="true"
            className={cn(
                'mx-auto mb-7 flex w-full max-w-[440px] justify-center',
                className,
            )}
        >
            <svg
                viewBox="0 0 440 38"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="h-9 w-full drop-shadow-[0_14px_20px_rgba(30,40,60,0.08)]"
            >
                <defs>
                    <linearGradient
                        id="cinemaScreenGrad"
                        x1="220"
                        y1="0"
                        x2="220"
                        y2="38"
                        gradientUnits="userSpaceOnUse"
                    >
                        <stop offset="0%" stopColor="#E4E6E9" />
                        <stop offset="45%" stopColor="#EDEEF0" />
                        <stop offset="100%" stopColor="#F2F3F5" />
                    </linearGradient>
                </defs>
                <path
                    d="M8 4.5C8 2 10 0 12.5 0H427.5C430 0 432 2 432 4.5L417.5 31.5C416.3 34.2 413.7 36 410.7 36H29.3C26.3 36 23.7 34.2 22.5 31.5L8 4.5Z"
                    fill="url(#cinemaScreenGrad)"
                />
                <path
                    d="M12.5 0.75H427.5"
                    stroke="#FFFFFF"
                    strokeOpacity="0.85"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                />
            </svg>
        </div>
    );
}
