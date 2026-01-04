'use client'

import { Geist, Geist_Mono } from 'next/font/google'
import '../globals.css'

import Navibar from '../../components/Navibar'
import QueryClientProvider from '../../components/QueryClientProvider'
import Header from '@/layouts/header'
import { useState, useEffect, use } from 'react'
import I18nProvider from '@/components/I18nProvider'
import { AuthProvider } from '../contexts/AuthContext'
import { AuthGuard } from '@/components/AuthGuard'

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
  const resolvedParams = typeof params === 'object' && 'then' in params
    ? use(params)
    : params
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

  // 关闭侧边栏的函数，会被 Navibar 的 onClose 和遮罩层使用
  const handleCloseSidebar = () => {
    setMobileSidebarOpen(false)
    // 触发自定义事件，通知 Navibar 关闭 UserMenu
    window.dispatchEvent(new CustomEvent('closeSidebar'))
  }

  const locale = resolvedParams.locale || 'zh'

  return (
    <AuthProvider>
      <QueryClientProvider>
        <I18nProvider locale={locale}>
          <div className={`${geistSans.variable} ${geistMono.variable} antialiased`} lang={locale}>
            {/* 使用自定义的认证检查组件 */}
            <AuthGuard>
              <div className="flex h-screen overflow-hidden relative">
                {/* 移动端遮罩层 */}
                {mobileSidebarOpen && (
                  <div
                    className="fixed inset-0 bg-white/30 backdrop-blur-sm z-40 md:hidden"
                    onClick={handleCloseSidebar}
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
                    onClose={handleCloseSidebar}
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
            </AuthGuard>
            <AuthGuard fallback>
              <div className='flex flex-col h-screen'>
                <Header />
                <div className='flex-1 overflow-auto'>{children}</div>
              </div>
            </AuthGuard>
          </div>
        </I18nProvider>
      </QueryClientProvider>
    </AuthProvider>
  )
}