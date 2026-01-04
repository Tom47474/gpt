import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { cookies } from 'next/headers';


const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRES_IN = '7d';

export interface UserPayload {
    id: number;
    email: string;
    firstName?: string | null;
    lastName?: string | null;
    imageUrl?: string | null;
}

// 生成 JWT token
export function generateToken(payload: UserPayload): string {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

// 验证 JWT token
export function verifyToken(token: string): UserPayload | null {
    try {
        return jwt.verify(token, JWT_SECRET) as UserPayload;
    } catch (error) {
        return null;
    }
}

// 加密密码
export async function hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 10);
}

// 验证密码
export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
}

// 从请求中获取当前用户
export async function getCurrentUser(): Promise<UserPayload | null> {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth-token')?.value;

    if (!token) {
        return null;
    }

    return verifyToken(token);
}

// 设置认证 cookie
export async function setAuthCookie(token: string) {
    const cookieStore = await cookies();
    const useSecure = process.env.USE_HTTPS === 'true';
    cookieStore.set('auth-token', token, {
        httpOnly: true,
        secure: useSecure,
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7, // 7 days
        path: '/',
    });
}

// 清除认证 cookie
export async function clearAuthCookie() {
    const cookieStore = await cookies();
    cookieStore.delete('auth-token');
}