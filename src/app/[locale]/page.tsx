'use client'
import { useState } from "react";
import axios from '@/lib/axios'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/app/contexts/AuthContext'
import { SendIcon } from '@/components/Icons'
import Header from '@/layouts/header'
import { useTranslation } from 'react-i18next'
import AuthModal from '@/components/AuthModal'
import SelectComponent, { SelectOption } from "@/components/Select";


import {
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import { useLocalizedPath } from "@/hooks/useLocalizedPath";
import UploadMenu from "@/components/UploadMenu";



const MODEL_OPTIONS: SelectOption[] = [
  { key: "kimi-k2-thinking", label: "Kimi-K2-Thinking(Multi-Modal)" },
  { key: "qwen3-omni-flash", label: "Qwen3-Omni-Flash" },
  { key: "qwen-omni-turbo", label: "Qwen-Omni-Turbo(Multi-Modal)" },
  { key: "qwen-vl-plus", label: "Qwen-Vl-Plus(Multi-Modal)" },
];

interface FileItem {
  id: string;
  file: File;
  preview?: string;
}

export default function Home() {
  const { t } = useTranslation('common')

  const [input, setInput] = useState("");
  const [model, setModel] = useState("kimi-k2-thinking")
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [selectedFiles, setSelectedFiles] = useState<FileItem[]>([])
  const [filesLimit, setFilesLimit] = useState(false)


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
    if (!files || files.length === 0) return;
    let fileArray = Array.from(files);
    if (files.length > 5) {
      fileArray = fileArray.slice(0, 5);
      setFilesLimit(true)
    }
    // 拿到上传的文件 fileArray
    const newFiles: FileItem[] = [];

    fileArray.forEach((file) => {
      const fileItem: FileItem = {
        id: `${Date.now()}-${Math.random()}`,
        file: file,
      };
      // 如果是图片，则预览
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const preview = e.target?.result as string;
          // 如果已有的文件有这个图片的预览，则更新
          setSelectedFiles(prev => prev.map(item =>
            item.id === fileItem.id ? { ...item, preview } : item
          ))
        }
        reader.readAsDataURL(file); // 将图片文件读取为base64格式
      }
      // 不是图片，直接添加
      newFiles.push(fileItem);
    })

    setSelectedFiles(prev => [...prev, ...newFiles]);

  }


  const handleRemoveFile = (id: string) => {
    setSelectedFiles(prev => {
      const fileToRemove = prev.find(item => item.id === id);
      if (fileToRemove?.preview) {
        URL.revokeObjectURL(fileToRemove.preview);
      }
      return prev.filter(item => item.id !== id);
    })
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  }

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) {
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      );
    }
    return (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    );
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
            {selectedFiles.length > 0 && (
              <div className="w-full px-4 pt-4 pb-2 border-b border-gray-100">
                <div className="flex flex-wrap gap-3">
                  {selectedFiles.map((fileItem) => (
                    <div
                      key={fileItem.id}
                      className="relative group flex items-center bg-gray-100 rounded-lg border border-gray-200 p-1">
                      {/* 图片预览 */}
                      {fileItem.preview ? (
                        <div className="w-9 h-9 rounded overflow-hidden flex-shrink-0">
                          <img
                            src={fileItem.preview}
                            alt={fileItem.file.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="w-9 h-9 rounded bg-gray-200 flex items-center justify-center flex-shrink-0 text-gray-500">
                          {getFileIcon(fileItem.file.type)}
                        </div>
                      )}
                      {/* 文件信息 */}
                      <div className="flex-1 p-1">
                        <p className="text-sm font-medium text-gray-700 truncate max-w-[150px]">
                          {fileItem.file.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatFileSize(fileItem.file.size)}
                        </p>
                      </div>
                      <button
                      onClick={() => handleRemoveFile(fileItem.id)}
                      className="flex-shrink-0 w-6 h-6 flex items-center justify-center text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors cursor-pointer">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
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