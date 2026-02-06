import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { updateUserImageUrl } from '@/db/index';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

const bucketSDK = require('@/lib/bucketSDK')

export async function POST(req: Request) {
    try {
        // 1. 验证用户身份
        const user = await getCurrentUser();
        if (!user) {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            );
        }

        // 2. 获取上传的文件
        const formData = await req.formData();
        const image = formData.get('image') as File;

        if (!image) {
            return NextResponse.json(
                { error: 'No image file provided' },
                { status: 400 }
            );
        }

        // 3. 验证文件类型
        if (!image.type.startsWith('image/')) {
            return NextResponse.json(
                { error: 'File must be an image' },
                { status: 400 }
            );
        }

        // 4. 验证文件大小（最大 5MB）
        if (image.size > 5 * 1024 * 1024) {
            return NextResponse.json(
                { error: 'Image size must be less than 5MB' },
                { status: 400 }
            );
        }

        const SecretId = process.env.COS_SECRET_ID;
        const SecretKey = process.env.COS_SECRET_KEY;
        const Bucket = process.env.COS_BUCKET;
        const Region = process.env.COS_REGION;
        if (!SecretId || !SecretKey || !Bucket || !Region) {
            console.error('Missing COS env');
            return NextResponse.json({ error: 'Server COS config missing' }, { status: 500 });
        }

        // 5. 生成唯一文件名（用户ID + 时间戳 + 扩展名）
        const fileExtension = image.name.split('.').pop() || 'jpg';
        const objectKey = `avatars/${user.id}-${Date.now()}.${fileExtension}`;
        
        const bytes = await image.arrayBuffer();
        const buffer = Buffer.from(bytes);
        const contentType = image.type || 'image/jpeg';
        const contentLength = buffer.length;

        const authorization = bucketSDK.getAuth({
            SecretId,
            SecretKey,
            Bucket,
            Region,
            Key: objectKey,
            method: 'put',
            Headers: {
                'Content-Type': contentType,
                'Content-Length': contentLength,
            }
        });

        const cosPutUrl = `https://${Bucket}.cos.${Region}.myqcloud.com/${encodeURIComponent(objectKey).replace(/%2F/g, '/')}`;
        
        const putRes = await fetch(cosPutUrl, {
            method: 'PUT',
            headers: {
                Authorization: authorization,
                'Content-Type': contentType,
                'Content-Length': String(contentLength),
            },
            body: buffer,
        })
        if (!putRes.ok) {
            const errText = await putRes.text();
            console.error('COS upload failed:', putRes.status, errText);
            return NextResponse.json({ error: 'Failed to upload to COS' }, { status: 500 });
        }
        const imageUrl = `https://${Bucket}.cos.${Region}.myqcloud.com/${objectKey}`;
        const updatedUser = await updateUserImageUrl(user.id, imageUrl);
        if (!updatedUser) {
            return NextResponse.json({ error: 'Failed to update database' }, { status: 500 });
        }

        return NextResponse.json({ imageUrl });
    } catch (error) {
        console.error('Error uploading avatar:', error);
        return NextResponse.json(
            { error: 'Failed to upload avatar' },
            { status: 500 }
        );
    }
}

