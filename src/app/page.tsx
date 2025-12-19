'use client'
import { useState } from "react";
import EastIcon from '@mui/icons-material/East'
import axios from 'axios'
import { useRouter } from 'next/navigation'
import { useUser } from '@clerk/nextjs'
import { SendIcon } from '@/components/Icons'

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
    <div className="h-screen flex flex-col items-center">
      <div className="h-1/5"></div>
      <div className="w-3/5">
        <p className="text-bold text-2xl text-center">
          有什么可以帮您的吗
        </p>
        <div className="flex flex-col items-center justify-center mt-4 shadow-lg border-[1px] 
          border-gray-300 h-40 rounded-[28px]">
          <textarea
            className="w-full rounded-lg p-3 h-30 focus:outline-none mt-1"
            value={input}
            onChange={(e) => setInput(e.target.value)}></textarea>

          <div className="flex flex-row items-center justify-between w-full h-12 mb-2">
            <div>
              <div className={`flex flex-row items-center justify-center rounded-lg border-[1px] px-2 py-1 ml-2 cursor-pointer
                ${model === 'deepseek-r1' ? "border-blue-300 bg-blue-200" : "border-gray-300"}`}
                onClick={handleChangeModel}
              >
                <p className="text-sm">
                  深度思考(R1)
                </p>
              </div>
            </div>

            <div className="flex items-center justify-center mr-4 cursor-pointer
              " onClick={handleSubmit}>
              <SendIcon size={32} />
            </div>
            
          </div>
        </div>
      </div>
    </div>
  );
}
