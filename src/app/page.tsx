'use client'
import { useState } from "react";
import axios from 'axios'
import { useRouter } from 'next/navigation'
import { SignedIn, useUser } from '@clerk/nextjs'
import { SendIcon } from '@/components/Icons'
import Header from '@/layouts/header'

import {
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'


export default function Home() {

  const [input, setInput] = useState("");
  const [model, setModel] = useState("deepseek-v3")
  const handleChangeModel = () => {
    setModel(model === 'deepseek-v3' ? 'deepseek-r1' : 'deepseek-v3')
  }

  const queryClient = useQueryClient()
  const router = useRouter()
  const { user } = useUser()

  // Mutations
  const { mutate: createChat } = useMutation({
    mutationFn: async () => {
      return axios.post('/api/create-chat', {
        title: input,
        model: model
      })
    },
    onSuccess: (res) => {
      // 跳转到聊天页面
      router.push(`/chat/${res.data.id}`)
      // Invalidate and refetch 成功调用后要刷新缓存
      queryClient.invalidateQueries({ queryKey: ['chats'] })
    },
  })

  const handleSubmit = () => {
    if (input.trim() === '') return;
    if (!user) {
      router.push('/sign-in')
      return
    }
    createChat()
  }


  return (
    <div className="h-full flex flex-col bg-white">
      {/* 使用统一的 Header 组件 - 三区域布局 */}
      <SignedIn>
        <Header 
          variant="app" 
          showMenuButton={true}
          // leftContent={
          //   <>
          //     <h1 className="text-lg font-semibold text-gray-900">GPT</h1>
          //     <button className="hidden md:block text-gray-500 hover:text-gray-700">
          //       <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          //         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          //       </svg>
          //     </button>
          //   </>
          // }
          rightContent={
            <>
              {/* <button className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
                </svg>
                免费赠品
              </button> */}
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
            </>
          }
        />
      </SignedIn>

      {/* 主内容区 - 居中显示 */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-20">
        <h2 className="text-2xl font-medium text-gray-800 mb-8">
          您今天在想什么?
        </h2>

        {/* 输入框区域 */}
        <div className="w-full max-w-3xl">
          <div className="flex flex-col items-center justify-center shadow-lg border border-gray-300 rounded-[28px] bg-white">
            <div className="w-full flex items-center gap-3 px-4 py-3">
              <button className="flex-shrink-0 text-gray-500 hover:text-gray-700">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </button>
              <textarea
                className="flex-1 rounded-lg p-3 focus:outline-none resize-none bg-transparent"
                rows={1}
                value={input}
                placeholder="询问任何问题"
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
              />

            </div>

            <div className="flex flex-row items-center justify-between w-full px-4 pb-3">
              <div>
                <div
                  className={`flex flex-row items-center justify-center rounded-lg border px-2 py-1 cursor-pointer transition-colors ${model === 'deepseek-r1'
                      ? "border-blue-300 bg-blue-200"
                      : "border-gray-300 hover:bg-gray-50"
                    }`}
                  onClick={handleChangeModel}
                >
                  <p className="text-sm">
                    深度思考(R1)
                  </p>
                </div>
              </div>
              <div
                className="flex items-center justify-center cursor-pointer hover:opacity-80 transition-opacity"
                onClick={handleSubmit}
              >
                <SendIcon size={32} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}