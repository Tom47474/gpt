'use client'

import React, { useState } from 'react'
import {  useRouter } from 'next/navigation'
import { GPTIcon } from '@/components/Icons'
import { SignInButton, SignedIn, SignedOut, SignUpButton, UserButton } from '@clerk/nextjs'
import LanguageSelector from '@/components/LanguageSelector'
import { useTranslation } from 'react-i18next'

type HeaderProps = {
  variant?: 'website' | 'app'; // 'website' 用于未登录页面，'app' 用于登录后的应用内页面
  leftContent?: React.ReactNode; // 左侧内容
  centerContent?: React.ReactNode; // 中间内容
  rightContent?: React.ReactNode; // 右侧内容
  showMenuButton?: boolean; // 是否显示移动端汉堡菜单按钮
  className?: string; // 额外的样式类
  sticky?: boolean; // 是否固定定位
}

const Header: React.FC<HeaderProps> = ({
  variant = 'website',
  leftContent,
  centerContent,
  rightContent,
  showMenuButton = false,
  className = '',
  sticky = false
}) => {
  const router = useRouter()
  const [showDropdown, setShowDropdown] = useState(false)

  const handleMenuClick = () => {
    window.dispatchEvent(new CustomEvent('openSidebar'))
  }

  const { t } = useTranslation('common')

  // 应用内页面模式（登录后）
  if (variant === 'app') {
    return (
      <header className={`
        flex-shrink-0 flex items-center justify-between px-4 md:px-6 py-4 border-b border-gray-200 bg-white
        ${sticky ? 'sticky top-0 z-20' : ''}
        ${className}
      `}>
        {/* 左侧：移动端汉堡菜单 + 自定义内容 */}
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {/* 移动端汉堡菜单按钮 */}
          {showMenuButton && (
            <button
              onClick={handleMenuClick}
              className="md:hidden p-1.5 rounded-lg hover:bg-gray-100 transition-colors flex-shrink-0"
              aria-label={t('openMenu')}
            >
              <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          )}

          {/* 自定义左侧内容 */}
          {leftContent}
        </div>

        {/* 中间：自定义中间内容 */}
        {centerContent && (
          <div className="flex items-center justify-center flex-1 min-w-0 px-4">
            {centerContent}
          </div>
        )}

        {/* 右侧：自定义操作按钮 + 语言选择器 */}
        <div className="flex items-center gap-3 flex-shrink-0">
          {rightContent && (
            <div className="flex items-center gap-3">
              {rightContent}
            </div>
          )}
          <LanguageSelector />
        </div>
      </header>
    )
  }

  // 网站模式（未登录页面）
  return (
    <header className={`w-full bg-white border-b border-gray-200 px-6 py-3 items-center justify-between flex ${className}`}>
      {/* 左侧：Logo + 下拉箭头 */}
      <div className="flex items-center gap-2">
        <div
          className="flex items-center gap-2 cursor-pointer"
          onClick={() => router.push('/')}
        >
          <GPTIcon size={24} />
          <h1 className="text-xl font-semibold text-gray-900">GPT</h1>
        </div>
        {/* <button
          className="ml-1 text-gray-500 hover:text-gray-700"
          onClick={() => setShowDropdown(!showDropdown)}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button> */}
      </div>

      {/* 中间：导航链接（未登录）或 免费赠品按钮（登录后） */}
      <div className="flex items-center gap-6">
        <SignedOut>
          <nav className="hidden md:flex items-center gap-6 justify-center">
            <a href="#" className="text-sm text-gray-700 hover:text-gray-900">{t('about')}</a>
            <a href="#" className="text-sm text-gray-700 hover:text-gray-900">{t('features')}</a>
            <a href="#" className="text-sm text-gray-700 hover:text-gray-900">{t('learning')}</a>
            <a href="#" className="text-sm text-gray-700 hover:text-gray-900">{t('business')}</a>
            <a href="#" className="text-sm text-gray-700 hover:text-gray-900">{t('pricing')}</a>
            <a href="#" className="text-sm text-gray-700 hover:text-gray-900">{t('download')}</a>
          </nav>
        </SignedOut>
        <SignedIn>
          {/* <button className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
            </svg>
            免费赠品
          </button> */}
        </SignedIn>
      </div>

      {/* 右侧：登录/注册按钮（未登录）或 用户操作（登录后） */}
      <div className="flex items-center gap-3">
        <SignedOut>
          <SignInButton mode="modal">
            <button className="px-4 py-2 text-sm bg-black text-white rounded-lg cursor-pointer hover:bg-gray-800 font-medium transition-colors">
              {t('signIn')}
            </button>
          </SignInButton>
          <SignUpButton mode="modal">
            <button className="px-4 py-2 text-sm border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-100 font-medium transition-colors">
              {t('signUp')}
            </button>
          </SignUpButton>
        </SignedOut>
        <SignedIn>
          <button className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
          <button className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </button>
          <UserButton />
        </SignedIn>
        <LanguageSelector />
      </div>
    </header>
  )
}

export default Header