'use client'

import React from "react";
import { usePathname, useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import { ChatModel } from "@/db/schema";
import { GPTIcon } from '@/components/Icons'
import { UserButton } from '@clerk/nextjs'


type Props = {
  isCollapsed?: boolean;
  onToggle?: () => void;
  onClose?: () => void; // 移动端关闭回调
}

const Navibar = (props: Props) => {
    const { isCollapsed = false, onToggle, onClose } = props;
    const { user } = useUser()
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

    const handleNavigation = (path: string) => {
        router.push(path)
        onClose?.() // 移动端导航后关闭侧边栏
    }

    return (
        <div className="h-full flex flex-col bg-white relative">
            {/* Logo区域 - 折叠时悬停显示箭头 */}
            {isCollapsed ? (
                <div 
                    className="group flex items-center justify-center px-4 py-4 border-b border-gray-200 flex-shrink-0 cursor-pointer relative"
                    onClick={onToggle}
                    title="展开侧边栏"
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
                    flex items-center gap-2 px-4 py-4 border-b border-gray-200 flex-shrink-0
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
                            title="关闭侧边栏"
                        >
                            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                        {/* 桌面端收起按钮 */}
                        <button
                            onClick={onToggle}
                            className="hidden md:block p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                            title="收起侧边栏"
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
                    title={isCollapsed ? '新聊天' : ''}
                >
                    <svg className="w-5 h-5 text-gray-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    {!isCollapsed && (
                        <span className="text-sm text-gray-700">新聊天</span>
                    )}
                </div>

                <div 
                    className={`
                        flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors
                        ${isCollapsed ? 'justify-center' : ''}
                    `}
                    title={isCollapsed ? '搜索聊天' : ''}
                >
                    <svg className="w-5 h-5 text-gray-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    {!isCollapsed && (
                        <span className="text-sm text-gray-700">搜索聊天</span>
                    )}
                </div>

                <div 
                    className={`
                        flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors
                        ${isCollapsed ? 'justify-center' : ''}
                    `}
                    title={isCollapsed ? '图片' : ''}
                >
                    <svg className="w-5 h-5 text-gray-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    {!isCollapsed && (
                        <>
                            <span className="text-sm text-gray-700">图片</span>
                            <span className="ml-auto text-xs bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded">新</span>
                        </>
                    )}
                </div>
            </div>

            {/* 项目部分 */}
            {!isCollapsed && (
                <div className='px-3 py-2 border-t border-gray-200 flex-shrink-0'>
                    <h3 className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase">项目</h3>
                    <div className='flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors'>
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                        </svg>
                        <span className="text-sm text-gray-700">新项目</span>
                    </div>
                    <div className='flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors'>
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                        </svg>
                        <span className="text-sm text-gray-700">作业</span>
                    </div>
                </div>
            )}

            {/* 聊天历史 - 折叠时完全隐藏 */}
            {!isCollapsed && (
                <div className='flex-1 overflow-y-auto px-3 py-2 min-h-0'>
                    <h3 className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase">你的聊天</h3>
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
            <div className='border-t border-gray-200 p-3 mt-auto flex-shrink-0'>
                <div className={`
                    flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-100 transition-colors
                    ${isCollapsed ? 'justify-center' : ''}
                `}>
                    <UserButton 
                        appearance={{
                            elements: {
                                avatarBox: "w-8 h-8",
                                userButtonPopoverCard: "shadow-lg",
                            }
                        }}
                    />
                    {!isCollapsed && (
                        <>
                            <div className='flex-1 min-w-0'>
                                <p className='text-sm font-medium text-gray-900 truncate'>
                                    {user?.firstName || user?.fullName || user?.emailAddresses?.[0]?.emailAddress?.split('@')[0] || 'User'}
                                </p>
                                <p className='text-xs text-gray-500'>免费版</p>
                            </div>
                            <button className='text-xs bg-gray-200 hover:bg-gray-300 px-2 py-1 rounded text-gray-700 font-medium transition-colors'>
                                升级
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}

export default Navibar;