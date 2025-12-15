import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { chatsTable, messagesTable } from './db/schema';
import { eq, desc, and } from 'drizzle-orm';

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
export const createMessage = async (chatId: number, content: string, role: string) => {
    try{
        const [newMessage] = await db.insert(messagesTable).values({
            chatId: chatId,
            content: content,
            role: role,
        }).returning()
        return newMessage
    } catch(error) {
        console.error('Error creating message:', error)
        return null
    }
}

export const getMessage = async (chatId: number) => {
    try {
        const message = await db.select().from(messagesTable).where(eq(messagesTable.chatId, chatId))
        return message
    } catch(error) {
        console.error('Error getting message by chatId:', error)
        return null
    }
}