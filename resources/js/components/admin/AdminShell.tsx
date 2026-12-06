import { Link, usePage } from '@inertiajs/react';
import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { home } from '@/routes';
import { dashboard } from '@/routes/admin';
import { index as moviesIndex } from '@/routes/admin/movies';
import { index as paymentMethodsIndex } from '@/routes/admin/payment-methods';
import { index as showtimesIndex } from '@/routes/admin/showtimes';
import { index as venuesIndex } from '@/routes/admin/venues';
import { index as verificationsIndex } from '@/routes/admin/verifications';
import type { SharedProps } from '@/types';

export type AdminNavKey =
    | 'dashboard'
    | 'movies'
    | 'venues'
    | 'showtimes'
    | 'payment-methods'
    | 'verifications';

export type AdminShellMaxWidth = 'default' | 'wide' | 'full';

export interface AdminShellProps {
    title: string;
    subtitle?: string;
    activeNav?: AdminNavKey;
    pendingVerificationsCount?: number;
    actions?: ReactNode;
    toolbar?: ReactNode;
    compact?: boolean;
    fullHeight?: boolean;
    maxWidth?: AdminShellMaxWidth;
    contentClassName?: string;
    children: ReactNode;
}

const MAX_WIDTH_CLASSES: Record<AdminShellMaxWidth, string> = {
    default: 'max-w-[1240px]',
    wide: 'max-w-[1380px]',
    full: 'max-w-none',
};

interface AdminNavItem {
    key: AdminNavKey;
    label: string;
    href: string;
    icon: ReactNode;
}

const ADMIN_NAV_ITEMS: AdminNavItem[] = [
    {
        key: 'dashboard',
        label: 'Dashboard',
        href: dashboard.url(),
        icon: (
            <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <rect x="3" y="3" width="7" height="9" rx="2" />
                <rect x="14" y="3" width="7" height="5" rx="2" />
                <rect x="14" y="12" width="7" height="9" rx="2" />
                <rect x="3" y="16" width="7" height="5" rx="2" />
            </svg>
        ),
    },
    {
        key: 'movies',
        label: 'Film',
        href: moviesIndex.url(),
        icon: (
            <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <circle cx="12" cy="12" r="9" />
                <circle cx="12" cy="8" r="1.25" />
                <circle cx="16" cy="12" r="1.25" />
                <circle cx="12" cy="16" r="1.25" />
                <circle cx="8" cy="12" r="1.25" />
            </svg>
        ),
    },
    {
        key: 'venues',
        label: 'Lokasi & Studio',
        href: venuesIndex.url(),
        icon: (
            <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z" />
                <circle cx="12" cy="11" r="2.25" />
            </svg>
        ),
    },
    {
        key: 'showtimes',
        label: 'Jadwal Tayang',
        href: showtimesIndex.url(),
        icon: (
            <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <rect x="3" y="4" width="18" height="17" rx="3" />
                <path d="M8 2v4M16 2v4M3 10h18" />
                <circle cx="12" cy="15" r="2" />
            </svg>
        ),
    },
    {
        key: 'payment-methods',
        label: 'Metode Bayar',
        href: paymentMethodsIndex.url(),
        icon: (
            <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <rect x="2" y="5" width="20" height="14" rx="3" />
                <path d="M2 10h20M7 15h4" />
            </svg>
        ),
    },
    {
        key: 'verifications',
        label: 'Verifikasi',
        href: verificationsIndex.url(),
        icon: (
            <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <path d="M9 12.75 11.25 15 15 9.75" />
                <path d="M12 3 4.5 6.5v5.25c0 4.6 3.2 8.85 7.5 10 4.3-1.15 7.5-5.4 7.5-10V6.5L12 3Z" />
            </svg>
        ),
    },
];

