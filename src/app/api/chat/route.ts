import { streamText } from 'ai';
import { createOpenAI } from '@ai-sdk/openai';
import { createMessage } from '@/db/index';
import { getCurrentUser } from '@/lib/auth';

export const maxDuration = 30;
// const MAX_CONTEXT_MESSAGES = 20;

/* =========================
   Provider
========================= */
const openaiProvider = createOpenAI({
  apiKey: process.env.DASHSCOPE_API_KEY,
  baseURL: process.env.NEXT_PUBLIC_BASE_URL,
});

/* =========================
   Types
========================= */
type Part = {
  type: 'text' | 'file';
  text?: string;
  url?: string;
  mediaType?: string;
  filename?: string;
};

type UIMessage = {
  role: 'user' | 'assistant' | 'system';
  parts?: Part[];
};

/* =========================
   Helpers
========================= */

/** 鉴权 */
async function assertChatOwner(chatUserId: string) {
  const user = await getCurrentUser();
  if (!user || user.id.toString() !== chatUserId) {
    throw new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }
  return user;
}

/** 解析用户最后一条消息（文本 + 文件） */
function parseUserMessage(message: UIMessage) {
  const textPart = message.parts?.find(p => p.type === 'text');
  const text = textPart?.text ?? '';

  const files =
    message.parts
      ?.filter(p => p.type === 'file' && p.url)
      .map(p => ({
        url: p.url!,
        originalName: p.filename ?? 'file',
        mediaType: p.mediaType,
      })) ?? [];

  return { text, files };
}

/** 构建绝对 URL（图片必须是公网） */
function createAbsoluteUrlResolver(req: Request) {
  const protocol = req.headers.get('x-forwarded-proto') ?? 'https';
  const host = req.headers.get('host') ?? '';
  const baseUrl = host ? `${protocol}://${host}` : '';

  return (url: string) =>
    url.startsWith('http://') || url.startsWith('https://')
      ? url
      : `${baseUrl}${url}`;
}

/** UI messages → Model messages */
function buildModelMessages(messages: UIMessage[], toAbsoluteUrl: (url: string) => string) {
//   const contextMessages = messages.slice(-MAX_CONTEXT_MESSAGES);

  return messages.map(msg => {
    if (msg.role === 'system') {
      const text = msg.parts?.find(p => p.type === 'text')?.text ?? '';
      return { role: 'system' as const, content: text };
    }

    if (msg.role === 'assistant') {
      const text = msg.parts?.find(p => p.type === 'text')?.text ?? '';
      return { role: 'assistant' as const, content: text };
    }

    // user（支持多模态）
    const content: Array<
      | { type: 'text'; text: string }
      | { type: 'file'; data: URL; mediaType: string }
    > = [];

    for (const part of msg.parts ?? []) {
      if (part.type === 'text' && part.text) {
        content.push({ type: 'text', text: part.text });
      }

      if (
        part.type === 'file' &&
        part.url &&
        part.mediaType?.startsWith('image/')
      ) {
        content.push({
          type: 'file',
          data: new URL(toAbsoluteUrl(part.url)),
          mediaType: part.mediaType,
        });
      }
    }

    return { role: 'user' as const, content };
  });
}

/** 日志（调试模型入参） */
function logModelMessages(modelMessages: any[]) {
  const log = modelMessages.map(m => ({
    role: m.role,
    content: Array.isArray(m.content)
      ? m.content.map((p: any) =>
          p.type === 'file'
            ? { type: 'file', mediaType: p.mediaType, url: p.data.toString() }
            : p
        )
      : m.content,
  }));

  console.log('[chat] 发给模型的消息结构:', JSON.stringify(log, null, 2));
}

/* =========================
   API Handler
========================= */
export async function POST(req: Request) {
  const { messages, model, chatId, chatUserId } = await req.json();

  // 1. 鉴权
  await assertChatOwner(chatUserId);

  // 2. 解析并保存用户最后一条消息
  const lastMessage: UIMessage = messages[messages.length - 1];
  const { text, files } = parseUserMessage(lastMessage);

  await createMessage(
    chatId,
    text,
    lastMessage.role,
    files.length ? files : undefined
  );

  // 3. 构建模型消息
  const toAbsoluteUrl = createAbsoluteUrlResolver(req);
  const modelMessages = buildModelMessages(messages, toAbsoluteUrl);

  logModelMessages(modelMessages);

  // 4. 调用模型（流式）
  const result = streamText({
    model: openaiProvider.chat(model) as any,
    system: 'You are a helpful assistant.',
    messages: modelMessages,
    onFinish: async res => {
      await createMessage(chatId, res.text, 'assistant');
    },
  });

  return result.toUIMessageStreamResponse();
}
