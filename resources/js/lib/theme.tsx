import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useSyncExternalStore,
    type ReactNode,
} from 'react';

export type ThemeMode = 'dark' | 'light';

export const THEME_STORAGE_KEY = 'cinema-ticket:theme';
export const DEFAULT_THEME: ThemeMode = 'dark';

interface ThemeContextValue {
    theme: ThemeMode;
    isDark: boolean;
    setTheme: (theme: ThemeMode) => void;
    toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const listeners = new Set<() => void>();

function isValidTheme(value: string | null): value is ThemeMode {
    return value === 'dark' || value === 'light';
}

function readStoredTheme(): ThemeMode {
    if (typeof window === 'undefined') {
        return DEFAULT_THEME;
    }

    try {
        const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (isValidTheme(stored)) {
            return stored;
        }
    } catch {
        // Ignore storage access errors in restricted environments.
    }

    return DEFAULT_THEME;
}

function readDomTheme(): ThemeMode {
    if (typeof document === 'undefined') {
        return DEFAULT_THEME;
    }

    const attr = document.documentElement.getAttribute('data-theme');
    if (isValidTheme(attr)) {
        return attr;
    }

    return readStoredTheme();
}

let currentTheme: ThemeMode = readDomTheme();

export function applyThemeToDocument(theme: ThemeMode): void {
    if (typeof document === 'undefined') {
        return;
    }

    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;

    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
        metaThemeColor.setAttribute(
            'content',
            theme === 'dark' ? '#0B0E14' : '#ECEFF5',
        );
    }
}

function commitTheme(nextTheme: ThemeMode, persist = true): void {
    currentTheme = nextTheme;
    applyThemeToDocument(nextTheme);

    if (persist && typeof window !== 'undefined') {
        try {
            window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
        } catch {
            // Ignore storage write errors in restricted environments.
        }
    }

    for (const listener of listeners) {
        listener();
    }
}

function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

function getSnapshot(): ThemeMode {
    return currentTheme;
}

function getServerSnapshot(): ThemeMode {
    return DEFAULT_THEME;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
    const theme = useSyncExternalStore(
        subscribe,
        getSnapshot,
        getServerSnapshot,
    );

    useEffect(() => {
        const initial = readDomTheme();
        if (initial !== currentTheme) {
            commitTheme(initial, false);
        } else {
            applyThemeToDocument(initial);
        }

        const handleStorage = (event: StorageEvent) => {
            if (event.key !== THEME_STORAGE_KEY) {
                return;
            }

            const synced = isValidTheme(event.newValue)
                ? event.newValue
                : DEFAULT_THEME;
            commitTheme(synced, false);
        };

        window.addEventListener('storage', handleStorage);
        return () => {
            window.removeEventListener('storage', handleStorage);
        };
    }, []);

    const setTheme = useCallback((nextTheme: ThemeMode) => {
        commitTheme(nextTheme, true);
    }, []);

    const toggleTheme = useCallback(() => {
        commitTheme(currentTheme === 'dark' ? 'light' : 'dark', true);
    }, []);

    const value = useMemo<ThemeContextValue>(
        () => ({
            theme,
            isDark: theme === 'dark',
            setTheme,
            toggleTheme,
        }),
        [theme, setTheme, toggleTheme],
    );

    return (
        <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
    );
}

export function useTheme(): ThemeContextValue {
    const context = useContext(ThemeContext);
    const syncedTheme = useSyncExternalStore(
        subscribe,
        getSnapshot,
        getServerSnapshot,
    );

    const fallbackSetTheme = useCallback((nextTheme: ThemeMode) => {
        commitTheme(nextTheme, true);
    }, []);

    const fallbackToggleTheme = useCallback(() => {
        commitTheme(currentTheme === 'dark' ? 'light' : 'dark', true);
    }, []);

    return useMemo<ThemeContextValue>(() => {
        if (context) {
            return context;
        }

        return {
            theme: syncedTheme,
            isDark: syncedTheme === 'dark',
            setTheme: fallbackSetTheme,
            toggleTheme: fallbackToggleTheme,
        };
    }, [context, syncedTheme, fallbackSetTheme, fallbackToggleTheme]);
}
