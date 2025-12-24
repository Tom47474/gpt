import { auth } from "@clerk/nextjs/server";
import { createChat } from '@/db/index'



export async function POST(req: Request) {
    const {title, model} = await req.json();
    const {userId} = await auth();
    if (userId) {
        // 创建一个chat
        const newChat = await createChat(title, userId, model)
        // 返回新chat的id
        return new Response(JSON.stringify({id: newChat?.id}), {status: 200})
    }
    return new Response(null, {status: 200})
    
}