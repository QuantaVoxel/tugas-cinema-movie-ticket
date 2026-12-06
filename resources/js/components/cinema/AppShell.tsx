import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Sidebar, type SidebarNavKey } from './Sidebar';

export interface AppShellProps {
    activeNav?: SidebarNavKey;
    sidebar?: ReactNode;
    detailPanel?: ReactNode;
    children: ReactNode;
    className?: string;
}

export function AppShell({
    activeNav = 'home',
    sidebar,
    detailPanel,
    children,
    className,
}: AppShellProps) {
    return (
        <div className="min-h-screen px-0 py-0 pb-20 sm:px-6 sm:py-8 sm:pb-24 lg:flex lg:items-center lg:justify-center lg:px-8 lg:py-10 lg:pb-10">
            <div
                className={cn(
                    'mx-auto flex w-full max-w-[1040px] flex-col overflow-hidden bg-white shadow-[0_30px_80px_rgba(30,40,60,0.12)] sm:rounded-[28px] lg:min-h-[680px] lg:flex-row',
                    className,
                )}
            >
                {sidebar ?? <Sidebar activeNav={activeNav} />}

                <main className="flex min-w-0 flex-1 flex-col bg-white">
                    {children}
                </main>

                {detailPanel && (
                    <aside className="w-full shrink-0 border-t border-[#EEF0F2] bg-white lg:w-[278px] lg:border-t-0 lg:border-l">
                        {detailPanel}
                    </aside>
                )}
            </div>
        </div>
    );
}
