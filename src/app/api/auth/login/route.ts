import { verifyUserPassword } from "@/db";
import { generateToken, setAuthCookie } from "@/lib/auth";
import { NextResponse } from "next/server";


export async function POST(req: Request) {
    try {
        const {email, password} = await req.json();
        if (!email || !password) {
            return NextResponse.json(
                { error: 'Email and password are required' },
                { status: 400 }
            )
        }
        // check user exist
        const user = await verifyUserPassword(email, password);
        if (!user) {
            return NextResponse.json(
                { error: 'Invalid email or password' },
                { status: 401 }
            )
        }

        // generate token
        const token  = generateToken({
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            imageUrl: user.imageUrl,
        })

        // set cookie
        await setAuthCookie(token);
        return NextResponse.json({
            user: {
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                imageUrl: user.imageUrl,
            }
        })
    } catch (error) {
        console.error('Error logging in:', error);
        return NextResponse.json(
            { error: 'Failed to login' },
            { status: 500 }
        )
    }
}