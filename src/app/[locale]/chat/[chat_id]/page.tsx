'use client';

import { useChat } from '@ai-sdk/react';
import { useState, useEffect, useRef, useMemo, useLayoutEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { DefaultChatTransport } from 'ai';
import { SendIcon } from '@/components/Icons';
import axios from '@/lib/axios';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MessagesModel } from '@/db/schema';
import { useAuth } from '@/app/contexts/AuthContext';
import Header from '@/layouts/header';
import { useTranslation } from 'react-i18next';
import { GPTIcon } from '@/components/Icons';
import Image from 'next/image';
import { getLocalizedPath } from '@/lib/utils';
import HighlightedText from '@/components/HighlightedText';
import SelectComponent, { SelectOption } from "@/components/Select";
import UploadMenu from '@/components/uploadFiles/UploadMenu';
import UploadFile, { FileItem, UploadFileHandle } from '@/components/uploadFiles/UploadFile';
import { send } from 'process';
import Markdown from '@/components/Markdown';


export default function Page() {
  const { t } = useTranslation('common');
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { chat_id } = useParams();
  const hasSentFirstMessage = useRef<string | null>(null);
  const [input, setInput] = useState('');
  const queryClient = useQueryClient();
  const searchParams = useSearchParams()
  const searchQuery = searchParams.get('search')
  const highlightMessageRef = useRef<HTMLDivElement>(null)
  const isClearingHighlightRef = useRef(false)  // 添加标记，跟踪是否正在清除高亮
  const [selectedFiles, setSelectedFiles] = useState<FileItem[]>([]);
  const uploadFileRef = useRef<UploadFileHandle>(null);
  const [uploadingFiles, setUploadingFiles] = useState(false);

  const handleFileSelect = (files: FileList | null) => {
    uploadFileRef.current?.handleFileSelect(files);
  }


  // 把文件上传到服务器
  const uploadFiles = async (files: FileItem[]): Promise<Array< {url: string; type: string} >> => {
    console.log('准备上传文件到服务器.....')
    const uploadResults: Array<{ url: string; type: string }> = [];
    for (const fileItem of files) {
      try {
        const formData = new FormData();
        formData.append('file', fileItem.file);
        const res = await axios.post('/api/upload', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });

        if (res.data.fileUrl) {
          uploadResults.push({
            url: res.data.fileUrl,
            type: res.data.fileType || fileItem.file.type || 'applcation/octet-stream'
          });
        }
      } catch (error) {
        console.error('Error uploading file:', error);
      }
    }
    return uploadResults;
  }

  // 认证检查：如果未登录，重定向到首页并打开登录模态框
  useEffect(() => {
    if (!authLoading && !user) {
      // 触发打开登录模态框的事件
      window.dispatchEvent(new CustomEvent('openAuthModal', {
        detail: { mode: 'sign-in' }
      }));
      // 重定向到首页
      router.push(getLocalizedPath('/'));
    }
  }, [user, authLoading, router]);

  // 判断用户是否有这个信息记录
  const { data: chat } = useQuery({
    queryKey: ['chat', chat_id],
    queryFn: async () => {
      return await axios.post(`/api/get-chat`, {
        chatId: chat_id,
      })
    },
    enabled: !!user && !!chat_id // 只有用户登录且 chat_id 存在时才查询
  })
  // 获取历史信息
  const { data: previousMessenges } = useQuery({
    queryKey: ['messages', chat_id],
    queryFn: async () => {
      return await axios.post(`/api/get-messages`, {
        chatId: chat_id,
        chatUserId: chat?.data?.chat?.userId,
      })
    },
    enabled: !!chat?.data?.chat?.id
  })

  const [model, setModel] = useState("qwen3.5-omni-plus-2026-03-15")

  useEffect(() => {
    if(chat?.data?.chat?.model) {
      setTimeout(() => {
        setModel(chat?.data?.chat?.model);
      }, 0);
    }
  }, [chat?.data?.chat?.model])

  const MODEL_OPTIONS: SelectOption[] = [
    { key: "qwen3.5-omni-plus-2026-03-15", label: "qwen3.5-omni-plus" },
    { key: "kimi-k2-thinking", label: "Kimi-K2-Thinking(Multi-Modal)" },
    { key: "qwen3-omni-flash", label: "Qwen3-Omni-Flash" },
    { key: "qwen-omni-turbo", label: "Qwen-Omni-Turbo(Multi-Modal)" },
    { key: "qwen-vl-plus", label: "Qwen-Vl-Plus(Multi-Modal)" },
  ];

  // 提取 chatUserId 到变量，使依赖更清晰
  const chatUserId = chat?.data?.chat?.userId;

  // 使用 useMemo 确保 chatUserId 存在时才创建 transport
  const transport = useMemo(() => {
    if (!chatUserId || !chat_id) return null;
    return new DefaultChatTransport({
      api: '/api/chat',
      body: {
        model: model,
        chatId: chat_id,
        chatUserId: chatUserId
      },
    });
  }, [chatUserId, model, chat_id]);

  // 使用 id 参数实现延迟初始化：只有当 transport 准备好时才提供 id
  // 当 id 从 undefined 变为实际值时，useChat 会重新初始化
  // const chatId = transport ? `chat-${chat_id}-${chatUserId}` : undefined;
  // 关键修复：将 model 包含在 id 中，这样 model 改变时 useChat 会重新初始化
  const chatId = useMemo(() => {
    if (!transport) return undefined;
    // 包含 model 确保 model 改变时 useChat 重新初始化
    return `chat-${chat_id}-${chatUserId}-${model}`;
  }, [transport, chat_id, chatUserId, model]);

  const { messages, sendMessage, status, setMessages } = useChat({
    id: chatId, // 当 transport 准备好时，id 会从 undefined 变为实际值，触发重新初始化
    transport: transport || undefined,
  });

  // 使用 useMemo 计算应该高亮的消息ID，避免在 useEffect 中 setState
  const highlightMessageId = useMemo(() => {
    if (!searchQuery || messages.length === 0) return null;
    const matchingMessage = messages.find(message => {
      const textPart = message.parts?.find(part => part.type === 'text');
      const text = textPart && 'text' in textPart ? textPart.text : '';
      return text.toLowerCase().includes(searchQuery.toLowerCase())
    });
    return matchingMessage?.id || null;
  }, [searchQuery, messages])

  // 重置标志位当 chat_id 改变时, 也就是切换到其他聊天页面时
  useEffect(() => {
    // 如果当前 chat_id 与之前不同，则重置 hasSentFirstMessage
    if (hasSentFirstMessage.current !== chat_id) {
      hasSentFirstMessage.current = null;
    }
  }, [chat_id])


  /**
   * 
   * 数据库那边的初始文件名携带已完成，前端还未更新
   */
  useEffect(() => {
    if (previousMessenges?.data && previousMessenges?.data?.length > 0) {
      console.log("previousMessenges-------->", previousMessenges)
      const convertedMessages = previousMessenges.data.map((msg: MessagesModel, index: number) => {
        // 这里需要构建从数据库刷新过来的消息结构
        const parts: Array<{ type: 'text', text: string } | { type: 'file'; url: string; filename?: string; mediaType?: string }> = [];
        // 文本内容
        if (msg.content) {
          parts.push({ type: 'text' as const, text: msg.content })
        }
        // 文件（支持对象格式 { url, originalName, mediaType } 和旧格式字符串 URL）
        if (msg.fileUrls && Array.isArray(msg.fileUrls) && msg.fileUrls.length > 0) {
          msg.fileUrls.forEach((fileInfo: string | { url: string; originalName?: string; filename?: string; mediaType?: string }) => {
            let url: string;
            let filename: string;
            let mediaType: string | undefined;

            if (typeof fileInfo === 'string') {
              url = fileInfo;
              const urlParts = url.split('/');
              filename = urlParts[urlParts.length - 1] || 'file';
            } else {
              url = fileInfo.url;
              filename = fileInfo.originalName ?? fileInfo.filename ?? 'file';
              mediaType = fileInfo.mediaType;
            }

            if (!mediaType) {
              const fileExt = filename.split('.').pop()?.toLowerCase() || '';
              const mimeTypes: Record<string, string> = {
                'jpg': 'image/jpeg',
                'jpeg': 'image/jpeg',
                'png': 'image/png',
                'gif': 'image/gif',
                'webp': 'image/webp',
                'pdf': 'application/pdf',
                'doc': 'application/msword',
                'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                'txt': 'text/plain',
              };
              mediaType = mimeTypes[fileExt] || 'application/octet-stream';
            }

            parts.push({
              type: 'file' as const,
              url,
              filename,
              mediaType,
            });
          });
        }
        return {
          id: `msg-${index}`,
          role: msg.role,
          parts: parts
        };
      });

      setMessages(convertedMessages);

    } else if (previousMessenges?.data && previousMessenges.data.length === 0) {
      setMessages([]);
    }
  }, [previousMessenges?.data, setMessages, chatId])

  // 文件格式化函数
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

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
  };

  const handleSubmit = async (e?: { preventDefault?: () => void }) => {
    e?.preventDefault?.();
    if (input.trim() && status === 'ready' && transport) {

      // 如果有文件，先上传到服务器
      let uploadedFileUrls: Array<{ url: string; type: string; filename: string }> = [];
      if (selectedFiles.length > 0) {
        setUploadingFiles(true);
        try {
          const uploadResults = await uploadFiles(selectedFiles);
          uploadedFileUrls = uploadResults.map((result, index) => ({
            ...result,
            filename: selectedFiles[index].file.name
          }));

        } catch (error) {
          console.error('文件上传失败:', error);
          setUploadingFiles(false);
          return; // 上传失败，不发送消息
        }
        setUploadingFiles(false);
      }


      sendMessage({
        parts: [
          { type: 'text', text: input },
          ...uploadedFileUrls.map(file => ({
            type: 'file' as const,
            mediaType: file.type || 'application/octet-stream',
            url: file.url,
            filename: file.filename
          }))
        ]
      });
      console.log('sendMessage--->',  [
        { type: 'text', text: input },
        ...selectedFiles.map(f => ({
          type: 'file' as const,
          mediaType: f.file.type || 'application/octet-stream',
          url: f.preview || URL.createObjectURL(f.file),
          filename: f.file.name
        }))
      ])
      setInput('');
      uploadFileRef.current?.clear();
    }
  };

  // 最新的消息显示在视图最下面
  const endRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (endRef.current && !searchQuery && !isClearingHighlightRef.current) {
      // 只有在没有搜索查询时才自动滚动到底部
      endRef?.current?.scrollIntoView({ behavior: 'smooth' })
    }
    if (isClearingHighlightRef.current) {
      isClearingHighlightRef.current = false
    }
  }, [messages, searchQuery])

  // 搜索聊天记录定位 - 滚动到匹配的消息
  useLayoutEffect(() => {
    if (highlightMessageId) {
      // 使用 requestAnimationFrame 确保 DOM 已更新
      requestAnimationFrame(() => {
        setTimeout(() => {
          if (highlightMessageRef.current) {
            highlightMessageRef.current.scrollIntoView({
              behavior: 'smooth',
              block: 'center'
            })
          }
        }, 100)
      })
    }
  }, [highlightMessageId])

  // 清除高亮
  const handleClearHighlight = () => {
    if (searchQuery) {
      isClearingHighlightRef.current = true
      const chatPath = getLocalizedPath(`/chat/${chat_id}`)
      router.replace(chatPath)
    }
  }

  // 监听 messages 变化，当有新消息时使 previousMessenges 查询失效
  useEffect(() => {
    if (messages.length > 0 && chat_id) {
      // 使消息查询失效，强制重新获取
      queryClient.invalidateQueries({ queryKey: ['messages', chat_id] });
    }
  }, [messages.length, chat_id, queryClient]);

  // 自动发送第一条消息 - 确保 transport 存在
  useEffect(() => {
    if (
      chat?.data?.chat?.title &&
      chatUserId && // 使用提取的变量
      previousMessenges?.data?.length === 0 &&
      status === 'ready' &&
      !hasSentFirstMessage.current &&
      transport && // 确保 transport 已创建
      messages.length === 0 // 确保当前没有消息
    ) {
      hasSentFirstMessage.current = chat_id as string;
      sendMessage({
        text: chat.data.chat.title
      })
    }
  }, [chat?.data?.chat?.title, chatUserId, previousMessenges?.data?.length, status, sendMessage, transport, chat_id, messages.length])


  if (!user) {
    return null; // 会立即重定向，所以返回 null
  }

  return (
    <div className='h-full flex flex-col bg-white'>
      {/* 使用统一的 Header 组件 - 三区域布局 */}
      {user && (
        <Header
          variant="app"
          showMenuButton={true}
          sticky={true}
          leftContent={
            <>
              <h1 className="hidden md:block text-lg font-semibold text-gray-900">GPT</h1>
              <button className="hidden md:block text-gray-500 hover:text-gray-700">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
            </>
          }
          rightContent={
            <>
              <button className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
              </button>
              <button className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </button>
              <button className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                </svg>
              </button>
            </>
          }
        />
      )}

      {/* 消息列表区域 - 可滚动 */}
      <div className='flex-1 overflow-y-auto' onClick={handleClearHighlight}>
        <div className='flex flex-col gap-6 py-6 max-w-4xl mx-auto px-6'>
          {messages?.map(message => {
            const isHighlighted = highlightMessageId === message.id;
            // 提取文件类型的 parts
            const fileParts = message.parts?.filter(part => part.type === 'file') || [];
            const textParts = message.parts?.filter(part => part.type === 'text') || [];
            
            return (
              <div
                key={message.id}
                ref={isHighlighted ? highlightMessageRef : null}
                className={`flex flex-row gap-4 ${message?.role === 'assistant' ? 'justify-start' : "justify-end"} ${isHighlighted ? 'bg-yellow-50 rounded-lg p-2 -m-2 transition-colors' : ''
                  }`}
              >
                {message?.role === 'assistant' && (
                  <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center">
                    <GPTIcon size={28} />
                  </div>
                )}
                <div className={`flex-1 max-w-[80%] ${message?.role === 'assistant' ? '' : 'flex flex-col items-end'}`}>
                  {/* 文件缩略图列表 - 显示在消息内容上方 */}
                  {fileParts.length > 0 && (
                    <div className={`mb-2 flex flex-wrap gap-2 ${message?.role === 'assistant' ? '' : 'justify-end'}`}>
                      {fileParts.map((part, index) => {
                        if (part.type !== 'file') return null;
                        const isImage = part.mediaType?.startsWith('image/');
                        
                        return (
                          <div
                            key={index}
                            className="relative group flex items-center bg-gray-100 rounded-lg border border-gray-200 p-1.5"
                          >
                            {/* 图片预览 */}
                            {isImage && part.url ? (
                              <div className="w-10 h-10 rounded overflow-hidden flex-shrink-0">
                                <img
                                  src={part.url}
                                  alt={part.filename || 'Image'}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            ) : (
                              <div className="w-10 h-10 rounded bg-gray-200 flex items-center justify-center flex-shrink-0 text-gray-500">
                                {getFileIcon(part.mediaType || '')}
                              </div>
                            )}
                            {/* 文件信息 */}
                            <div className="flex-1 px-2 min-w-0">
                              <p className="text-xs font-medium text-gray-700 truncate max-w-[120px]">
                                {part.filename || '文件'}
                              </p>
                              {part.mediaType && (
                                <p className="text-xs text-gray-500">
                                  {part.mediaType.split('/')[1]?.toUpperCase() || 'FILE'}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  
                  {/* 消息文本内容 */}
                  <div className={`inline-block px-4 py-3 rounded-2xl ${message?.role === 'assistant'
                    ? 'bg-gray-100 text-gray-900'
                    : 'bg-blue-600 text-white'
                    }`}>
                    <div className="whitespace-pre-wrap break-words">
                      {textParts.map((part, index) =>
                        part.type === 'text' && 'text' in part ? (
                          <span key={index}>
                            {message?.role === 'assistant' ? (
                              // AI 消息使用 Markdown 渲染
                              <Markdown content={part.text} />
                            ) : searchQuery && isHighlighted ? (
                              // 用户消息且需要高亮时
                              <HighlightedText
                                text={part.text}
                                query={searchQuery} />
                            ) : (
                              // 普通文本显示
                              part.text
                            )}
                          </span>
                        ) : null,
                      )}
                    </div>
                  </div>
                </div>
                {message?.role === 'user' && (
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center overflow-hidden relative">
                    {user?.imageUrl ? (
                      <Image
                        src={user.imageUrl}
                        fill
                        alt={user.firstName || user.email || 'User'}
                        className="object-cover"
                        unoptimized
                      />
                    ) : (
                      <div className="w-full h-full items-center justify-center flex bg-blue-600">
                        <span className="text-white text-xs font-medium">
                          {user?.firstName?.[0] || user?.email?.[0]?.toUpperCase() || 'U'}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          <div ref={endRef}></div>
        </div>
      </div>

      {/* 输入框区域 */}
      <div className="w-full max-w-3xl mx-auto px-6 mb-2">
        <div className="flex flex-col items-center justify-center shadow-lg border border-gray-300 rounded-[28px] bg-white">
          <UploadFile ref={uploadFileRef} maxFilesCount={5} onFilesChange={setSelectedFiles} />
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
                placement="top"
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
  );
}