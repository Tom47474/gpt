
import { searchChats } from '@/db/index';
import { getCurrentUser } from '@/lib/auth';

export async function POST(req: Request) {
    const user = await getCurrentUser();
    if (!user) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    }
    try {
        const { query } = await req.json()
        if (!query || typeof query !== 'string' || query.trim() === '') {
            return new Response(JSON.stringify([]), { status: 200 })
        }
        const res = await searchChats(user.id.toString(), query.trim())
        return new Response(JSON.stringify(res), { status: 200 })

    } catch (error) {
        return new Response(JSON.stringify({ error: 'Internal Server Error' }), { status: 500 });
    }
}