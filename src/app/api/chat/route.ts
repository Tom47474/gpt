import { convertToModelMessages, streamText } from 'ai';
import { createDeepSeek } from '@ai-sdk/deepseek';
import { auth } from '@clerk/nextjs/server';
import { createMessage } from '@/db/index';


// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

const deepseek = createDeepSeek({
    apiKey: process.env.NEXT_PUBLIC_DEEPSEEK_API_KEY,
    baseURL: process.env.NEXT_PUBLIC_BASE_URL,
})


export async function POST(req: Request) {

    const { messages, model, chatId, chatUserId } = await req.json();

    const { userId } = await auth();
    
    if (!userId || userId !== chatUserId) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }

    // 取最后一条消息，并保存到数据库中
    const lastMessage = messages[messages.length - 1];
    await createMessage(chatId, lastMessage.parts[0].text, lastMessage.role); // 存储用户的消息
    

    const result = streamText({
        model: deepseek(model),
        system: 'You are a helpful assistant.',
        messages: convertToModelMessages(messages),
        onFinish: async (res) => {
            await createMessage(chatId, res.text, 'assistant'); // 存储AI的回复消息
        }
    });

    return result.toUIMessageStreamResponse();
}