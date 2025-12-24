// src/components/I18nProvider.tsx
'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { I18nextProvider } from 'react-i18next'
import i18n from '@/lib/i18n'
import { getLocaleFromPath } from '@/lib/utils'

export default function I18nProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  useEffect(() => {
    // 从路径中检测语言
    const locale = getLocaleFromPath(pathname)
    if (i18n.language !== locale) {
      i18n.changeLanguage(locale)
    }
  }, [pathname])

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>
}