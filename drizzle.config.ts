import { config } from 'dotenv';
import { resolve } from 'path';
import { defineConfig } from 'drizzle-kit';

// 优先加载 .env.local，如果不存在则加载 .env
const envPath = resolve(__dirname, '.env.local');
const fallbackPath = resolve(__dirname, '.env');

config({ path: envPath });
if (!process.env.DATABASE_URL) {
  config({ path: fallbackPath });
}

export default defineConfig({
  out: './drizzle',
  schema: './src/db/schema.ts',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL || '',
  },
});