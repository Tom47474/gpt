'use client';

import { useChat } from '@ai-sdk/react';
import { useState } from 'react';
import EastIcon from '@mui/icons-material/East';
import { DefaultChatTransport } from 'ai';

export default function Page() {
  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({
      api: '/api/chat',
    }),
  });


  const [input, setInput] = useState('');

  const handleSubmit = (e?: { preventDefault?: () => void }) => {
    e?.preventDefault?.();
    if (input.trim() && status === 'ready') {
      sendMessage({ text: input });
      setInput('');
    }
  };

  return (
    <div className='flex flex-col h-screen items-center' >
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
      </div>

      {/* 输入框 */}
      <div className="flex flex-col items-center justify-center mb-8 shadow-lg border-[1px] border-gray-300 h-30 rounded-lg w-2/3">
        <textarea
          className="w-full rounded-lg p-3 h-28 focus:outline-none"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={status !== 'ready'}
          placeholder="输入问题"
        >
        </textarea>
        <div className="flex flex-row items-center justify-between w-full h-12 mb-2">
          <div 
            className={`flex items-center justify-center border-2 mr-4 border-black p-1 rounded-full cursor-pointer ${status !== 'ready' ? 'opacity-50 cursor-not-allowed' : ''}`}
            onClick={handleSubmit}
          >
            <EastIcon></EastIcon>
          </div>
        </div>
      </div>
    </div>
  );
}