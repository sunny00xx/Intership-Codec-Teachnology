'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { authApi, setAccessToken } from '@/lib/api';

interface User {
    id: string;
    email: string;
    name: string;
    role: string;
    avatarColor: string;
}

interface AuthContextType {
    user: User | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (name: string, email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const init = async () => {
            try {
                const res = await authApi.me();
                if (res.ok) {
                    const data = await res.json();
                    setUser(data);
                }
            } catch { }
            setLoading(false);
        };
        init();
    }, []);

    const login = async (email: string, password: string) => {
        const res = await authApi.login({ email, password });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Login failed');
        }
        const data = await res.json();
        setAccessToken(data.accessToken);
        setUser(data.user);
    };

    const register = async (name: string, email: string, password: string) => {
        const res = await authApi.register({ name, email, password });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Registration failed');
        }
        const data = await res.json();
        setAccessToken(data.accessToken);
        setUser(data.user);
    };

    const logout = async () => {
        await authApi.logout();
        setAccessToken(null);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
};
