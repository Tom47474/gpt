'use client'
import { useState, useRef } from "react";
import axios from '@/lib/axios'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/app/contexts/AuthContext'
import { SendIcon } from '@/components/Icons'
import Header from '@/layouts/header'
import { useTranslation } from 'react-i18next'
import AuthModal from '@/components/AuthModal'
import SelectComponent, { SelectOption } from "@/components/Select";
import UploadFile, { FileItem, UploadFileHandle } from "@/components/uploadFiles/UploadFile";


import {
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import { useLocalizedPath } from "@/hooks/useLocalizedPath";
import UploadMenu from "@/components/uploadFiles/UploadMenu";


const MODEL_OPTIONS: SelectOption[] = [
  { key: "qwen3.5-omni-plus-2026-03-15", label: "qwen3.5-omni-plus" },
  { key: "kimi-k2-thinking", label: "Kimi-K2-Thinking(Multi-Modal)" },
  { key: "qwen3-omni-flash", label: "Qwen3-Omni-Flash" },
  { key: "qwen-omni-turbo", label: "Qwen-Omni-Turbo(Multi-Modal)" },
  { key: "qwen-vl-plus", label: "Qwen-Vl-Plus(Multi-Modal)" },
];

export default function Home() {
  const { t } = useTranslation('common')

  const [input, setInput] = useState("");
  const [model, setModel] = useState("qwen3.5-omni-plus-2026-03-15")
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [selectedFiles, setSelectedFiles] = useState<FileItem[]>([])
  const uploadFileRef = useRef<UploadFileHandle>(null)


  const queryClient = useQueryClient()
  const router = useRouter()
  const { user } = useAuth()
  const getLocalizedPath = useLocalizedPath()

  // Mutations
  const { mutate: createChat } = useMutation({
    mutationFn: async () => {
      return axios.post('/api/create-chat', {
        title: input,
        model: model
      })
    },
    onSuccess: (res) => {
      const chatPath = getLocalizedPath(`/chat/${res.data.id}`)
      // 跳转到聊天页面
      router.push(chatPath)
      // Invalidate and refetch 成功调用后要刷新缓存
      queryClient.invalidateQueries({ queryKey: ['chats'] })
    },
  })

  const handleSubmit = () => {
    if (input.trim() === '') return;
    if (!user) {
      setAuthModalOpen(true)
      return
    }
    createChat()
  }
  const handleAuthSuccess = () => {
    setAuthModalOpen(false)
    // 登录成功后自动创建聊天
    if (input.trim() !== '') {
      createChat()
    }
  }

  const handleFileSelect = (files: FileList | null) => {
    uploadFileRef.current?.handleFileSelect(files)
  }

  return (
    <div className="h-full flex flex-col bg-white">
      {/* 使用统一的 Header 组件 - 三区域布局 */}
      {user && (
        <Header
          variant="app"
          showMenuButton={true}
          rightContent={
            <>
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
      )}

      {/* 主内容区 - 居中显示 */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-20">
        <h2 className="text-2xl font-medium text-gray-800 mb-8">
          {t('title')}
        </h2>

        {/* 输入框区域 */}
        <div className="w-full max-w-3xl">
          <div className="flex flex-col items-center justify-center shadow-lg border border-gray-300 rounded-[28px] bg-white">
            <UploadFile 
              ref={uploadFileRef}
              maxFilesCount={5} 
              onFilesChange={setSelectedFiles} 
            />
            <div className="w-full flex items-center gap-3 px-4 py-3">
              <UploadMenu onFileSelect={handleFileSelect} />
              <textarea
                className="flex-1 rounded-lg p-3 focus:outline-none resize-none bg-transparent"
                rows={1}
                value={input}
                placeholder={t('placeholder')}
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
                <SelectComponent
                  options={MODEL_OPTIONS}
                  value={model}
                  onChange={setModel}
                />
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
      {/* 认证模态框 */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        initialMode="sign-in"
      />
    </div>
  );
}