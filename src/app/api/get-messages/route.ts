import { getMessage } from '@/db/index';
import { auth } from '@clerk/nextjs/server';

export async function POST(req: Request) {
    const { chatId, chatUserId } = await req.json();
    const { userId } = await auth();
    if (!userId || userId !== chatUserId) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }
    const messages = await getMessage(chatId)
    return new Response(JSON.stringify(messages), { status: 200 });
}