import { auth } from '@clerk/nextjs/server';
import { searchChats } from '@/db/index';

export async function POST(req: Request) {
    const { userId } = await auth();
    if (!userId) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    }
    try {
        const { query } = await req.json()
        if (!query || typeof query !== 'string' || query.trim() === '') {
            return new Response(JSON.stringify([]), { status: 200 })
        }
        const res = await searchChats(userId, query.trim())
        return new Response(JSON.stringify(res), { status: 200 })

    } catch (error) {
        return new Response(JSON.stringify({ error: 'Internal Server Error' }), { status: 500 });
    }
}