import { useCallback, useEffect, useState } from 'react';

export type ThemePreference = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'small-steps:theme';

function readStoredPreference(): ThemePreference {
    if (typeof window === 'undefined') return 'system';
    try {
        const value = window.localStorage.getItem(STORAGE_KEY);
        if (value === 'light' || value === 'dark' || value === 'system') {
            return value;
        }
    } catch {
        // Ignore storage read failures in restricted contexts
    }
    return 'system';
}

function getSystemDark(): boolean {
    if (
        typeof window === 'undefined' ||
        typeof window.matchMedia !== 'function'
    ) {
        return false;
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function applyRootClass(preference: ThemePreference, systemDark: boolean) {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    if (preference === 'dark') {
        root.classList.add('dark');
    } else if (preference === 'light') {
        root.classList.add('light');
    } else if (systemDark) {
        root.classList.add('dark');
    }
}

export function useTheme() {
    const [preference, setPreferenceState] =
        useState<ThemePreference>(readStoredPreference);
    const [systemDark, setSystemDark] = useState<boolean>(getSystemDark);

    const isDark =
        preference === 'dark' || (preference === 'system' && systemDark);

    useEffect(() => {
        applyRootClass(preference, systemDark);
    }, [preference, systemDark]);

    useEffect(() => {
        if (
            typeof window === 'undefined' ||
            typeof window.matchMedia !== 'function'
        ) {
            return;
        }
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        const onChange = (event: MediaQueryListEvent) => {
            setSystemDark(event.matches);
        };
        mq.addEventListener('change', onChange);
        return () => mq.removeEventListener('change', onChange);
    }, []);

    const setPreference = useCallback((next: ThemePreference) => {
        setPreferenceState(next);
        try {
            window.localStorage.setItem(STORAGE_KEY, next);
        } catch {
            // Ignore storage write failures
        }
    }, []);

    const toggleTheme = useCallback(() => {
        setPreference(isDark ? 'light' : 'dark');
    }, [isDark, setPreference]);

    return {
        preference,
        isDark,
        setPreference,
        toggleTheme,
    };
}
