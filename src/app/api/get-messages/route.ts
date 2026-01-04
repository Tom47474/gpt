import { getMessage } from '@/db/index';
import { getCurrentUser } from '@/lib/auth';

export async function POST(req: Request) {
    const { chatId, chatUserId } = await req.json();
    const user = await getCurrentUser();
    if (!user || user.id.toString() !== chatUserId) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }
    const messages = await getMessage(chatId)
    return new Response(JSON.stringify(messages), { status: 200 });
}