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
    default: 'max-w-[1040px]',
    wide: 'max-w-[1180px]',
    full: 'max-w-[1260px]',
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
                'min-h-screen px-0 py-0 pb-20 sm:px-5 sm:py-6 sm:pb-24 lg:flex lg:items-center lg:justify-center lg:px-6 lg:pb-6',
                viewportFit
                    ? 'lg:h-screen lg:overflow-hidden lg:py-5'
                    : 'lg:py-6',
            )}
        >
            <div
                className={cn(
                    'mx-auto flex w-full flex-col overflow-hidden bg-white shadow-[0_30px_80px_rgba(30,40,60,0.12)] sm:rounded-[28px] lg:flex-row',
                    SIZE_CLASSES[size],
                    viewportFit
                        ? 'lg:h-[calc(100vh-2.5rem)] lg:max-h-[820px] lg:min-h-[640px]'
                        : 'lg:min-h-[680px]',
                    className,
                )}
            >
                {sidebar ?? (
                    <Sidebar activeNav={activeNav} compact={viewportFit} />
                )}

                <main
                    className={cn(
                        'flex min-w-0 flex-1 flex-col bg-white',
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
                            'w-full shrink-0 border-t border-[#EEF0F2] bg-white lg:w-[278px] lg:border-t-0 lg:border-l',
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
