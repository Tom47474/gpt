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

  const handleFileSelect = (files: FileList | null) => {
    uploadFileRef.current?.handleFileSelect(files);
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

  const [model, setModel] = useState("kimi-k2-thinking")

  useEffect(() => {
    if(chat?.data?.chat?.model) {
      setTimeout(() => {
        setModel(chat?.data?.chat?.model);
      }, 0);
    }
  }, [chat?.data?.chat?.model])

  const MODEL_OPTIONS: SelectOption[] = [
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

  useEffect(() => {
    if (previousMessenges?.data && previousMessenges?.data?.length > 0) {
      const convertedMessages = previousMessenges.data.map((msg: MessagesModel, index: number) => ({
        id: `msg-${index}`,
        role: msg.role,
        parts: [{ type: 'text' as const, text: msg.content }]
      }));
      setMessages(convertedMessages);
    } else if (previousMessenges?.data && previousMessenges.data.length === 0) {
      setMessages([]);
    }
  }, [previousMessenges?.data, setMessages, chatId])

  const handleSubmit = (e?: { preventDefault?: () => void }) => {
    e?.preventDefault?.();
    if (input.trim() && status === 'ready' && transport) {
      sendMessage({ text: input });
      setInput('');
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
                <div className={`flex-1 max-w-[80%] ${message?.role === 'assistant' ? '' : 'flex justify-end'}`}>
                  <div className={`inline-block px-4 py-3 rounded-2xl ${message?.role === 'assistant'
                      ? 'bg-gray-100 text-gray-900'
                      : 'bg-blue-600 text-white'
                    }`}>
                    <div className="whitespace-pre-wrap break-words">
                      {message.parts?.map((part, index) =>
                        part.type === 'text' && 'text' in part ? (
                          <span key={index}>
                            {searchQuery && isHighlighted
                              ? <HighlightedText
                                text={part.text}
                                query={searchQuery} />
                              : (part.text)
                            }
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