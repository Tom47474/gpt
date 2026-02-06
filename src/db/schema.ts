import { integer, pgTable, serial, text, varchar, timestamp } from "drizzle-orm/pg-core";

export const chatsTable = pgTable("chats", {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    title: text("title").notNull(),
    model: text("model").notNull()
})

export const messagesTable = pgTable("messages", {
    id: serial("id").primaryKey(),
    chatId: integer("chat_id").references(() => chatsTable.id),
    role: text("role").notNull(),
    content: text("content").notNull(),
    fileUrls: text("file_urls"),
})


// 用户表
export const usersTable = pgTable("users", {
    id: serial("id").primaryKey(),
    email: varchar("email", { length: 255 }).notNull().unique(),
    password: text("password").notNull(), // 存储加密后的密码
    firstName: varchar("first_name", { length: 100 }),
    lastName: varchar("last_name", { length: 100 }),
    imageUrl: text("image_url"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
})

export type ChatModel = typeof chatsTable.$inferSelect
export type MessagesModel = typeof messagesTable.$inferSelect