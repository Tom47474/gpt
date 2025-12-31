import { getChats } from '@/db/index'
import { getCurrentUser } from "@/lib/auth";



export async function POST(req: Request) {

    const user = await getCurrentUser();
    if (user) {
        const chats = await getChats(user.id.toString())
        return new Response(JSON.stringify(chats), {status: 200})
    }
    return new Response(null, {status: 200});
    
}