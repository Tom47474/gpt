import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { chatsTable, messagesTable, ChatModel, usersTable } from './schema';
import { eq, desc, and, ilike, inArray } from 'drizzle-orm';
import { hashPassword, verifyPassword } from '../lib/auth';

const sql = neon(process.env.DATABASE_URL!);
const db = drizzle({ client: sql });



// chats
export const createChat = async (title: string, userId: string, model: string) => {
    try {
        const [newChat] = await db.insert(chatsTable).values({
            title,
            userId,
            model,
        }).returning()
        return newChat
    } catch (error) {
        console.error('Error creating chat:', error)
        return null
    }
}

export const getChat = async (chatId: number, userId: string) => {
    try {
        const chat = await db.select().from(chatsTable).where(and(eq(chatsTable.id, chatId), eq(chatsTable.userId, userId)))
        if (chat.length === 0) {
            return null
        }
        return chat[0]
    } catch (error) {
        console.error('Error getting chat:', error)
        return null
    }
}

export const getChats = async (userId: string) => {
    try {
        const charts = await db.select().from(chatsTable).where(eq(chatsTable.userId, userId)).orderBy(desc(chatsTable.id))
        return charts
    } catch (error) {
        console.error('Error getting charts:', error)
        return null
    }
}


// messages
export const createMessage = async (
    chatId: number, 
    content: string, 
    role: string,
    fileUrls?: Array<{ url: string; originalName: string; mediaType?: string }>,
) => {
    try {
        const [newMessage] = await db.insert(messagesTable).values({
            chatId: chatId,
            content: content,
            role: role,
            fileUrls: fileUrls && fileUrls.length > 0 ? JSON.stringify(fileUrls) : null,
        }).returning()
        return newMessage
    } catch (error) {
        console.error('Error creating message:', error)
        return null
    }
}

export const getMessage = async (chatId: number) => {
    try {
        const message = await db.select().from(messagesTable).where(eq(messagesTable.chatId, chatId))
        return message.map(msg => ({
            ...msg,
            fileUrls: msg.fileUrls ? JSON.parse(msg.fileUrls) : null,
        }))
    } catch (error) {
        console.error('Error getting message by chatId:', error)
        return null
    }
}

/**
 * 搜索聊天记录
 * 支持在聊天标题和消息内容中搜索关键词
 * @param userId - 用户ID，用于过滤只搜索该用户的聊天记录
 * @param query - 搜索关键词
 * @returns 匹配的聊天记录数组，每个记录包含匹配的消息片段预览
 */
export const searchChats = async (userId: string, query: string) => {
    try {
        const searchPattern = `%${query}%`
        
        // 路径1：通过聊天标题匹配
        // 搜索标题中包含关键词的聊天记录
        const chatsByTitle = await db.select().from(chatsTable)
            .where(and(eq(chatsTable.userId, userId), ilike(chatsTable.title, searchPattern))).orderBy(desc(chatsTable.id))
        
        // 路径2：通过消息内容匹配
        // 搜索消息内容中包含关键词的所有消息
        const messages = await db.select({
            id: messagesTable.id,
            chatId: messagesTable.chatId,
            content: messagesTable.content,
            role: messagesTable.role,
        }).from(messagesTable)
            .where(ilike(messagesTable.content, searchPattern))

        // 从匹配的消息中提取聊天ID列表（去重）
        const matchingChatsIds = [...new Set(messages.map(m => m.chatId).filter(Boolean))]
        
        // 根据匹配的消息ID，获取对应的聊天记录
        let chatsByContent: ChatModel[] = [];
        if (matchingChatsIds.length > 0) {
            chatsByContent = await db.select().from(chatsTable).where(
                and(eq(chatsTable.userId, userId), inArray(chatsTable.id, matchingChatsIds as number[]))
            ).orderBy(desc(chatsTable.id));
        }

        // 合并两种搜索路径的结果
        const allChats = [...chatsByTitle, ...chatsByContent]
        
        // 按聊天ID去重（同一个聊天可能同时匹配标题和消息内容）
        const uniqueChats = Array.from(
            new Map(allChats.map(chat => [chat.id, chat])).values()
        )
        
        // 为每个聊天记录添加匹配的消息片段预览
        const results = uniqueChats.map(chat => {
            // 找到该聊天中所有匹配关键词的消息
            const matchingMessages = messages.filter(m => m.chatId === chat.id).map(
                m => {
                    const content = m.content;
                    // 查找关键词在消息中的位置（不区分大小写）
                    const index = content.toLowerCase().indexOf(query.toLowerCase())
                    if (index !== -1) {
                        // 提取关键词前后各50个字符作为预览片段
                        const start = Math.max(0, index - 50);
                        const end = Math.min(content.length, index + query.length + 50);
                        const snippet = content.substring(start, end);
                        return {
                            snippet: (start > 0 ? '...' : '') + snippet + (end < content.length ? '...' : ''),
                            role: m.role
                        };
                    }
                    return null;
                }
            ).filter(Boolean);

            // 返回聊天记录，并附加匹配的消息片段（只取第一个用于预览）
            return {
                ...chat, 
                matchingSnippets: matchingMessages.slice(0, 1)
            }
        })

        // 按ID降序排序（最新的在前）
        return results.sort((a, b) => b.id - a.id);
    } catch (error) {
        console.error('Error searching chats:', error)
        return null
    }
}


export const createUser = async (email: string, password: string, firstName?: string, lastName?: string) => {
    try {
        const hashedPassword = await hashPassword(password);
        const [newUser] = await db.insert(usersTable).values({
            email,
            password: hashedPassword,
            firstName,
            lastName,
        }).returning();
        return newUser;
    } catch (error) {
        console.error('Error creating user:', error);
        return null;
    }
}

export const getUserByEmail = async (email: string) => {
    try {
        const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
        return user || null;
    } catch (error) {
        console.error('Error getting user by email:', error);
        return null;
    }
}

export const getUserById = async (id: number) => {
    try {
        const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id)).limit(1);
        return user || null;
    } catch (error) {
        console.error('Error getting user by id:', error);
        return null;
    }
}

export const verifyUserPassword = async (email: string, password: string) => {
    const user = await getUserByEmail(email);
    if (!user) {
        return null;
    }
    
    const isValid = await verifyPassword(password, user.password);
    if (!isValid) {
        return null;
    }
    
    // 返回用户信息（不包含密码）
    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
}

export const updateUserImageUrl = async (userId: number, imageUrl: string) => {
    try {
        const [updatedUser] = await db.update(usersTable)
            .set({ 
                imageUrl,
                updatedAt: new Date()
            })
            .where(eq(usersTable.id, userId))
            .returning();
        return updatedUser;
    } catch (error) {
        console.error('Error updating user image URL:', error);
        return null;
    }
}