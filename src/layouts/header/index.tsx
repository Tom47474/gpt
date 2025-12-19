'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { GPTIcon } from '@/components/Icons'
import { SignInButton, SignedIn, SignedOut, SignUpButton, UserButton } from '@clerk/nextjs'

const Header = () => {
  const router = useRouter()
  const [showDropdown, setShowDropdown] = useState(false)

  return (
    <header className="w-full bg-white border-b border-gray-200 px-6 py-3 items-center justify-between flex">
      {/* 左侧：Logo + 下拉箭头 */}
      <div className="flex items-center gap-2">
        <div 
          className="flex items-center gap-2 cursor-pointer"
          onClick={() => router.push('/')}
        >
          <GPTIcon size={28} />
          <h1 className="text-xl font-semibold text-gray-900">GPT</h1>
        </div>
        <button
          className="ml-1 text-gray-500 hover:text-gray-700"
          onClick={() => setShowDropdown(!showDropdown)}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      {/* 中间：导航链接（未登录）或 免费赠品按钮（登录后） */}
      <div className="flex items-center gap-6">
        <SignedOut>
          <nav className="flex items-center gap-6">
            <a href="#" className="text-sm text-gray-700 hover:text-gray-900">关于</a>
            <a href="#" className="text-sm text-gray-700 hover:text-gray-900">功能</a>
            <a href="#" className="text-sm text-gray-700 hover:text-gray-900">学习</a>
            <a href="#" className="text-sm text-gray-700 hover:text-gray-900">Business</a>
            <a href="#" className="text-sm text-gray-700 hover:text-gray-900">定价</a>
            <a href="#" className="text-sm text-gray-700 hover:text-gray-900">下载</a>
          </nav>
        </SignedOut>
        <SignedIn>
          <button className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
            </svg>
            免费赠品
          </button>
        </SignedIn>
      </div>

      {/* 右侧：登录/注册按钮（未登录）或 用户操作（登录后） */}
      <div className="flex items-center gap-3">
        <SignedOut>
          <SignInButton mode="modal">
            <button className="px-4 py-2 text-sm text-gray-900 hover:bg-gray-100 rounded-lg font-medium transition-colors">
              登录
            </button>
          </SignInButton>
          <SignUpButton mode="modal">
            <button className="px-4 py-2 text-sm bg-black text-white rounded-lg hover:bg-gray-800 font-medium transition-colors">
              免费注册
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
      </div>
    </header>
  )
}

export default Header