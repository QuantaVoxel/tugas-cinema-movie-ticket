import { Link, usePage } from '@inertiajs/react';
import {
    useCallback,
    useEffect,
    useId,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import { MobileNavDrawer } from '@/components/cinema/MobileNavDrawer';
import {
    BrandShieldMark,
    HamburgerIcon,
    LogoutIcon,
    SidebarCollapseToggle,
    SidebarNavItem,
    SidebarTooltip,
    UserAvatar,
} from '@/components/navigation/SidebarPrimitives';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { ADMIN_SIDEBAR_STORAGE_KEY, useSidebarCollapsed } from '@/lib/sidebar';
import { cn } from '@/lib/utils';
import { home, logout } from '@/routes';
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
    default: 'max-w-[1280px]',
    wide: 'max-w-[1440px]',
    full: 'max-w-none',
};

interface AdminNavItem {
    key: AdminNavKey;
    label: string;
    href: string;
    icon: ReactNode;
}

interface AdminNavGroup {
    id: string;
    label: string;
    items: AdminNavItem[];
}

const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
    {
        id: 'overview',
        label: 'Ringkasan',
        items: [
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
                        strokeWidth="1.75"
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
        ],
    },
    {
        id: 'catalog',
        label: 'Katalog & Jadwal',
        items: [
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
                        strokeWidth="1.75"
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
                        strokeWidth="1.75"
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
                        strokeWidth="1.75"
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
        ],
    },
    {
        id: 'transactions',
        label: 'Transaksi',
        items: [
            {
                key: 'verifications',
                label: 'Verifikasi Pembayaran',
                href: verificationsIndex.url(),
                icon: (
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
                        <path d="M9 12.75 11.25 15 15 9.75" />
                        <path d="M12 3 4.5 6.5v5.25c0 4.6 3.2 8.85 7.5 10 4.3-1.15 7.5-5.4 7.5-10V6.5L12 3Z" />
                    </svg>
                ),
            },
            {
                key: 'payment-methods',
                label: 'Metode Pembayaran',
                href: paymentMethodsIndex.url(),
                icon: (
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
                        <rect x="2" y="5" width="20" height="14" rx="3" />
                        <path d="M2 10h20M7 15h4" />
                    </svg>
                ),
            },
        ],
    },
];

const FLAT_ADMIN_NAV_ITEMS = ADMIN_NAV_GROUPS.flatMap((group) => group.items);

