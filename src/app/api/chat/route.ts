import { convertToModelMessages, streamText, UIMessage } from 'ai';
import { createDeepSeek } from '@ai-sdk/deepseek';


// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

const deepseek = createDeepSeek({
    apiKey: process.env.NEXT_PUBLIC_DEEPSEEK_API_KEY,
    baseURL: process.env.NEXT_PUBLIC_BASE_URL,
})


export async function POST(req: Request) {

    const { messages }: { messages: UIMessage[] } = await req.json();

    const result = streamText({
        model: deepseek('deepseek-v3.2'),
        system: 'You are a helpful assistant.',
        messages: convertToModelMessages(messages),
    });

    return result.toUIMessageStreamResponse();
}