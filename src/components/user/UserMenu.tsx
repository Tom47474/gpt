'use client'

import { useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import { useTranslation } from 'react-i18next'
import UserManageModal from './UserManageModal'

export interface UserMenuUser {
  id: number
  email: string
  firstName?: string | null
  lastName?: string | null
  imageUrl?: string | null
}

interface UserMenuProps {
  user: UserMenuUser
  onSignOut: () => void
  sidebarCloseTrigger?: number // 侧边栏关闭触发信号
}

export default function UserMenu({ user, onSignOut, sidebarCloseTrigger }: UserMenuProps) {
  const [showMenu, setShowMenu] = useState(false)
  const [showManageModal, setShowManageModal] = useState(false)
  const { t } = useTranslation('common')
  const prevTriggerRef = useRef(0)

  // const userWithImage = {
  //   ...user,
  //   imageUrl: 'https://a9.fspage.com/FSR/official-site/img/shareLogo.jpg'
  // }

  // 监听侧边栏关闭，关闭菜单
  useEffect(() => {
    if (sidebarCloseTrigger && sidebarCloseTrigger > prevTriggerRef.current) {
      prevTriggerRef.current = sidebarCloseTrigger
      // 使用 setTimeout 避免 lint 错误
      setTimeout(() => {
        setShowMenu(false)
      }, 0)
    }
  }, [sidebarCloseTrigger])

  return (
    <div className="relative">
      <button
        onClick={(e) => {
          e.stopPropagation()
          setShowMenu(!showMenu)
        }}
        className="flex items-center gap-2 p-1 rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
      >
        {user.imageUrl ? (
          <div className="w-8 h-8 rounded-full overflow-hidden relative">
            <Image
              src={user.imageUrl}
              alt={user.firstName || user.email || 'User'}
              fill
              className="object-cover"
              unoptimized
            />
          </div>
        ) : (
          <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
            <span className="text-white text-xs font-medium">
              {user.firstName?.[0] || user.email?.[0]?.toUpperCase() || 'U'}
            </span>
          </div>
        )}
      </button>

      {showMenu && (
        <>
          {/* 遮罩层 */}
          <div
            className="fixed inset-0 z-[100]"
            onClick={() => setShowMenu(false)}
          />
          {/* 下拉菜单 - Clerk 风格 */}
          <div className="absolute bottom-10 left-0 w-54 bg-white rounded-lg shadow-xl border border-gray-200 z-[101] overflow-hidden">
            {/* 用户信息部分 */}
            <div className="px-3 py-3 flex items-center gap-3 border-b border-gray-200">
              {user.imageUrl ? (
                <div className="w-10 h-10 rounded-full overflow-hidden relative flex-shrink-0">
                  <Image
                    src={user.imageUrl}
                    alt={user.firstName || user.email || 'User'}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
              ) : (
                <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-sm font-medium">
                    {user.firstName?.[0] || user.email?.[0]?.toUpperCase() || 'U'}
                  </span>
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {(user.firstName && user.lastName) ? user.firstName + ' ' + user.lastName : user.email || 'User'}
                </p>
                <p className="text-xs text-gray-500 truncate">{user.email}</p>
              </div>
              
            </div>

            {/* 菜单选项 */}
            <div className="py-1">
              {/* 管理账户选项 */}
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setShowMenu(false)
                  // TODO: 实现管理账户功能
                  setShowManageModal(true)
                }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span>{t('manageAccount')}</span>
              </button>

              {/* 分隔线 */}
              <div className="border-t border-gray-200 my-1"></div>

              {/* 退出登录选项 */}
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setShowMenu(false)
                  onSignOut()
                }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span>{t('signOut')}</span>
              </button>
            </div>
          </div>
        </>
      )}
      
      {/* 用户管理弹窗 */}
      <UserManageModal
        isOpen={showManageModal}
        onClose={() => setShowManageModal(false)}
        user={user}
      />
    </div>
  )
}

