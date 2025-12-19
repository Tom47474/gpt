'use client';

import { useChat } from '@ai-sdk/react';
import { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import { DefaultChatTransport } from 'ai';
import { SendIcon } from '@/components/Icons';
import axios from 'axios';
import { useQuery } from '@tanstack/react-query';
import { MessagesModel } from '@/db/schema';

export default function Page() {

  const { chat_id } = useParams();

  // 判断用户是否有这个信息记录
  const { data: chat } = useQuery({
    queryKey: ['chat', chat_id],
    queryFn: async () => {
      return await axios.post(`/api/get-chat`, {
        chatId: chat_id,
      })
    }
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

  const [model, setModel] = useState("deepseek-v3")
  const handleChangeModel = () => {
    setModel(model === 'deepseek-v3' ? 'deepseek-r1' : 'deepseek-v3')
  }

  const hasSentFirstMessage = useRef(false)


  const { messages, sendMessage, status, setMessages } = useChat({
    transport: new DefaultChatTransport({
      api: '/api/chat',
      body: {
        model: model,
        chatId: chat_id,
        chatUserId: chat?.data?.chat?.userId,
      }
    })
  });

  useEffect(() => {
    if (previousMessenges?.data && previousMessenges.data.length > 0) {
      const convertedMessages = previousMessenges.data.map((msg: MessagesModel, index: number) => ({
        id: `msg-${index}`,
        role: msg.role,
        parts: [{ type: 'text' as const, text: msg.content }]
      }));
      setMessages(convertedMessages);
    }
  }, [previousMessenges?.data, setMessages])


  const [input, setInput] = useState('');

  const handleSubmit = (e?: { preventDefault?: () => void }) => {
    e?.preventDefault?.();
    if (input.trim() && status === 'ready') {
      sendMessage({ text: input });
      setInput('');
    }
  };

  // 最新的消息显示在视图最下面
  const endRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (endRef.current) {
      endRef?.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages])

  console.log('chat-->', chat)


  useEffect(() => {
    if (chat?.data?.chat?.title &&
      chat?.data?.chat?.userId &&
      previousMessenges?.data?.length === 0 &&
      status === 'ready' &&
      !hasSentFirstMessage.current
    ) {
      hasSentFirstMessage.current = true;
      sendMessage({
        text: chat?.data?.chat?.title
      })
    }
  }, [chat?.data?.chat?.title, chat?.data?.chat?.userId, previousMessenges, status, sendMessage])




  return (
    <div className='h-screen flex flex-col items-center' >
      <div className='flex flex-col w-2/3 gap-8 overflow-y-auto justify-between flex-1 mb-8'>
        <div className='h-4'></div>
        <div className='flex flex-col gap-8 flex-1'>
          {messages?.map(message => (
            <div
              key={message.id}
              className={`rounded-lg flex flex-row ${message?.role === 'assistant' ? 'justify-start mr-18' : "justify-end ml-10"}`}
            >
              <p className={`inline-block p-2 rounded-lg ${message?.role === 'assistant' ? 'bg-blue-300' : 'bg-slate-100'}`}>
                {message.parts?.map((part, index) =>
                  part.type === 'text' ? <span key={index}>{part.text}</span> : null,
                )}
              </p>
            </div>
          ))}
        </div>
        <div className='h-4' ref={endRef}>
        </div>
      </div>

      {/* 输入框 */}
      <div className="flex flex-col items-center justify-center mb-8 shadow-lg border-[1px] border-gray-300 h-30 rounded-[28px] w-2/3">
        <textarea
          className="w-full rounded-lg p-3 h-28 focus:outline-none mt-1"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={status !== 'ready'}
          placeholder="请输入问题......"
        >
        </textarea>
        <div className="flex flex-row items-center justify-between w-full h-12 mb-2">
          <div>
            <div className={`flex flex-row items-center justify-center rounded-lg border-[1px] px-2 py-1 ml-3 cursor-pointer
                ${model === 'deepseek-r1' ? "border-blue-300 bg-blue-200" : "border-gray-300"}`}
              onClick={handleChangeModel}
            >
              <p className="text-sm">
                深度思考(R1)
              </p>
            </div>
          </div>
          <div
            className={`flex items-center justify-center mr-4 cursor-pointer ${status !== 'ready' ? 'opacity-50 cursor-not-allowed' : ''}`}
            onClick={handleSubmit}
          >
            <SendIcon size={32} />
          </div>
        </div>
      </div>
    </div>
  );
}