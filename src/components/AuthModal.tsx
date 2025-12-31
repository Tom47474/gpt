'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/app/contexts/AuthContext'
import { useTranslation } from 'react-i18next'
import { useLocalizedPath } from '@/hooks/useLocalizedPath'

type Props = {
  isOpen: boolean
  onClose: () => void
  initialMode?: 'sign-in' | 'sign-up'
}

// AuthModal 组件用于显示认证模态框
// 当模态框打开时，重置表单并聚焦到邮箱输入框
// 当模态框关闭时，重置表单
const AuthModal: React.FC<Props> = ({
  isOpen,
  onClose,
  initialMode = 'sign-in'
}) => {
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  
  const { signIn, signUp } = useAuth()
  const router = useRouter()
  const { t } = useTranslation('common')
  const getLocalizedPath = useLocalizedPath()
  const emailInputRef = useRef<HTMLInputElement>(null)

  // 当模态框打开时，重置表单并聚焦到邮箱输入框
  useEffect(() => {
    if (isOpen) {
      setEmail('')
      setPassword('')
      setFirstName('')
      setLastName('')
      setError('')
      setMode(initialMode)
      // 延迟聚焦，确保 DOM 已渲染
      setTimeout(() => {
        emailInputRef.current?.focus()
      }, 100)
    }
  }, [isOpen, initialMode])

  // 处理 ESC 键关闭
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }
    document.addEventListener('keydown', handleEsc)
    return () => document.removeEventListener('keydown', handleEsc)
  }, [isOpen, onClose])

  // 处理点击遮罩层关闭
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose()
    }
  }

  // 切换登录/注册模式
  const switchMode = (newMode: 'sign-in' | 'sign-up') => {
    setMode(newMode)
    setError('')
    setPassword('')
    if (newMode === 'sign-up') {
      setFirstName('')
      setLastName('')
    }
  }

  // 处理表单提交
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      if (mode === 'sign-in') {
        await signIn(email, password)
      } else {
        await signUp(email, password, firstName || undefined, lastName || undefined)
      }
      // 登录/注册成功后关闭模态框并跳转
      onClose()
      router.push(getLocalizedPath('/'))
    } catch (err) {
      setError((err as Error).message || `Failed to ${mode === 'sign-in' ? 'sign in' : 'sign up'}`)
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center px-4"
      onClick={handleBackdropClick}
    >
      {/* 遮罩层 */}
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" />
      
      {/* 模态框 */}
      <div 
        className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 标题栏 */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div className="flex items-center gap-1">
            <button
              onClick={() => switchMode('sign-in')}
              className={`px-4 py-2 text-sm font-medium transition-colors ${
                mode === 'sign-in'
                  ? 'text-gray-900 border-b-2 border-gray-900'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {t('signIn')}
            </button>
            <button
              onClick={() => switchMode('sign-up')}
              className={`px-4 py-2 text-sm font-medium transition-colors ${
                mode === 'sign-up'
                  ? 'text-gray-900 border-b-2 border-gray-900'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {t('signUp')}
            </button>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Close"
          >
            <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* 表单内容 */}
        <div className="px-6 py-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('email')}
              </label>
              <input
                ref={emailInputRef}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black md:focus:border-transparent transition-all"
                placeholder={t('emailPlaceholder')}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('password')}
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={mode === 'sign-up' ? 6 : undefined}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black md:focus:border-transparent transition-all"
                placeholder={t('passwordPlaceholder')}
              />
            </div>

            {mode === 'sign-up' && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('firstName')}
                  </label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black md:focus:border-transparent transition-all"
                    placeholder={t('firstNamePlaceholder')}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('lastName')}
                  </label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black md:focus:border-transparent transition-all"
                    placeholder={t('lastNamePlaceholder')}
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-black hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-black disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading 
                ? (mode === 'sign-in' ? t('signInLoading') : t('signUpLoading'))
                : (mode === 'sign-in' ? t('signIn') : t('signUp'))
              }
            </button>
          </form>

          {/* 底部提示 */}
          <div className="mt-4 text-center text-sm text-gray-600">
            {mode === 'sign-in' ? (
              <span>
                {t('noAccount')}
                <button
                  onClick={() => switchMode('sign-up')}
                  className="text-black font-medium hover:underline"
                >
                  {t('signUp')}
                </button>
              </span>
            ) : (
              <span>
                {t('alreadyHaveAccount')}
                <button
                  onClick={() => switchMode('sign-in')}
                  className="text-black font-medium hover:underline"
                >
                  {t('signIn')}
                </button>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )

  // 使用 Portal 渲染到 body，确保在整个页面中间显示
  return createPortal(modalContent, document.body)
}

export default AuthModal