function BrandShieldMark() {
    return (
        <span
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[#E8402F] text-sm font-bold text-white shadow-[0_8px_20px_rgba(232,64,47,0.35)]"
            aria-hidden="true"
        >
            M
        </span>
    );
}

export function AdminShell({
    title,
    subtitle,
    activeNav,
    pendingVerificationsCount,
    actions,
    toolbar,
    compact = false,
    fullHeight = false,
    maxWidth = 'default',
    contentClassName,
    children,
}: AdminShellProps) {
    const { url, props } = usePage<SharedProps>();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const isDense = compact || fullHeight;

    const dashboardUrl = dashboard.url();
    const homeUrl = home.url();

    const resolvedActive =
        activeNav ??
        ADMIN_NAV_ITEMS.find((item) =>
            item.href === dashboardUrl
                ? url === dashboardUrl
                : url.startsWith(item.href),
        )?.key ??
        'dashboard';

    const user = props.auth?.user;
    const flash = props.flash;

    return (
        <div
            className={cn(
                'min-h-screen',
                isDense
                    ? 'px-3 py-2.5 sm:px-4 sm:py-3.5'
                    : 'px-3 py-3 sm:px-5 sm:py-5',
                fullHeight && 'lg:h-screen lg:overflow-hidden',
            )}
        >
            <div
                className={cn(
                    'mx-auto flex flex-col overflow-hidden rounded-[24px] bg-white shadow-[0_30px_80px_rgba(30,40,60,0.12)] lg:flex-row lg:rounded-[28px]',
                    MAX_WIDTH_CLASSES[maxWidth],
                    fullHeight
                        ? 'min-h-[calc(100vh-1.75rem)] lg:h-[calc(100vh-1.75rem)] lg:min-h-0'
                        : 'min-h-[calc(100vh-2.5rem)]',
                )}
            >
                {/* Desktop Sidebar */}
                <aside
                    className={cn(
                        'hidden scrollbar-thin shrink-0 flex-col justify-between border-r border-[#EEF0F2] bg-white lg:flex lg:overflow-y-auto',
                        isDense ? 'w-[228px] p-4' : 'w-[236px] p-5',
                    )}
                >
                    <div className={cn(isDense ? 'space-y-5' : 'space-y-6')}>
                        <div className="flex items-center justify-between">
                            <Link
                                href={dashboardUrl}
                                className="flex items-center gap-3 rounded-[12px]"
                            >
                                <BrandShieldMark />
                                <div>
                                    <p className="text-sm leading-tight font-bold text-[#23262D]">
                                        Cinema Admin
                                    </p>
                                    <p className="text-[11px] text-[#8A8F98]">
                                        Backoffice Soft UI
                                    </p>
                                </div>
                            </Link>
                        </div>

                        <nav
                            aria-label="Navigasi Admin"
                            className="space-y-1.5"
                        >
                            {ADMIN_NAV_ITEMS.map((item) => {
                                const isActive = item.key === resolvedActive;
                                const showBadge =
                                    item.key === 'verifications' &&
                                    typeof pendingVerificationsCount ===
                                        'number' &&
                                    pendingVerificationsCount > 0;

                                return (
                                    <Link
                                        key={item.key}
                                        href={item.href}
                                        aria-current={
                                            isActive ? 'page' : undefined
                                        }
                                        className={cn(
                                            'group relative flex items-center justify-between rounded-[12px] px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ease-out',
                                            isActive
                                                ? 'bg-[#F3F4F6] font-semibold text-[#23262D]'
                                                : 'text-[#6B7078] hover:bg-[#F8F8F9] hover:text-[#23262D]',
                                        )}
                                    >
                                        {isActive && (
                                            <span
                                                aria-hidden="true"
                                                className="absolute top-2 bottom-2 left-0 w-[3px] rounded-full bg-[#E8402F]"
                                            />
                                        )}
                                        <span className="flex items-center gap-3">
                                            <span
                                                className={cn(
                                                    'transition-colors',
                                                    isActive
                                                        ? 'text-[#E8402F]'
                                                        : 'text-[#6B7078] group-hover:text-[#23262D]',
                                                )}
                                            >
                                                {item.icon}
                                            </span>
                                            <span>{item.label}</span>
                                        </span>

                                        {showBadge && (
                                            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#6DBFE6] px-1.5 py-0.5 text-[10px] font-bold text-white">
                                                {pendingVerificationsCount}
                                            </span>
                                        )}
                                    </Link>
                                );
                            })}
                        </nav>
                    </div>

                    <div
                        className={cn(
                            'border-t border-[#EEF0F2]',
                            isDense ? 'space-y-2.5 pt-4' : 'space-y-3 pt-4',
                        )}
                    >
                        <Link
                            href={homeUrl}
                            className="flex items-center justify-between rounded-[12px] bg-[#F3F4F6] px-3.5 py-2.5 text-xs font-semibold text-[#23262D] transition-colors hover:bg-[#E8E9EC]"
                        >
                            <span className="flex items-center gap-2.5">
                                <span className="inline-flex h-6 w-6 items-center justify-center rounded-[8px] bg-[#6DBFE6] text-white">
                                    <svg
                                        width="13"
                                        height="13"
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
                                </span>
                                Layar Pembeli
                            </span>
                            <span className="text-[#8A8F98]">/</span>
                        </Link>

                        {user && (
                            <div className="flex items-center gap-3 rounded-[14px] bg-[#F8F8F9] p-3">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E8E9EC] text-xs font-bold text-[#23262D]">
                                    {user.avatar_url ? (
                                        <img
                                            src={user.avatar_url}
                                            alt={user.name}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        user.name.slice(0, 2).toUpperCase()
                                    )}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-xs font-semibold text-[#23262D]">
                                        {user.name}
                                    </p>
                                    <p className="truncate text-[11px] text-[#8A8F98]">
                                        {user.email}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </aside>

                {/* Mobile Header */}
                <div className="border-b border-[#EEF0F2] bg-white px-4 py-3.5 lg:hidden">
                    <div className="flex items-center justify-between gap-3">
                        <Link
                            href={dashboardUrl}
                            className="flex items-center gap-2.5"
                        >
                            <BrandShieldMark />
                            <span className="text-sm font-bold text-[#23262D]">
                                Cinema Admin
                            </span>
                        </Link>
                        <div className="flex items-center gap-2">
                            <Link
                                href={homeUrl}
                                className="rounded-[10px] bg-[#F3F4F6] px-3 py-1.5 text-xs font-semibold text-[#23262D]"
                            >
                                Layar Pembeli
                            </Link>
                            <button
                                type="button"
                                onClick={() =>
                                    setMobileMenuOpen((prev) => !prev)
                                }
                                aria-expanded={mobileMenuOpen}
                                aria-label="Buka menu navigasi admin"
                                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-[#E6E8EB] bg-white text-[#23262D]"
                            >
                                <svg
                                    width="18"
                                    height="18"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.75"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    <path d="M4 6h16M4 12h16M4 18h16" />
                                </svg>
                            </button>
                        </div>
                    </div>

                    {mobileMenuOpen && (
                        <nav
                            aria-label="Navigasi Admin Mobile"
                            className="mt-3 grid grid-cols-2 gap-2 border-t border-[#EEF0F2] pt-3 sm:grid-cols-3"
                        >
                            {ADMIN_NAV_ITEMS.map((item) => {
                                const isActive = item.key === resolvedActive;

                                return (
                                    <Link
                                        key={item.key}
                                        href={item.href}
                                        onClick={() => setMobileMenuOpen(false)}
                                        aria-current={
                                            isActive ? 'page' : undefined
                                        }
                                        className={cn(
                                            'flex items-center gap-2 rounded-[10px] px-3 py-2 text-xs font-medium',
                                            isActive
                                                ? 'bg-[#E8402F] text-white'
                                                : 'bg-[#F3F4F6] text-[#6B7078]',
                                        )}
                                    >
                                        {item.icon}
                                        <span>{item.label}</span>
                                    </Link>
                                );
                            })}
                        </nav>
                    )}
                </div>

                {/* Main Content */}
                <main
                    className={cn(
                        'flex min-w-0 flex-1 flex-col bg-[#F8F8F9]',
                        fullHeight && 'lg:min-h-0 lg:overflow-hidden',
                    )}
                >
                    <header
                        className={cn(
                            'flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#EEF0F2] bg-white',
                            isDense ? 'px-5 py-3 sm:px-6' : 'px-5 py-4 sm:px-7',
                        )}
                    >
                        <div className="min-w-0">
                            <h1
                                className={cn(
                                    'leading-6 font-bold text-[#23262D]',
                                    isDense
                                        ? 'text-base sm:text-lg'
                                        : 'text-lg sm:text-xl',
                                )}
                            >
                                {title}
                            </h1>
                            {subtitle && (
                                <p className="mt-0.5 text-xs text-[#8A8F98]">
                                    {subtitle}
                                </p>
                            )}
                        </div>
                        {actions && (
                            <div className="flex flex-wrap items-center gap-2">
                                {actions}
                            </div>
                        )}
                    </header>

                    {toolbar && (
                        <div
                            className={cn(
                                'shrink-0 border-b border-[#EEF0F2] bg-white',
                                isDense
                                    ? 'px-5 py-2.5 sm:px-6'
                                    : 'px-5 py-3 sm:px-7',
                            )}
                        >
                            {toolbar}
                        </div>
                    )}

                    <div
                        className={cn(
                            'flex-1',
                            fullHeight
                                ? 'flex min-h-0 flex-col gap-3.5 p-4 sm:p-5 lg:overflow-hidden'
                                : isDense
                                  ? 'space-y-4 p-4 sm:p-5'
                                  : 'space-y-4 p-5 sm:p-6',
                            contentClassName,
                        )}
                    >
                        {flash?.success && (
                            <div
                                role="status"
                                className="shrink-0 rounded-[12px] border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
                            >
                                {flash.success}
                            </div>
                        )}
                        {flash?.error && (
                            <div
                                role="alert"
                                className="shrink-0 rounded-[12px] border border-[#E8402F]/25 bg-[#FFF5F4] px-4 py-2.5 text-xs font-medium text-[#B83225]"
                            >
                                {flash.error}
                            </div>
                        )}
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
