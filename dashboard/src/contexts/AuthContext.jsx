import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, TOKEN_STORAGE_KEY } from '../api/api';

const AuthContext = createContext(null);
const SESSION_USER_KEY = 'observex_session_user';
const SESSION_HINT_KEY = 'observex_has_session';

function readCachedUser() {
    try {
        const raw = sessionStorage.getItem(SESSION_USER_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function writeCachedUser(nextUser) {
    try {
        if (nextUser) {
            sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(nextUser));
            localStorage.setItem(SESSION_HINT_KEY, '1');
        } else {
            sessionStorage.removeItem(SESSION_USER_KEY);
            localStorage.removeItem(SESSION_HINT_KEY);
        }
    } catch {
        // ignore storage errors
    }
}

function hasPersistedSession() {
    try {
        return Boolean(
            localStorage.getItem(TOKEN_STORAGE_KEY) ||
            localStorage.getItem(SESSION_HINT_KEY)
        );
    } catch {
        return false;
    }
}

export function AuthProvider({ children, onUnauthorized }) {
    const [user, setUserState] = useState(() => readCachedUser());
    const [isLoading, setIsLoading] = useState(() => {
        if (readCachedUser()) return false;
        return hasPersistedSession();
    });

    const setUser = useCallback((nextOrUpdater) => {
        setUserState((prev) => {
            const next = typeof nextOrUpdater === 'function' ? nextOrUpdater(prev) : nextOrUpdater;
            writeCachedUser(next);
            return next;
        });
    }, []);

    const fetchProfile = useCallback(async (signal) => {
        const response = await authApi.getProfile({ signal });
        setUser(response.data);
        return response.data;
    }, [setUser]);

    useEffect(() => {
        const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
        const isProtectedRoute =
            pathname.startsWith('/client') ||
            pathname.startsWith('/analytics') ||
            pathname.startsWith('/admin') ||
            pathname === '/settings' ||
            pathname === '/activity' ||
            pathname.startsWith('/integrations');

        if (!hasPersistedSession() && !readCachedUser() && !isProtectedRoute) {
            setIsLoading(false);
            return undefined;
        }

        const controller = new AbortController();
        let active = true;

        fetchProfile(controller.signal)
            .catch((err) => {
                if (active && err.name !== 'CanceledError' && err.name !== 'AbortError') {
                    setUser(null);
                    localStorage.removeItem(TOKEN_STORAGE_KEY);
                }
            })
            .finally(() => {
                if (active) {
                    setIsLoading(false);
                }
            });

        return () => {
            active = false;
            controller.abort();
        };
    }, [fetchProfile, setUser]);

    useEffect(() => {
        const handle401 = () => {
            localStorage.removeItem(TOKEN_STORAGE_KEY);
            setUser(null);
            onUnauthorized?.();
        };
        window.addEventListener('auth:unauthorized', handle401);
        return () => window.removeEventListener('auth:unauthorized', handle401);
    }, [onUnauthorized, setUser]);

    const login = useCallback(async (credentials) => {
        const response = await authApi.login(credentials);
        if (response.success) {
            await fetchProfile();
        }
        return response;
    }, [fetchProfile]);

    const logout = useCallback(async () => {
        try {
            await authApi.logout();
        } catch {
            // proceed with local logout
        }
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setUser(null);
        onUnauthorized?.();
    }, [onUnauthorized, setUser]);

    const refreshProfile = useCallback(() => fetchProfile(), [fetchProfile]);

    const value = useMemo(() => ({
        user,
        isLoading,
        isAuthenticated: !!user,
        isSuperAdmin: user?.role === 'super_admin',
        isClientAdmin: user?.role === 'client_admin',
        isClientViewer: user?.role === 'client_viewer',
        clientId: user?.clientId,
        login,
        logout,
        refreshProfile,
        setUser,
    }), [user, isLoading, login, logout, refreshProfile, setUser]);

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
    return ctx;
}
