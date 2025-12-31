import { createChat } from '@/db/index'
import { getCurrentUser } from "@/lib/auth";



export async function POST(req: Request) {
    const {title, model} = await req.json();
    const user = await getCurrentUser();
    if (user) {
        // 创建一个chat
        const newChat = await createChat(title, user.id.toString(), model)
        // 返回新chat的id
        return new Response(JSON.stringify({id: newChat?.id}), {status: 200})
    }
    return new Response(null, {status: 200})
    
}