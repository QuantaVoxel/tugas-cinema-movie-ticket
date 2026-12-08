import { Link, usePage } from '@inertiajs/react';
import {
    useCallback,
    useEffect,
    useId,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import {
    BrandShieldMark,
    HamburgerIcon,
    LogoutIcon,
    SidebarCollapseToggle,
    SidebarNavItem,
    SidebarTooltip,
    UserAvatar,
    type SidebarNavTone,
} from '@/components/navigation/SidebarPrimitives';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { CLIENT_SIDEBAR_STORAGE_KEY, useSidebarCollapsed } from '@/lib/sidebar';
import { cn } from '@/lib/utils';
import { home, login, logout, register } from '@/routes';
import { dashboard as adminDashboard } from '@/routes/admin';
import { index as locationsIndex } from '@/routes/locations';
import { index as moviesIndex, search as moviesSearch } from '@/routes/movies';
import { edit as settingsEdit } from '@/routes/settings';
import { index as ticketsIndex } from '@/routes/tickets';
import type { SharedProps } from '@/types';
import { MobileNavDrawer } from './MobileNavDrawer';

export type SidebarNavKey =
    | 'home'
    | 'tickets'
    | 'search'
    | 'movies'
    | 'settings'
    | 'locations';

export interface NavLinksOverride {
    home?: string;
    tickets?: string;
    search?: string;
    movies?: string;
    settings?: string;
    locations?: string;
    login?: string;
    register?: string;
    admin?: string;
}

export interface SidebarProps {
    activeNav?: SidebarNavKey;
    links?: NavLinksOverride;
    compact?: boolean;
    className?: string;
}

interface ClientNavItem {
    key: SidebarNavKey;
    label: string;
    href: string;
    tone?: SidebarNavTone;
    icon: ReactNode;
}

function HomeSeatIcon() {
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
            <path d="M5 10V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3" />
            <path d="M3 12a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5Z" />
            <path d="M7 19v2M17 19v2" />
        </svg>
    );
}

function MoviesReelIcon() {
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
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="7.5" r="1.25" />
            <circle cx="16.5" cy="12" r="1.25" />
            <circle cx="12" cy="16.5" r="1.25" />
            <circle cx="7.5" cy="12" r="1.25" />
        </svg>
    );
}

function SearchIcon() {
    return (
        <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <circle cx="11" cy="11" r="6.5" />
            <path d="m20 20-4.2-4.2" />
        </svg>
    );
}

function LocationPinIcon() {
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
            <path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z" />
            <circle cx="12" cy="11" r="2.25" />
        </svg>
    );
}

function TicketIcon() {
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
            <path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4V7Z" />
            <path d="M9 9v6" />
        </svg>
    );
}

function SettingsIcon() {
    return (
        <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
        </svg>
    );
}

function AdminShieldIcon() {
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
            <path d="M12 3 4.5 6.5v5.25c0 4.6 3.2 8.85 7.5 10 4.3-1.15 7.5-5.4 7.5-10V6.5L12 3Z" />
            <path d="m9.5 12 1.75 1.75 3.5-3.75" />
        </svg>
    );
}

function LoginIcon() {
    return (
        <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
            <polyline points="10 17 15 12 10 7" />
            <line x1="15" y1="12" x2="3" y2="12" />
        </svg>
    );
}

