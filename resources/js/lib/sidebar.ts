import { useCallback, useEffect, useState } from 'react';

export const CLIENT_SIDEBAR_STORAGE_KEY = 'cinema-ticket:sidebar:client';
export const ADMIN_SIDEBAR_STORAGE_KEY = 'cinema-ticket:sidebar:admin';

export type SidebarCollapseState = 'expanded' | 'collapsed';

function readStoredCollapsed(
    storageKey: string,
    defaultCollapsed: boolean,
): boolean {
    if (typeof window === 'undefined') {
        return defaultCollapsed;
    }

    try {
        const stored = window.localStorage.getItem(storageKey);
        if (stored === 'collapsed') {
            return true;
        }
        if (stored === 'expanded') {
            return false;
        }
    } catch {
        // Ignore storage errors in restricted environments.
    }

    return defaultCollapsed;
}

export function useSidebarCollapsed(
    storageKey: string,
    defaultCollapsed = false,
): {
    collapsed: boolean;
    setCollapsed: (next: boolean) => void;
    toggleCollapsed: () => void;
} {
    const [collapsed, setCollapsedState] = useState<boolean>(() =>
        readStoredCollapsed(storageKey, defaultCollapsed),
    );

    useEffect(() => {
        setCollapsedState(readStoredCollapsed(storageKey, defaultCollapsed));

        const handleStorage = (event: StorageEvent) => {
            if (event.key !== storageKey) {
                return;
            }

            if (event.newValue === 'collapsed') {
                setCollapsedState(true);
            } else if (event.newValue === 'expanded') {
                setCollapsedState(false);
            } else {
                setCollapsedState(defaultCollapsed);
            }
        };

        window.addEventListener('storage', handleStorage);
        return () => {
            window.removeEventListener('storage', handleStorage);
        };
    }, [storageKey, defaultCollapsed]);

    const setCollapsed = useCallback(
        (next: boolean) => {
            setCollapsedState(next);

            if (typeof window === 'undefined') {
                return;
            }

            const value: SidebarCollapseState = next ? 'collapsed' : 'expanded';
            try {
                window.localStorage.setItem(storageKey, value);
            } catch {
                // Ignore storage errors in restricted environments.
            }
        },
        [storageKey],
    );

    const toggleCollapsed = useCallback(() => {
        setCollapsedState((prev) => {
            const next = !prev;
            if (typeof window !== 'undefined') {
                const value: SidebarCollapseState = next
                    ? 'collapsed'
                    : 'expanded';
                try {
                    window.localStorage.setItem(storageKey, value);
                } catch {
                    // Ignore storage errors in restricted environments.
                }
            }
            return next;
        });
    }, [storageKey]);

    return {
        collapsed,
        setCollapsed,
        toggleCollapsed,
    };
}
