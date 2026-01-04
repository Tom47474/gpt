// src/components/I18nProvider.tsx
'use client'

import { useEffect } from 'react'
import { I18nextProvider, useTranslation } from 'react-i18next'
import i18n from '@/lib/i18n'

// 内部组件：等待 i18n ready
function I18nReadyWrapper({ children, locale }: { children: React.ReactNode; locale: string }) {
  const { ready } = useTranslation('common')

  // 确保语言同步（只在 useEffect 中调用，避免在渲染期间更新）
  useEffect(() => {
    if (locale && i18n.language !== locale) {
      i18n.changeLanguage(locale)
    }
  }, [locale])

  // 关键：服务端和客户端首次渲染时，如果未 ready，都返回 null，确保一致
  // 只有在 ready 为 true 时才渲染 children
  if (!ready) {
    return null
  }

  return <>{children}</>
}

export default function I18nProvider({ 
  children, 
  locale 
}: { 
  children: React.ReactNode
  locale: string 
}) {
  // 确保语言同步（只在 useEffect 中调用，避免在渲染期间更新）
  useEffect(() => {
    if (locale && i18n.language !== locale) {
      i18n.changeLanguage(locale)
    }
  }, [locale])

  return (
    <I18nextProvider i18n={i18n}>
      <I18nReadyWrapper locale={locale}>
        {children}
      </I18nReadyWrapper>
    </I18nextProvider>
  )
}