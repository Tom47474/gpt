'use client';

import axios from "@/lib/axios";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
// AuthContext 用于管理用户认证状态
// 提供用户认证状态、加载状态、登录、注册、登出、刷新用户信息等功能
export interface User {
    id: number;
    email: string;
    firstName?: string | null;
    lastName?: string | null;
    imageUrl?: string | null;
}
interface AuthContextType {
    user: User | null;
    loading: boolean;
    signIn: (email: string, password: string) => Promise<void>;
    signUp: (email: string, password: string, firstName?: string, lastName?: string) => Promise<void>;
    signOut: () => Promise<void>;
    refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    const refreshUser = async () => {
        try {
            const response = await axios.get('/api/auth/me');
            setUser(response.data.user);
        } catch (error) {
            setUser(null);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        refreshUser();
    }, []);

    const signIn = async (email: string, password: string) => {
        const response = await axios.post('/api/auth/login', { email, password });
        setUser(response.data.user);
        router.refresh();
    }

    const signUp = async (email: string, password: string, firstName?: string, lastName?: string) => {
        const response = await axios.post('/api/auth/register', { email, password, firstName, lastName });
        setUser(response.data.user);
        router.refresh();
    };

    const signOut = async () => {
        await axios.post('/api/auth/logout');
        setUser(null);
        router.push('/');
        router.refresh();
    };

    return (
        <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut, refreshUser }}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
      throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
  }