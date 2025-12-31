'use client'

import { useAuth } from '@/app/contexts/AuthContext';
import { ReactNode } from 'react';

export function AuthGuard({ 
  children, 
  fallback 
}: { 
  children: ReactNode; 
  fallback?: boolean;
}) {
  const { user, loading } = useAuth();

  // 如果正在加载，返回 null（避免显示两个页面）
  if (loading) {
    return null;
  }

  if (fallback) {
    return !user ? <>{children}</> : null;
  }

  return user ? <>{children}</> : null;
}