function StorefrontBackIcon() {
    return (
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
            <path d="m15 18-6-6 6-6" />
            <path d="M19 12H9" />
        </svg>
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
    const { collapsed, toggleCollapsed } = useSidebarCollapsed(
        ADMIN_SIDEBAR_STORAGE_KEY,
    );
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const profileMenuRef = useRef<HTMLDivElement>(null);
    const hamburgerRef = useRef<HTMLButtonElement>(null);
    const mobileDrawerId = useId();

    const closeMobileDrawer = useCallback(() => {
        setMobileMenuOpen(false);
    }, []);

    useEffect(() => {
        if (!profileOpen) {
            return;
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setProfileOpen(false);
            }
        };

        const handleClickOutside = (event: MouseEvent) => {
            if (
                profileMenuRef.current &&
                event.target instanceof Node &&
                !profileMenuRef.current.contains(event.target)
            ) {
                setProfileOpen(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        document.addEventListener('mousedown', handleClickOutside);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [profileOpen]);

    useEffect(() => {
        if (!collapsed) {
            setProfileOpen(false);
        }
    }, [collapsed]);

    const isDense = compact || fullHeight;

    const dashboardUrl = dashboard.url();
    const homeUrl = home.url();

    const resolvedActive =
        activeNav ??
        FLAT_ADMIN_NAV_ITEMS.find((item) =>
            item.href === dashboardUrl
                ? url === dashboardUrl
                : url.startsWith(item.href),
        )?.key ??
        'dashboard';

    const sharedPendingCount =
        typeof props.pendingVerificationsCount === 'number'
            ? props.pendingVerificationsCount
            : undefined;
    const resolvedPendingCount =
        typeof pendingVerificationsCount === 'number'
            ? pendingVerificationsCount
            : sharedPendingCount;
    const hasPendingQueue =
        typeof resolvedPendingCount === 'number' && resolvedPendingCount > 0;

    const user = props.auth?.user ?? null;
    const flash = props.flash;

    const renderNavGroups = (isCollapsed: boolean, onNavigate?: () => void) => (
        <div className="space-y-4">
            {ADMIN_NAV_GROUPS.map((group, groupIndex) => (
                <div
                    key={group.id}
                    className={cn(
                        isCollapsed &&
                            groupIndex > 0 &&
                            'border-t border-[var(--border-subtle)] pt-3',
                    )}
                >
                    {!isCollapsed && (
                        <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-[0.02em] whitespace-nowrap text-[var(--text-muted)]">
                            {group.label}
                        </p>
                    )}

                    <div className="space-y-1">
                        {group.items.map((item) => {
                            const isActive = item.key === resolvedActive;
                            const badge =
                                item.key === 'verifications' && hasPendingQueue
                                    ? resolvedPendingCount
                                    : undefined;

                            return (
                                <SidebarNavItem
                                    key={item.key}
                                    href={item.href}
                                    label={item.label}
                                    icon={item.icon}
                                    active={isActive}
                                    collapsed={isCollapsed}
                                    badge={badge}
                                    onClick={onNavigate}
                                />
                            );
                        })}
                    </div>
                </div>
            ))}
        </div>
    );

    return (
        <div
            className={cn(
                'min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]',
                isDense ? 'lg:px-4 lg:py-3.5' : 'lg:px-5 lg:py-4',
                fullHeight && 'lg:h-screen lg:overflow-hidden',
            )}
        >
            <div
                className={cn(
                    'mx-auto flex min-h-screen w-full flex-col bg-[var(--bg-surface)] lg:flex-row lg:rounded-[24px] lg:border lg:border-[var(--border-subtle)] lg:shadow-[var(--shadow-shell)]',
                    MAX_WIDTH_CLASSES[maxWidth],
                    fullHeight
                        ? 'lg:h-[calc(100vh-1.75rem)] lg:min-h-0'
                        : 'lg:min-h-[calc(100vh-2rem)]',
                )}
            >
                {/* Mobile Top Header (< lg) */}
                <header className="sticky top-0 z-30 flex h-14 w-full shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-3 backdrop-blur-md lg:hidden">
                    <div className="flex min-w-0 items-center gap-2.5">
                        <button
                            ref={hamburgerRef}
                            type="button"
                            onClick={() => setMobileMenuOpen(true)}
                            aria-expanded={mobileMenuOpen}
                            aria-controls={mobileDrawerId}
                            aria-label="Buka menu navigasi admin"
                            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] focus-ring transition-colors hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)]"
                        >
                            <HamburgerIcon />
                        </button>

                        <Link
                            href={dashboardUrl}
                            className="flex min-w-0 items-center gap-2 rounded-[10px] pr-1 focus-ring"
                        >
                            <BrandShieldMark size="sm" />
                            <div className="flex min-w-0 items-center gap-2">
                                <span className="truncate font-display text-sm font-bold text-[var(--text-primary)]">
                                    Cinema Admin
                                </span>
                                {hasPendingQueue && (
                                    <span
                                        aria-label={`${resolvedPendingCount} antrean verifikasi menunggu`}
                                        className="inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--text-on-accent)] tabular-nums"
                                    >
                                        {resolvedPendingCount}
                                    </span>
                                )}
                            </div>
                        </Link>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                        <ThemeToggle variant="icon" size="sm" />
                        <Link
                            href={homeUrl}
                            className="inline-flex h-9 items-center gap-1 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs font-semibold text-[var(--text-primary)] focus-ring transition-colors hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)]"
                        >
                            <StorefrontBackIcon />
                            <span className="hidden sm:inline">Pembeli</span>
                        </Link>
                    </div>
                </header>

                {/* Mobile Left Slide-Over Navigation Drawer (< lg) */}
                <MobileNavDrawer
                    id={mobileDrawerId}
                    open={mobileMenuOpen}
                    onClose={closeMobileDrawer}
                    returnFocusRef={hamburgerRef}
                    ariaLabel="Menu navigasi admin"
                    header={
                        <Link
                            href={dashboardUrl}
                            onClick={closeMobileDrawer}
                            className="flex min-w-0 items-center gap-2.5 rounded-[10px]"
                        >
                            <BrandShieldMark size="sm" />
                            <div className="min-w-0">
                                <p className="truncate font-display text-sm leading-tight font-bold text-[var(--text-primary)]">
                                    Cinema Admin
                                </p>
                                <p className="truncate text-[11px] leading-tight text-[var(--text-muted)]">
                                    Operasional
                                </p>
                            </div>
                        </Link>
                    }
                    footer={
                        <div className="space-y-2.5">
                            {user && (
                                <div className="flex items-center gap-2.5 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
                                    <UserAvatar user={user} size="md" />
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                                            {user.name}
                                        </p>
                                        <p className="truncate text-[11px] text-[var(--text-muted)]">
                                            {user.email}
                                        </p>
                                    </div>
                                </div>
                            )}
                            <Link
                                href={logout.url()}
                                method="post"
                                as="button"
                                onClick={closeMobileDrawer}
                                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] focus-ring transition-colors hover:bg-[var(--bg-subtle)]"
                            >
                                <LogoutIcon className="text-[var(--text-muted)]" />
                                <span>Keluar Akun</span>
                            </Link>
                        </div>
                    }
                >
                    <div className="space-y-5">
                        <nav aria-label="Navigasi Admin Mobile">
                            {renderNavGroups(false, closeMobileDrawer)}
                        </nav>

                        <div className="border-t border-[var(--border-subtle)] pt-4">
                            <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-[0.02em] text-[var(--text-muted)]">
                                Pintasan
                            </p>
                            <SidebarNavItem
                                href={homeUrl}
                                label="Kembali ke Situs Pembeli"
                                icon={<StorefrontBackIcon />}
                                tone="secondary"
                                onClick={closeMobileDrawer}
                            />
                            <div className="mt-3 px-1">
                                <ThemeToggle variant="segmented" size="sm" />
                            </div>
                        </div>
                    </div>
                </MobileNavDrawer>

                {/* Desktop Collapsible Sidebar (>= lg) */}
                <aside
                    aria-label="Navigasi samping admin"
                    className={cn(
                        'hidden shrink-0 flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-[width] duration-200 ease-[cubic-bezier(0.2,0,0,1)] lg:flex lg:rounded-l-[24px]',
                        collapsed ? 'w-[72px] px-3' : 'w-[256px] px-4',
                        isDense ? 'py-4' : 'py-5',
                    )}
                >
                    <div className="space-y-4">
                        {/* Brand Header + Collapse Toggle */}
                        <div
                            className={cn(
                                'flex border-b border-[var(--border-subtle)] pb-3.5',
                                collapsed
                                    ? 'flex-col items-center gap-2.5'
                                    : 'items-center justify-between gap-2',
                            )}
                        >
                            <Link
                                href={dashboardUrl}
                                aria-label="Dashboard Cinema Admin"
                                className={cn(
                                    'flex min-w-0 items-center rounded-[12px] focus-ring',
                                    collapsed
                                        ? 'justify-center'
                                        : 'gap-2.5 pr-1',
                                )}
                            >
                                <BrandShieldMark />
                                {!collapsed && (
                                    <div className="min-w-0">
                                        <p className="truncate font-display text-sm leading-tight font-bold whitespace-nowrap text-[var(--text-primary)]">
                                            Cinema Admin
                                        </p>
                                        <p className="truncate text-[11px] leading-tight whitespace-nowrap text-[var(--text-muted)]">
                                            Operasional
                                        </p>
                                    </div>
                                )}
                            </Link>

                            <SidebarCollapseToggle
                                collapsed={collapsed}
                                onToggle={toggleCollapsed}
                            />
                        </div>

                        {/* Grouped Admin Navigation */}
                        <nav aria-label="Navigasi Admin">
                            {renderNavGroups(collapsed)}
                        </nav>
                    </div>

                    {/* Footer: Pintasan, ThemeToggle, & Admin Account */}
                    <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3.5">
                        <div>
                            {!collapsed && (
                                <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-[0.02em] whitespace-nowrap text-[var(--text-muted)]">
                                    Pintasan
                                </p>
                            )}
                            <SidebarNavItem
                                href={homeUrl}
                                label="Kembali ke Situs Pembeli"
                                icon={<StorefrontBackIcon />}
                                tone="secondary"
                                collapsed={collapsed}
                            />
                        </div>

                        <div
                            className={cn(
                                'flex pt-0.5',
                                collapsed ? 'justify-center' : 'w-full',
                            )}
                        >
                            {collapsed ? (
                                <ThemeToggle
                                    variant="icon"
                                    size="md"
                                    showTooltip
                                />
                            ) : (
                                <ThemeToggle variant="segmented" size="sm" />
                            )}
                        </div>

                        {user &&
                            (collapsed ? (
                                <div
                                    ref={profileMenuRef}
                                    className="group relative flex justify-center pt-0.5"
                                >
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setProfileOpen((prev) => !prev)
                                        }
                                        aria-expanded={profileOpen}
                                        aria-label={`Menu admin ${user.name}`}
                                        className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] focus-ring transition-colors hover:border-[var(--border-control)]"
                                    >
                                        <UserAvatar user={user} size="sm" />
                                    </button>

                                    <SidebarTooltip
                                        label={`Admin · ${user.name}`}
                                        show={!profileOpen}
                                    />

                                    {profileOpen && (
                                        <div
                                            role="menu"
                                            className="absolute bottom-0 left-[calc(100%+10px)] z-50 w-56 rounded-[16px] border border-[var(--border-control)] bg-[var(--bg-elevated)] p-2 shadow-[var(--shadow-elevated)]"
                                        >
                                            <div className="border-b border-[var(--border-subtle)] px-2.5 py-2">
                                                <div className="flex items-center justify-between gap-2">
                                                    <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                                                        {user.name}
                                                    </p>
                                                    <span className="shrink-0 rounded-[6px] bg-[var(--accent-primary-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-primary-ink)]">
                                                        Admin
                                                    </span>
                                                </div>
                                                <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                                                    {user.email}
                                                </p>
                                            </div>
                                            <div className="mt-1.5 space-y-0.5">
                                                <Link
                                                    href={homeUrl}
                                                    onClick={() =>
                                                        setProfileOpen(false)
                                                    }
                                                    className="block rounded-[10px] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] focus-ring transition-colors hover:bg-[var(--bg-subtle)]"
                                                >
                                                    Situs Pembeli
                                                </Link>
                                                <Link
                                                    href={logout.url()}
                                                    method="post"
                                                    as="button"
                                                    onClick={() =>
                                                        setProfileOpen(false)
                                                    }
                                                    className="flex w-full cursor-pointer items-center gap-2 rounded-[10px] px-2.5 py-1.5 text-left text-xs font-medium text-[var(--status-danger-text)] focus-ring transition-colors hover:bg-[var(--status-danger-bg)]"
                                                >
                                                    <LogoutIcon />
                                                    <span>Keluar Akun</span>
                                                </Link>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="flex items-center gap-2 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                                    <UserAvatar user={user} size="sm" />
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5">
                                            <p className="truncate text-xs leading-tight font-semibold text-[var(--text-primary)]">
                                                {user.name}
                                            </p>
                                            <span className="shrink-0 rounded-[5px] bg-[var(--accent-primary-soft)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--accent-primary-ink)]">
                                                Admin
                                            </span>
                                        </div>
                                        <p className="mt-0.5 truncate text-[11px] leading-tight text-[var(--text-muted)]">
                                            {user.email}
                                        </p>
                                    </div>
                                    <Link
                                        href={logout.url()}
                                        method="post"
                                        as="button"
                                        aria-label="Keluar dari akun admin"
                                        className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[8px] text-[var(--text-muted)] focus-ring transition-colors hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger-text)]"
                                    >
                                        <LogoutIcon />
                                    </Link>
                                </div>
                            ))}
                    </div>
                </aside>

                {/* Main Content */}
                <main
                    className={cn(
                        'flex min-w-0 flex-1 flex-col overflow-x-clip bg-[var(--bg-canvas)]/45 lg:rounded-r-[24px]',
                        fullHeight && 'lg:min-h-0 lg:overflow-hidden',
                    )}
                >
                    <header
                        className={cn(
                            'flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]',
                            isDense ? 'px-4 py-3 sm:px-6' : 'px-4 py-4 sm:px-7',
                        )}
                    >
                        <div className="min-w-0">
                            <h1
                                className={cn(
                                    'font-display leading-6 font-bold text-[var(--text-primary)]',
                                    isDense
                                        ? 'text-base sm:text-lg'
                                        : 'text-lg sm:text-xl',
                                )}
                            >
                                {title}
                            </h1>
                            {subtitle && (
                                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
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
                                'shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]',
                                isDense
                                    ? 'px-4 py-2.5 sm:px-6'
                                    : 'px-4 py-3 sm:px-7',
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
                                  : 'space-y-4 p-4 sm:p-6',
                            contentClassName,
                        )}
                    >
                        {flash?.success && (
                            <div
                                role="status"
                                className="shrink-0 rounded-[12px] border border-[var(--status-success-border)] bg-[var(--status-success-bg)] px-4 py-2.5 text-xs font-medium text-[var(--status-success-text)]"
                            >
                                {flash.success}
                            </div>
                        )}
                        {flash?.error && (
                            <div
                                role="alert"
                                className="shrink-0 rounded-[12px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-4 py-2.5 text-xs font-medium text-[var(--status-danger-text)]"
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
