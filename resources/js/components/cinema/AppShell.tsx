import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Sidebar, type SidebarNavKey } from './Sidebar';

export type AppShellSize = 'default' | 'wide' | 'full';

export interface AppShellProps {
    activeNav?: SidebarNavKey;
    sidebar?: ReactNode;
    detailPanel?: ReactNode;
    children: ReactNode;
    className?: string;
    size?: AppShellSize;
    viewportFit?: boolean;
    mainClassName?: string;
    detailPanelClassName?: string;
}

const SIZE_CLASSES: Record<AppShellSize, string> = {
    default: 'max-w-[1280px]',
    wide: 'max-w-[1440px]',
    full: 'max-w-none',
};

export function AppShell({
    activeNav = 'home',
    sidebar,
    detailPanel,
    children,
    className,
    size = 'default',
    viewportFit = false,
    mainClassName,
    detailPanelClassName,
}: AppShellProps) {
    return (
        <div
            className={cn(
                'min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] lg:flex lg:items-center lg:justify-center lg:px-5',
                viewportFit
                    ? 'lg:h-screen lg:overflow-hidden lg:py-4'
                    : 'lg:py-5',
            )}
        >
            <div
                className={cn(
                    'mx-auto flex min-h-screen w-full flex-col bg-[var(--bg-surface)] lg:min-h-[640px] lg:flex-row lg:rounded-[24px] lg:border lg:border-[var(--border-subtle)] lg:shadow-[var(--shadow-shell)]',
                    SIZE_CLASSES[size],
                    viewportFit && 'lg:h-[calc(100vh-2rem)] lg:min-h-[600px]',
                    className,
                )}
            >
                {sidebar ?? (
                    <Sidebar activeNav={activeNav} compact={viewportFit} />
                )}

                <main
                    className={cn(
                        'flex min-w-0 flex-1 flex-col overflow-x-clip bg-[var(--bg-surface)]',
                        !detailPanel && 'lg:rounded-r-[24px]',
                        viewportFit &&
                            'scrollbar-thin lg:min-h-0 lg:overflow-y-auto',
                        mainClassName,
                    )}
                >
                    {children}
                </main>

                {detailPanel && (
                    <aside
                        className={cn(
                            'w-full shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:w-[292px] lg:rounded-r-[24px] lg:border-t-0 lg:border-l xl:w-[312px]',
                            viewportFit &&
                                'scrollbar-thin lg:min-h-0 lg:overflow-y-auto',
                            detailPanelClassName,
                        )}
                    >
                        {detailPanel}
                    </aside>
                )}
            </div>
        </div>
    );
}