export function Sidebar({
    activeNav,
    links,
    compact = false,
    className,
}: SidebarProps) {
    const { url, props } = usePage<SharedProps>();
    const { collapsed, toggleCollapsed } = useSidebarCollapsed(
        CLIENT_SIDEBAR_STORAGE_KEY,
    );
    const [mobileOpen, setMobileOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const profileMenuRef = useRef<HTMLDivElement>(null);
    const hamburgerRef = useRef<HTMLButtonElement>(null);
    const mobileDrawerId = useId();

    const closeMobileDrawer = useCallback(() => {
        setMobileOpen(false);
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

    // Close collapsed profile popover whenever sidebar expands.
    useEffect(() => {
        if (!collapsed) {
            setProfileOpen(false);
        }
    }, [collapsed]);

    const user = props.auth?.user ?? null;
    const isAdmin = user?.role === 'admin';
    const activeCinema = props.activeCinema ?? null;

    const resolvedLinks = {
        home: links?.home ?? home.url(),
        tickets: links?.tickets ?? ticketsIndex.url(),
        search: links?.search ?? moviesSearch.url(),
        movies: links?.movies ?? moviesIndex.url(),
        settings: links?.settings ?? settingsEdit.url(),
        locations: links?.locations ?? locationsIndex.url(),
        login: links?.login ?? login.url(),
        register: links?.register ?? register.url(),
        admin: links?.admin ?? adminDashboard.url(),
    };

    const resolveActiveNav = (): SidebarNavKey => {
        if (activeNav) {
            return activeNav;
        }
        if (url === '/' || url.startsWith('/?')) {
            return 'home';
        }
        if (url.startsWith('/search') || url.startsWith('/movies/search')) {
            return 'search';
        }
        if (url.startsWith('/movies')) {
            return 'movies';
        }
        if (url.startsWith('/locations')) {
            return 'locations';
        }
        if (url.startsWith('/tickets') || url.startsWith('/bookings')) {
            return 'tickets';
        }
        if (url.startsWith('/settings')) {
            return 'settings';
        }
        return 'home';
    };

    const currentActive = resolveActiveNav();

    const mainNavItems: ClientNavItem[] = [
        {
            key: 'home',
            label: isAdmin ? 'Pratinjau Jadwal' : 'Pesan Tiket',
            href: resolvedLinks.home,
            icon: <HomeSeatIcon />,
        },
        {
            key: 'movies',
            label: 'Film',
            href: resolvedLinks.movies,
            icon: <MoviesReelIcon />,
        },
        {
            key: 'search',
            label: 'Pencarian',
            href: resolvedLinks.search,
            icon: <SearchIcon />,
        },
        {
            key: 'locations',
            label: 'Lokasi Bioskop',
            href: resolvedLinks.locations,
            tone: 'secondary',
            icon: <LocationPinIcon />,
        },
        ...(!isAdmin
            ? [
                  {
                      key: 'tickets' as const,
                      label: 'Tiket Saya',
                      href: resolvedLinks.tickets,
                      icon: <TicketIcon />,
                  },
              ]
            : []),
    ];

    return (
        <>
            {/* Mobile Top Header (< lg) */}
            <header className="sticky top-0 z-30 flex h-14 w-full shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-3 backdrop-blur-md lg:hidden">
                <div className="flex min-w-0 items-center gap-2.5">
                    <button
                        ref={hamburgerRef}
                        type="button"
                        onClick={() => setMobileOpen(true)}
                        aria-expanded={mobileOpen}
                        aria-controls={mobileDrawerId}
                        aria-label="Buka menu navigasi"
                        className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] focus-ring transition-colors hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)]"
                    >
                        <HamburgerIcon />
                    </button>

                    <Link
                        href={resolvedLinks.home}
                        className="flex min-w-0 items-center gap-2 rounded-[10px] pr-1 focus-ring"
                    >
                        <BrandShieldMark size="sm" />
                        <div className="min-w-0">
                            <p className="truncate font-display text-sm leading-tight font-bold text-[var(--text-primary)]">
                                {activeCinema
                                    ? activeCinema.name
                                    : 'Cinema Ticket'}
                            </p>
                            {activeCinema && (
                                <p className="truncate text-[10px] leading-tight text-[var(--text-muted)]">
                                    {activeCinema.city}
                                </p>
                            )}
                        </div>
                    </Link>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                    <ThemeToggle variant="icon" size="sm" />

                    {user ? (
                        isAdmin ? (
                            <Link
                                href={resolvedLinks.admin}
                                aria-label="Panel Admin"
                                className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--status-danger-border)] bg-[var(--accent-primary-soft)] px-2.5 text-xs font-semibold text-[var(--accent-primary-ink)] focus-ring transition-colors hover:bg-[var(--bg-elevated)]"
                            >
                                <AdminShieldIcon />
                                <span className="xs:inline hidden sm:inline">
                                    Admin
                                </span>
                            </Link>
                        ) : (
                            <Link
                                href={resolvedLinks.tickets}
                                aria-label="Tiket Saya"
                                className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs font-semibold text-[var(--text-primary)] focus-ring transition-colors hover:border-[var(--border-control)] hover:bg-[var(--bg-elevated)]"
                            >
                                <TicketIcon />
                                <span className="xs:inline hidden sm:inline">
                                    Tiket
                                </span>
                            </Link>
                        )
                    ) : (
                        <Link
                            href={resolvedLinks.login}
                            className="inline-flex h-9 items-center justify-center rounded-[10px] bg-[var(--accent-primary)] px-3 text-xs font-semibold text-[var(--text-on-accent)] shadow-[var(--shadow-primary-glow)] focus-ring transition-colors hover:bg-[var(--accent-primary-hover)]"
                        >
                            Masuk
                        </Link>
                    )}
                </div>
            </header>

            {/* Mobile Left Slide-Over Navigation Drawer (< lg) */}
            <MobileNavDrawer
                id={mobileDrawerId}
                open={mobileOpen}
                onClose={closeMobileDrawer}
                returnFocusRef={hamburgerRef}
                ariaLabel="Menu navigasi pembeli"
                header={
                    <Link
                        href={resolvedLinks.home}
                        onClick={closeMobileDrawer}
                        className="flex min-w-0 items-center gap-2.5 rounded-[10px]"
                    >
                        <BrandShieldMark size="sm" />
                        <div className="min-w-0">
                            <p className="truncate font-display text-sm leading-tight font-bold text-[var(--text-primary)]">
                                Cinema Ticket
                            </p>
                            <p className="truncate text-[11px] leading-tight text-[var(--text-muted)]">
                                {activeCinema
                                    ? `${activeCinema.name} · ${activeCinema.city}`
                                    : 'Pesan tiket bioskop'}
                            </p>
                        </div>
                    </Link>
                }
                footer={
                    user ? (
                        <div className="space-y-2.5">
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
                    ) : (
                        <div className="grid grid-cols-2 gap-2">
                            <Link
                                href={resolvedLinks.login}
                                onClick={closeMobileDrawer}
                                className="inline-flex h-10 items-center justify-center rounded-[10px] bg-[var(--accent-primary)] px-3 text-xs font-semibold text-[var(--text-on-accent)] shadow-[var(--shadow-primary-glow)] focus-ring transition-colors hover:bg-[var(--accent-primary-hover)]"
                            >
                                Masuk
                            </Link>
                            <Link
                                href={resolvedLinks.register}
                                onClick={closeMobileDrawer}
                                className="inline-flex h-10 items-center justify-center rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] focus-ring transition-colors hover:bg-[var(--bg-subtle)]"
                            >
                                Daftar
                            </Link>
                        </div>
                    )
                }
            >
                <div className="space-y-5">
                    <div>
                        <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-[0.02em] text-[var(--text-muted)]">
                            Jelajahi &amp; Tiket
                        </p>
                        <nav
                            aria-label="Navigasi utama mobile"
                            className="space-y-1"
                        >
                            {mainNavItems.map((item) => (
                                <SidebarNavItem
                                    key={item.key}
                                    href={item.href}
                                    label={item.label}
                                    icon={item.icon}
                                    tone={item.tone}
                                    active={currentActive === item.key}
                                    onClick={closeMobileDrawer}
                                />
                            ))}
                        </nav>
                    </div>

                    <div>
                        <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-[0.02em] text-[var(--text-muted)]">
                            Akun &amp; Tampilan
                        </p>
                        <div className="space-y-1">
                            {user?.role === 'admin' && (
                                <SidebarNavItem
                                    href={resolvedLinks.admin}
                                    label="Panel Admin"
                                    icon={<AdminShieldIcon />}
                                    tone="admin"
                                    onClick={closeMobileDrawer}
                                />
                            )}
                            <SidebarNavItem
                                href={resolvedLinks.settings}
                                label="Pengaturan"
                                icon={<SettingsIcon />}
                                active={currentActive === 'settings'}
                                onClick={closeMobileDrawer}
                            />
                        </div>
                        <div className="mt-3 px-1">
                            <ThemeToggle variant="segmented" size="sm" />
                        </div>
                    </div>
                </div>
            </MobileNavDrawer>

            {/* Desktop Collapsible Rail (>= lg) */}
            <aside
                aria-label="Navigasi samping pembeli"
                className={cn(
                    'hidden shrink-0 flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-[width] duration-200 ease-[cubic-bezier(0.2,0,0,1)] lg:flex lg:rounded-l-[24px]',
                    collapsed ? 'w-[72px] px-3' : 'w-[240px] px-4',
                    compact ? 'py-4' : 'py-5',
                    className,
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
                            href={resolvedLinks.home}
                            aria-label="Beranda Cinema Ticket"
                            className={cn(
                                'flex min-w-0 items-center rounded-[12px] focus-ring',
                                collapsed ? 'justify-center' : 'gap-2.5 pr-1',
                            )}
                        >
                            <BrandShieldMark />
                            {!collapsed && (
                                <div className="min-w-0">
                                    <p className="truncate font-display text-sm leading-tight font-bold whitespace-nowrap text-[var(--text-primary)]">
                                        Cinema Ticket
                                    </p>
                                    <p className="truncate text-[11px] leading-tight whitespace-nowrap text-[var(--text-muted)]">
                                        {activeCinema
                                            ? activeCinema.name
                                            : 'Pesan Tiket'}
                                    </p>
                                </div>
                            )}
                        </Link>

                        <SidebarCollapseToggle
                            collapsed={collapsed}
                            onToggle={toggleCollapsed}
                        />
                    </div>

                    {/* Main Navigation */}
                    <div>
                        {!collapsed && (
                            <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-[0.02em] whitespace-nowrap text-[var(--text-muted)]">
                                Jelajahi &amp; Tiket
                            </p>
                        )}
                        <nav aria-label="Navigasi utama" className="space-y-1">
                            {mainNavItems.map((item) => (
                                <SidebarNavItem
                                    key={item.key}
                                    href={item.href}
                                    label={item.label}
                                    icon={item.icon}
                                    tone={item.tone}
                                    active={currentActive === item.key}
                                    collapsed={collapsed}
                                />
                            ))}
                        </nav>
                    </div>
                </div>

                {/* Bottom Utility, ThemeToggle, and Account Summary */}
                <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3.5">
                    {user?.role === 'admin' && (
                        <SidebarNavItem
                            href={resolvedLinks.admin}
                            label="Panel Admin"
                            icon={<AdminShieldIcon />}
                            tone="admin"
                            collapsed={collapsed}
                        />
                    )}

                    <SidebarNavItem
                        href={resolvedLinks.settings}
                        label="Pengaturan"
                        icon={<SettingsIcon />}
                        active={currentActive === 'settings'}
                        collapsed={collapsed}
                    />

                    <div
                        className={cn(
                            'flex pt-0.5',
                            collapsed ? 'justify-center' : 'w-full',
                        )}
                    >
                        {collapsed ? (
                            <ThemeToggle variant="icon" size="md" showTooltip />
                        ) : (
                            <ThemeToggle variant="segmented" size="sm" />
                        )}
                    </div>

                    {/* Account Card / Login-Register */}
                    {user ? (
                        collapsed ? (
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
                                    aria-label={`Menu akun ${user.name}`}
                                    className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] focus-ring transition-colors hover:border-[var(--border-control)]"
                                >
                                    <UserAvatar user={user} size="sm" />
                                </button>

                                <SidebarTooltip
                                    label={`Akun · ${user.name}`}
                                    show={!profileOpen}
                                />

                                {profileOpen && (
                                    <div
                                        role="menu"
                                        className="absolute bottom-0 left-[calc(100%+10px)] z-50 w-56 rounded-[16px] border border-[var(--border-control)] bg-[var(--bg-elevated)] p-2 shadow-[var(--shadow-elevated)]"
                                    >
                                        <div className="border-b border-[var(--border-subtle)] px-2.5 py-2">
                                            <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                                                {user.name}
                                            </p>
                                            <p className="truncate text-[11px] text-[var(--text-muted)]">
                                                {user.email}
                                            </p>
                                        </div>
                                        <div className="mt-1.5 space-y-0.5">
                                            {!isAdmin && (
                                                <Link
                                                    href={resolvedLinks.tickets}
                                                    onClick={() =>
                                                        setProfileOpen(false)
                                                    }
                                                    className="block rounded-[10px] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] focus-ring transition-colors hover:bg-[var(--bg-subtle)]"
                                                >
                                                    Tiket Saya
                                                </Link>
                                            )}
                                            <Link
                                                href={resolvedLinks.settings}
                                                onClick={() =>
                                                    setProfileOpen(false)
                                                }
                                                className="block rounded-[10px] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] focus-ring transition-colors hover:bg-[var(--bg-subtle)]"
                                            >
                                                Pengaturan Akun
                                            </Link>
                                            {user.role === 'admin' && (
                                                <Link
                                                    href={resolvedLinks.admin}
                                                    onClick={() =>
                                                        setProfileOpen(false)
                                                    }
                                                    className="block rounded-[10px] px-2.5 py-1.5 text-xs font-semibold text-[var(--accent-primary-ink)] focus-ring transition-colors hover:bg-[var(--accent-primary-soft)]"
                                                >
                                                    Panel Admin
                                                </Link>
                                            )}
                                            <div className="my-1 border-t border-[var(--border-subtle)]" />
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
                            <div className="flex items-center gap-2 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2">
                                <Link
                                    href={resolvedLinks.settings}
                                    className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[8px] p-0.5 focus-ring transition-colors hover:opacity-90"
                                >
                                    <UserAvatar user={user} size="sm" />
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-xs leading-tight font-semibold text-[var(--text-primary)]">
                                            {user.name}
                                        </p>
                                        <p className="truncate text-[11px] leading-tight text-[var(--text-muted)]">
                                            {user.email}
                                        </p>
                                    </div>
                                </Link>
                                <Link
                                    href={logout.url()}
                                    method="post"
                                    as="button"
                                    aria-label="Keluar dari akun"
                                    className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[8px] text-[var(--text-muted)] focus-ring transition-colors hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger-text)]"
                                >
                                    <LogoutIcon />
                                </Link>
                            </div>
                        )
                    ) : collapsed ? (
                        <div className="group relative flex justify-center pt-0.5">
                            <Link
                                href={resolvedLinks.login}
                                aria-label="Masuk ke akun"
                                className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] bg-[var(--accent-primary)] text-[var(--text-on-accent)] shadow-[var(--shadow-primary-glow)] focus-ring transition-colors hover:bg-[var(--accent-primary-hover)]"
                            >
                                <LoginIcon />
                            </Link>
                            <SidebarTooltip label="Masuk / Daftar" show />
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-2 pt-0.5">
                            <Link
                                href={resolvedLinks.login}
                                className="inline-flex h-9 items-center justify-center rounded-[10px] bg-[var(--accent-primary)] px-2.5 text-xs font-semibold whitespace-nowrap text-[var(--text-on-accent)] shadow-[var(--shadow-primary-glow)] focus-ring transition-colors hover:bg-[var(--accent-primary-hover)]"
                            >
                                Masuk
                            </Link>
                            <Link
                                href={resolvedLinks.register}
                                className="inline-flex h-9 items-center justify-center rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-elevated)] px-2.5 text-xs font-semibold whitespace-nowrap text-[var(--text-primary)] focus-ring transition-colors hover:border-[var(--border-control-hover)] hover:bg-[var(--bg-subtle)]"
                            >
                                Daftar
                            </Link>
                        </div>
                    )}
                </div>
            </aside>
        </>
    );
}
