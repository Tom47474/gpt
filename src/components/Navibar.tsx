'use client'

import React from "react";
import { usePathname, useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import { ChatModel } from "@/db/schema";
import { GPTIcon } from '@/components/Icons'


type Props = {}

const Navibar = (props: Props) => {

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

    return (
        <div className="h-screen bg-gray-50">
            <div className='flex items-center justify-center'>
                <GPTIcon className='mr-2' size={28} />
                <p className='font-bold text-2xl'>
                    GPT
                </p>
            </div>
            <div className='h-10 flex items-center justify-center mt-4 cursor-pointer'
                onClick={() => {
                    router.push('/')
                }}>
                <p className='h-full w-2/3 bg-blue-100 rounded-lg flex items-center justify-center'>创建新会话</p>
            </div>

            {/* 目录 */}
            <div className='flex flex-col items-center justify-center gap-2 p-6'>
                {chats?.data?.map((chat: ChatModel) => {
                    return (  // 添加 return 语句
                        <div className='w-full h-8 cursor-pointer items-center justify-start flex'
                            key={chat.id}
                            onClick={() => {
                                router.push(`/chat/${chat.id}`)
                            }}>
                            <p className={`font-extralight text-sm line-clamp-1 ${pathName === `/chat/${chat.id}` ? 'text-blue-700' : ''} `}>
                                {chat?.title}
                            </p>
                        </div>
                    )
                })}
            </div>

        </div>
    )
}

export default Navibar;