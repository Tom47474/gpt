import { createUser, getUserByEmail } from "@/db";
import { generateToken, setAuthCookie } from "@/lib/auth";
import { Token } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { use } from "react";


export async function POST(req: Request) {
    try {
        const { email, password, firstName, lastName } = await req.json();

        if (!email || !password) {
            return NextResponse.json({
                error: 'Email and password are required'
            }, { status: 400 })
        }

        // check user exist
        const existingUser = await getUserByEmail(email);
        if (existingUser) {
            return NextResponse.json(
                { error: 'User already exists' },
                { status: 400 }
            )
        }

        // create user
        const user = await createUser(email, password, firstName, lastName);
        if (!user) {
            return NextResponse.json(
                { error: 'Failed to create user' },
                { status: 500 }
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
        console.error('Error registering user:', error);
        return NextResponse.json(
            { error: 'Failed to register user' },
            { status: 500 }
        )
    }
}