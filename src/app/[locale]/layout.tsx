'use client'

import {
  ClerkProvider,
  SignedIn,
  SignedOut
} from '@clerk/nextjs'

import { Geist, Geist_Mono } from 'next/font/google'
import '../globals.css'

import Navibar from '../../components/Navibar'
import QueryClientProvider from '../../components/QueryClientProvider'
import Header from '@/layouts/header'
import { useState, useEffect } from 'react'
import I18nProvider from '@/components/I18nProvider'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export default function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode,
  params: Promise<{ locale: string }> | { locale: string }
}>) {
  // 判断 params 是否是 Promise
  const isPromise = typeof params === 'object' && params !== null && 'then' in params
  
  // 初始化状态：如果是 Promise，使用默认值；如果不是，直接使用
  const [resolvedParams, setResolvedParams] = useState<{ locale: string }>(() => 
    isPromise ? { locale: 'zh' } : (params as { locale: string })
  )

  // 只在 params 是 Promise 时处理
  useEffect(() => {
    if (isPromise) {
      // 异步处理 Promise，避免同步 setState
      (params as Promise<{ locale: string }>).then((resolved) => {
        setResolvedParams(resolved)
      }).catch((error) => {
        console.error('Error resolving params:', error)
        setResolvedParams({ locale: 'zh' })
      })
    }
  }, [isPromise, params])

  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  // 监听打开侧边栏事件
  useEffect(() => {
    const handleOpenSidebar = () => {
      setSidebarOpen(true)
      setMobileSidebarOpen(true)
    }
    
    window.addEventListener('openSidebar', handleOpenSidebar)
    return () => {
      window.removeEventListener('openSidebar', handleOpenSidebar)
    }
  }, [])

  const locale = resolvedParams.locale || 'zh'


  return (
    <ClerkProvider>
      <QueryClientProvider>
        <I18nProvider>
            <html lang={locale}>
            <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
                <SignedIn>
                <div className="flex h-screen overflow-hidden relative">
                    {/* 移动端遮罩层 */}
                    {mobileSidebarOpen && (
                    <div 
                        className="fixed inset-0 bg-white/30 backdrop-blur-sm z-40 md:hidden"
                        onClick={() => setMobileSidebarOpen(false)}
                    />
                    )}

                    {/* 侧边栏 - 桌面端固定，移动端抽屉式 */}
                    <div className={`
                    bg-white border-r border-gray-200 flex-shrink-0 overflow-hidden
                    transition-all duration-300 ease-in-out
                    /* 桌面端样式 */
                    fixed md:static inset-y-0 left-0 z-50
                    /* 响应式宽度：移动端使用更窄的宽度，桌面端保持原有宽度 */
                    ${sidebarOpen ? 'w-3/5 md:w-64 max-w-xs md:max-w-none' : 'w-16'}
                    /* 移动端显示/隐藏 */
                    ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
                    `}>
                    <Navibar 
                        isCollapsed={!sidebarOpen}
                        onToggle={() => setSidebarOpen(!sidebarOpen)}
                        onClose={() => setMobileSidebarOpen(false)}
                    />
                    </div>
                    
                    {/* 主内容区 */}
                    <div className='flex-1 flex flex-col overflow-hidden w-full md:w-auto'>
                    {/* 移动端汉堡菜单按钮 */}
                    <button
                        onClick={() => {
                        setSidebarOpen(true)
                        setMobileSidebarOpen(true)
                        }}
                        className="md:hidden fixed top-4 left-4 z-30 p-2 bg-white rounded-lg shadow-lg hover:bg-gray-100 transition-colors"
                        aria-label="打开菜单"
                    >
                        <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                        </svg>
                    </button>
                    {children}
                    </div>
                </div>
                </SignedIn>
                <SignedOut>
                <div className='flex flex-col h-screen'>
                    <Header />
                    <div className='flex-1 overflow-auto'>{children}</div>
                </div>
                </SignedOut>
            </body>
            </html>
        </I18nProvider>
      </QueryClientProvider>
    </ClerkProvider>
  )
}