// src/components/LanguageSelector.tsx
'use client'

import React, { useState, useRef, useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Image from 'next/image'
import { LinkItem } from '../../router'
import { getLocaleFromPath } from '@/lib/utils'
import { useTranslation } from 'react-i18next'

const globalData: LinkItem[] = [
  {
    name: "English",
    href: "en",
    type: "lang"
  },
  {
    name: "中文",
    href: "zh",
    type: "lang"
  }
]

const LanguageSelector: React.FC = () => {
  const router = useRouter()
  const pathname = usePathname()
  const [showLangMenu, setShowLangMenu] = useState(false)
  const langMenuRef = useRef<HTMLDivElement>(null)
  const { t } = useTranslation('common')
  const currentLocale = getLocaleFromPath(pathname)
  const currentLang = globalData.find(item => item.href === currentLocale) || globalData[1]

  // 处理语言切换
  const handleLangChange = (lang: LinkItem) => {
    // 如果选择的是当前语言，不处理
    if (lang.href === currentLocale) {
      setShowLangMenu(false)
      return
    }

    let basePath = pathname
    
    // 移除当前语言前缀，获取基础路径
    if (pathname.startsWith('/en/')) {
      // /en/chat/123 -> /chat/123
      basePath = pathname.replace('/en', '')
    } else if (pathname === '/en') {
      // /en -> /
      basePath = '/'
    } else if (pathname.startsWith('/zh/')) {
      // /zh/chat/123 -> /chat/123
      basePath = pathname.replace('/zh', '')
    } else if (pathname === '/zh') {
      // /zh -> /
      basePath = '/'
    }
    // 如果路径没有语言前缀（如 /chat/123），basePath 保持不变

    // 根据新语言构建路径
    let newPath: string
    if (lang.href === 'en') {
      // 切换到英文：添加 /en 前缀
      newPath = basePath === '/' ? '/en' : `/en${basePath}`
    } else {
      // 切换到中文：不添加前缀（中文是默认语言）
      newPath = basePath || '/'
    }

    router.replace(newPath)
    setShowLangMenu(false)
  }

  // 点击外部关闭语言菜单
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(event.target as Node)) {
        setShowLangMenu(false)
      }
    }

    if (showLangMenu) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showLangMenu])

  return (
    <div className="relative" ref={langMenuRef}>
      <button
        onClick={() => setShowLangMenu(!showLangMenu)}
        className="flex items-center gap-1.5 px-2 py-1.5 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
        aria-label={t('selectLanguage')}
      >
        <Image
          src="/images/globe.svg"
          width={18}
          height={18}
          alt={t('language')}
          className="flex-shrink-0 cursor-pointer"
        />
        {/* <span className="text-sm hidden sm:inline">{currentLang?.name}</span> */}
      </button>

      {/* 语言下拉菜单 */}
      {showLangMenu && (
        <div className="absolute right-0 top-full mt-2 w-32 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
          {globalData.map((lang) => (
            <button
              key={lang.href}
              onClick={() => handleLangChange(lang)}
              className={`w-full text-left px-4 py-2 text-sm cursor-pointer hover:bg-gray-100 transition-colors ${
                currentLang?.href === lang.href ? 'bg-gray-50 font-medium text-gray-900' : 'text-gray-700'
              }`}
            >
              {lang.name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default LanguageSelector