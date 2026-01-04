'use client'

import React, { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from '@/app/contexts/AuthContext';
import axios from "@/lib/axios";
import { useQuery } from "@tanstack/react-query";
import { ChatModel } from "@/db/schema";
import { GPTIcon } from '@/components/Icons'
import { useTranslation } from "react-i18next";
import { useLocalizedPath } from "@/hooks/useLocalizedPath";
import SearchModal from "./SearchModal";
import Image from 'next/image';

type Props = {
  isCollapsed?: boolean;
  onToggle?: () => void;
  onClose?: () => void; // 移动端关闭回调
}

// 用户菜单下拉组件
function UserMenu({ user, onSignOut }: { user: { id: number; email: string; firstName?: string | null; lastName?: string | null; imageUrl?: string | null }; onSignOut: () => void }) {
    const [showMenu, setShowMenu] = useState(false)
    const { t } = useTranslation('common')
  
    return (
      <div className="relative">
        <button
          onClick={(e) => {
            e.stopPropagation()
            setShowMenu(!showMenu)
          }}
          className="flex items-center gap-2 p-1 rounded-full hover:bg-gray-100 transition-colors"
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
            <div className="absolute right-0 bottom-full mb-2 w-64 bg-white rounded-lg shadow-xl border border-gray-200 z-[101] overflow-hidden">
              {/* 用户信息部分 */}
              <div className="px-4 py-3 flex items-center gap-3 border-b border-gray-200">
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
                    {user.email}
                  </p>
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
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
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
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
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
      </div>
    )
  }

const Navibar = (props: Props) => {
    const { t } = useTranslation('common')
    const { isCollapsed = false, onToggle, onClose } = props;
    const { user, signOut } = useAuth()
    const router = useRouter()

    const { data: chats } = useQuery({
        queryKey: ['chats'],
        queryFn: async () => {
            return axios.post('/api/get-chats')
        },
        enabled: !!user?.id
    })

    // 选中的当前的记录高亮
    const pathName = usePathname()

    const getLocalizedPath = useLocalizedPath()

    const handleNavigation = (path: string) => {
        const localizedPath = getLocalizedPath(path)
        router.push(localizedPath)
        onClose?.() // 移动端导航后关闭侧边栏
    }

    const [isSearchOpen, setIsSearchOpen] = useState(false)
    const [searchQuery, setSearchQuery] = useState('')

    const { data: searchResults, isLoading: isSearchLoading } = useQuery({
        queryKey: ['search-chats', searchQuery],
        queryFn: async () => {
            if (!searchQuery.trim()) return { data: []};
            return axios.post('/api/search-chats', { query: searchQuery })
        },
        enabled: !!searchQuery && isSearchOpen && !!user?.id
    })

    const handleSearchClick = () => {
        setIsSearchOpen(true)
        setSearchQuery('')
    }

    const handleCloseSearch = () => {
        setIsSearchOpen(false)
        setSearchQuery('')
        onClose?.() // 关闭侧边栏 只是移动端
    }

    const handleSignOut = async () => {
        await signOut()
    }

    return (
        <div className="h-full flex flex-col bg-white relative">
            {/* Logo区域 - 折叠时悬停显示箭头 */}
            {isCollapsed ? (
                <div 
                    className="group flex items-center justify-center px-4 py-4 flex-shrink-0 cursor-pointer relative"
                    onClick={onToggle}
                    title={t('expandSidebar')}
                >
                    {/* Logo 图标 - 默认显示，悬停时隐藏 */}
                    <div className="group-hover:opacity-0 group-hover:scale-0 transition-all duration-200">
                        <GPTIcon size={24} />
                    </div>
                    {/* 展开箭头 - 默认隐藏，悬停时显示 */}
                    <div className="absolute opacity-0 scale-0 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200">
                        <svg 
                            className="w-5 h-5 text-gray-600" 
                            fill="none" 
                            stroke="currentColor" 
                            viewBox="0 0 24 24"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                    </div>
                </div>
            ) : (
                <div className={`
                    flex items-center gap-2 px-4 py-4 flex-shrink-0
                    justify-between
                `}>
                    <div className='flex items-center gap-2'>
                        <GPTIcon size={24} />
                        <p className='font-semibold text-lg'>GPT</p>
                    </div>
                    <div className="flex items-center gap-2">
                        {/* 移动端关闭按钮 */}
                        <button
                            onClick={onClose}
                            className="md:hidden p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                            title={t('closeSidebar')}
                        >
                            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                        {/* 桌面端收起按钮 */}
                        <button
                            onClick={onToggle}
                            className="hidden md:block p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                            title={t('collapseSidebar')}
                        >
                            <svg 
                                className="w-5 h-5 text-gray-600" 
                                fill="none" 
                                stroke="currentColor" 
                                viewBox="0 0 24 24"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                        </button>
                    </div>
                </div>
            )}

            {/* 导航项 */}
            <div className='px-3 py-2 flex-shrink-0'>
                <div
                    className={`
                        flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors
                        ${isCollapsed ? 'justify-center' : ''}
                    `}
                    onClick={() => handleNavigation('/')}
                    title={isCollapsed ? t('newChat') : ''}
                >
                    <svg className="w-5 h-5 text-gray-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    {!isCollapsed && (
                        <span className="text-sm text-gray-700">{t('newChat')}</span>
                    )}
                </div>

                <div 
                    className={`
                        flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors
                        ${isCollapsed ? 'justify-center' : ''}
                    `}
                    onClick={handleSearchClick}
                    title={isCollapsed ? t('searchChat') : ''}
                >
                    <svg className="w-5 h-5 text-gray-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    {!isCollapsed && (
                        <span className="text-sm text-gray-700">{t('searchChat')}</span>
                    )}
                </div>

                <div 
                    className={`
                        flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors
                        ${isCollapsed ? 'justify-center' : ''}
                    `}
                    title={isCollapsed ? t('image') : ''}
                >
                    <svg className="w-5 h-5 text-gray-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    {!isCollapsed && (
                        <>
                            <span className="text-sm text-gray-700">{t('image')}</span>
                            <span className="ml-auto text-xs bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded">{t('new')}</span>
                        </>
                    )}
                </div>
            </div>

            {/* 聊天历史 - 折叠时完全隐藏 */}
            {!isCollapsed && (
                <div className='flex-1 overflow-y-auto px-3 py-2 min-h-0'>
                    <h3 className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase">{t('yourChats')}</h3>
                    <div className='flex flex-col gap-1'>
                        {chats?.data?.map((chat: ChatModel) => {
                            const isActive = pathName === `/chat/${chat.id}`;
                            return (
                                <div
                                    key={chat.id}
                                    className={`
                                        px-3 py-2 rounded-lg cursor-pointer transition-colors
                                        ${isActive ? 'bg-gray-100' : 'hover:bg-gray-50'}
                                    `}
                                    onClick={() => handleNavigation(`/chat/${chat.id}`)}
                                >
                                    <p className={`text-sm line-clamp-1 ${isActive ? 'text-gray-900 font-medium' : 'text-gray-700'}`}>
                                        {chat?.title}
                                    </p>
                                </div>
                            )
                        })}
                    </div>
                </div>
            )}

            {/* 用户资料区域 - 固定在底部 */}
            {user && (
                <div className='border-t border-gray-200 p-3 mt-auto flex-shrink-0'>
                    <div 
                        className={`
                            flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-100 transition-colors
                            ${isCollapsed ? 'justify-center' : ''}
                        `}
                        onClick={(e) => {
                            if (!(e.target as HTMLElement).closest('[data-user-menu]')) {
                                e.preventDefault()
                            }
                        }}
                    >
                        <div data-user-menu>
                            <UserMenu user={user} onSignOut={handleSignOut} />
                        </div>
                        {!isCollapsed && (
                            <>
                                <div className='flex-1 min-w-0'>
                                    <p className='text-sm font-medium text-gray-900 truncate'>
                                        {user.firstName || user.email?.split('@')[0] || 'User'}
                                    </p>
                                    <p className='text-xs text-gray-500'>{t('freeVersion')}</p>
                                </div>
                                <button className='text-xs bg-gray-200 hover:bg-gray-300 px-2 py-1 rounded text-gray-700 font-medium transition-colors'>
                                    {t('upgrade')}
                                </button>
                            </>
                        )}
                    </div>
                </div>
            )}
            {/* 搜索模态框 */}
            <SearchModal
                isOpen={isSearchOpen}
                onClose={handleCloseSearch}
                searchQuery={searchQuery}
                onSearch={setSearchQuery}
                searchResults={searchResults?.data || []}
                isLoading={isSearchLoading}
            />
        </div>
    )
}

export default Navibar;