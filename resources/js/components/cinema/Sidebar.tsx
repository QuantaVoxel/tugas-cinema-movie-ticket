import { Link, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { home, login, register } from '@/routes';
import { dashboard as adminDashboard } from '@/routes/admin';
import { index as locationsIndex } from '@/routes/locations';
import { index as moviesIndex, search as moviesSearch } from '@/routes/movies';
import { edit as settingsEdit } from '@/routes/settings';
import { index as ticketsIndex } from '@/routes/tickets';
import type { SharedProps } from '@/types';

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

export interface NavButtonProps {
    href: string;
    label: string;
    active?: boolean;
    variant?: 'default' | 'location';
    icon: ReactNode;
    className?: string;
}

export function NavButton({
    href,
    label,
    active = false,
    variant = 'default',
    icon,
    className,
}: NavButtonProps) {
    const isLocation = variant === 'location';

    return (
        <div className="relative flex w-full items-center justify-center">
            {active && (
                <span
                    aria-hidden="true"
                    className="absolute left-0 hidden h-5 w-[3px] rounded-r-full bg-[#E8402F] lg:block"
                />
            )}
            <Link
                href={href}
                aria-label={label}
                aria-current={active ? 'page' : undefined}
                title={label}
                className={cn(
                    'inline-flex h-11 w-11 items-center justify-center rounded-[12px] transition-all duration-150 ease-out hover:-translate-y-px active:translate-y-0',
                    isLocation
                        ? 'bg-[#6DBFE6] text-white shadow-[0_6px_14px_rgba(109,191,230,0.35)] hover:bg-[#5BB4DF]'
                        : active
                          ? 'bg-[#F3F4F6] text-[#E8402F]'
                          : 'bg-[#F3F4F6] text-[#2B2E35] hover:bg-[#E8E9EC]',
                    className,
                )}
            >
                {icon}
            </Link>
        </div>
    );
}

function ShieldLogo() {
    return (
        <svg
            width="34"
            height="34"
            viewBox="0 0 36 36"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            <path
                d="M18 3.5L6.5 8v8.4c0 7.2 4.8 13.7 11.5 15.6 6.7-1.9 11.5-8.4 11.5-15.6V8L18 3.5Z"
                stroke="#E8402F"
                strokeOpacity="0.3"
                strokeWidth="1.25"
            />
            <path
                d="M18 6.2L9 9.7v6.6c0 5.6 3.7 10.7 9 12.2 5.3-1.5 9-6.6 9-12.2V9.7L18 6.2Z"
                fill="#E8402F"
            />
            <path
                d="M13.5 21V13.8h1.9l2.6 4.2 2.6-4.2h1.9V21h-1.7v-4.3l-2.1 3.3h-1.4l-2.1-3.3V21h-1.7Z"
                fill="#FFFFFF"
            />
        </svg>
    );
}

export function Sidebar({
    activeNav = 'home',
    links,
    compact = false,
    className,
}: SidebarProps) {
    const { url, props } = usePage<SharedProps>();
    const [profileOpen, setProfileOpen] = useState(false);
    const profileMenuRef = useRef<HTMLDivElement>(null);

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

    const user = props.auth?.user ?? null;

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

    const isNavActive = (key: SidebarNavKey, href: string) => {
        if (activeNav !== 'home') {
            return activeNav === key;
        }
        if (key === 'tickets' && url === '/') {
            return true;
        }
        return url.startsWith(href);
    };

    const navItems: Array<{
        key: SidebarNavKey;
        label: string;
        href: string;
        variant?: 'default' | 'location';
        icon: (active: boolean) => ReactNode;
    }> = [
        {
            key: 'tickets',
            label: 'Tickets',
            href: resolvedLinks.tickets,
            icon: (active) => (
                <svg
                    width="19"
                    height="19"
                    viewBox="0 0 24 24"
                    fill={active ? 'currentColor' : 'none'}
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4V7Z" />
                    <path
                        d="M9 9v6"
                        stroke={active ? '#FFFFFF' : 'currentColor'}
                    />
                </svg>
            ),
        },
        {
            key: 'search',
            label: 'Search',
            href: resolvedLinks.search,
            icon: () => (
                <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.65"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <circle cx="11" cy="11" r="6.5" />
                    <path d="m20 20-4.2-4.2" />
                </svg>
            ),
        },
        {
            key: 'movies',
            label: 'Movies',
            href: resolvedLinks.movies,
            icon: () => (
                <svg
                    width="19"
                    height="19"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.55"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <circle cx="12" cy="12" r="8.5" />
                    <circle cx="12" cy="7.5" r="1.2" />
                    <circle cx="16.5" cy="12" r="1.2" />
                    <circle cx="12" cy="16.5" r="1.2" />
                    <circle cx="7.5" cy="12" r="1.2" />
                </svg>
            ),
        },
        {
            key: 'settings',
            label: 'Settings',
            href: resolvedLinks.settings,
            icon: () => (
                <svg
                    width="19"
                    height="19"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.55"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
                </svg>
            ),
        },
        {
            key: 'locations',
            label: 'Locations',
            href: resolvedLinks.locations,
            variant: 'location',
            icon: () => (
                <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                >
                    <path d="M12 2.5a7 7 0 0 0-7 7c0 4.7 5.6 10.6 6.4 11.4a.85.85 0 0 0 1.2 0C13.4 20.1 19 14.2 19 9.5a7 7 0 0 0-7-7Zm0 9.6a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2Z" />
                </svg>
            ),
        },
    ];

    return (
        <>
            {/* Desktop Sidebar (88px default / 76px compact) */}
            <aside
                className={cn(
                    'hidden shrink-0 flex-col items-center justify-between border-r border-[#EEF0F2] bg-white lg:flex',
                    compact ? 'w-[76px] py-5' : 'w-[88px] py-6',
                    className,
                )}
            >
                <Link
                    href={resolvedLinks.home}
                    aria-label="Beranda Cinema Ticket"
                    className="inline-flex items-center justify-center rounded-[12px] p-1 transition-transform duration-150 hover:scale-105"
                >
                    <ShieldLogo />
                </Link>

                <nav
                    aria-label="Navigasi utama"
                    className={cn(
                        'flex w-full flex-col items-center',
                        compact ? 'gap-3' : 'gap-4',
                    )}
                >
                    {navItems.map((item) => {
                        const active = isNavActive(item.key, item.href);

                        return (
                            <NavButton
                                key={item.key}
                                href={item.href}
                                label={item.label}
                                active={active}
                                variant={item.variant}
                                icon={item.icon(active)}
                            />
                        );
                    })}
                </nav>

                {/* Bottom User Card */}
                <div ref={profileMenuRef} className="relative">
                    <div className="flex w-11 flex-col items-center gap-2 rounded-[12px] bg-[#F3F4F6] py-2.5">
                        <button
                            type="button"
                            onClick={() => setProfileOpen((prev) => !prev)}
                            aria-expanded={profileOpen}
                            aria-label="Menu akun pengguna"
                            className="inline-flex h-5 w-7 cursor-pointer items-center justify-center rounded-[6px] text-[#8A8F98] transition-colors hover:text-[#23262D]"
                        >
                            <svg
                                width="14"
                                height="4"
                                viewBox="0 0 16 4"
                                fill="currentColor"
                                aria-hidden="true"
                            >
                                <circle cx="2" cy="2" r="1.5" />
                                <circle cx="8" cy="2" r="1.5" />
                                <circle cx="14" cy="2" r="1.5" />
                            </svg>
                        </button>

                        <Link
                            href={
                                user
                                    ? resolvedLinks.settings
                                    : resolvedLinks.login
                            }
                            aria-label={user ? user.name : 'Masuk ke akun'}
                            className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-[8px] bg-[#E8E9EC] text-[10px] font-bold text-[#23262D]"
                        >
                            {user?.avatar_url ? (
                                <img
                                    src={user.avatar_url}
                                    alt={user.name}
                                    className="h-full w-full object-cover"
                                />
                            ) : user ? (
                                user.name.slice(0, 2).toUpperCase()
                            ) : (
                                <svg
                                    width="14"
                                    height="14"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.75"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    <circle cx="12" cy="8" r="4" />
                                    <path d="M5 20a7 7 0 0 1 14 0" />
                                </svg>
                            )}
                        </Link>
                    </div>

                    {profileOpen && (
                        <div
                            role="menu"
                            className="absolute bottom-0 left-14 z-30 w-48 rounded-[16px] border border-[#EEF0F2] bg-white p-2 shadow-[0_18px_45px_rgba(30,40,60,0.14)]"
                        >
                            {user ? (
                                <>
                                    <div className="border-b border-[#EEF0F2] px-2.5 py-2">
                                        <p className="truncate text-xs font-bold text-[#23262D]">
                                            {user.name}
                                        </p>
                                        <p className="truncate text-[11px] text-[#8A8F98]">
                                            {user.email}
                                        </p>
                                    </div>
                                    <div className="mt-1 space-y-0.5">
                                        <Link
                                            href={resolvedLinks.tickets}
                                            onClick={() =>
                                                setProfileOpen(false)
                                            }
                                            className="block rounded-[10px] px-2.5 py-1.5 text-xs font-medium text-[#23262D] hover:bg-[#F3F4F6]"
                                        >
                                            Tiket Saya
                                        </Link>
                                        <Link
                                            href={resolvedLinks.settings}
                                            onClick={() =>
                                                setProfileOpen(false)
                                            }
                                            className="block rounded-[10px] px-2.5 py-1.5 text-xs font-medium text-[#23262D] hover:bg-[#F3F4F6]"
                                        >
                                            Pengaturan Akun
                                        </Link>
                                        {user.role === 'admin' && (
                                            <Link
                                                href={resolvedLinks.admin}
                                                onClick={() =>
                                                    setProfileOpen(false)
                                                }
                                                className="block rounded-[10px] px-2.5 py-1.5 text-xs font-semibold text-[#E8402F] hover:bg-[#FFF5F4]"
                                            >
                                                Panel Admin
                                            </Link>
                                        )}
                                    </div>
                                </>
                            ) : (
                                <div className="space-y-1">
                                    <Link
                                        href={resolvedLinks.login}
                                        onClick={() => setProfileOpen(false)}
                                        className="block rounded-[10px] bg-[#E8402F] px-3 py-2 text-center text-xs font-semibold text-white"
                                    >
                                        Masuk
                                    </Link>
                                    <Link
                                        href={resolvedLinks.register}
                                        onClick={() => setProfileOpen(false)}
                                        className="block rounded-[10px] px-3 py-1.5 text-center text-xs font-medium text-[#6B7078] hover:bg-[#F3F4F6]"
                                    >
                                        Daftar Akun
                                    </Link>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </aside>

            {/* Mobile Bottom Navigation (<1024px) */}
            <nav
                aria-label="Navigasi bawah mobile"
                className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-[#EEF0F2] bg-white/95 px-2 py-2.5 backdrop-blur-sm lg:hidden"
            >
                {navItems.map((item) => {
                    const active = isNavActive(item.key, item.href);
                    const isLocation = item.variant === 'location';

                    return (
                        <Link
                            key={item.key}
                            href={item.href}
                            aria-label={item.label}
                            aria-current={active ? 'page' : undefined}
                            className={cn(
                                'inline-flex h-10 w-10 items-center justify-center rounded-[12px] transition-colors',
                                isLocation
                                    ? 'bg-[#6DBFE6] text-white'
                                    : active
                                      ? 'bg-[#F3F4F6] text-[#E8402F]'
                                      : 'text-[#6B7078] hover:bg-[#F3F4F6]',
                            )}
                        >
                            {item.icon(active)}
                        </Link>
                    );
                })}
                <Link
                    href={user ? resolvedLinks.settings : resolvedLinks.login}
                    aria-label={user ? user.name : 'Masuk'}
                    className="inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-[12px] bg-[#F3F4F6] text-xs font-bold text-[#23262D]"
                >
                    {user?.avatar_url ? (
                        <img
                            src={user.avatar_url}
                            alt={user.name}
                            className="h-7 w-7 rounded-[8px] object-cover"
                        />
                    ) : user ? (
                        user.name.slice(0, 2).toUpperCase()
                    ) : (
                        <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.75"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <circle cx="12" cy="8" r="4" />
                            <path d="M5 20a7 7 0 0 1 14 0" />
                        </svg>
                    )}
                </Link>
            </nav>
        </>
    );
}
