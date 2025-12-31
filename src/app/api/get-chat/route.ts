
import { getChat } from "@/db/index";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: Request) {
    const { chatId } = await req.json();

    const user = await getCurrentUser();
    
    if (!user) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }
    const chat = await getChat(chatId, user.id.toString());
    return new Response(JSON.stringify({ chat }), { status: 200 });
}