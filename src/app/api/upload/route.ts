import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
const bucketSDK = require('@/lib/bucketSDK');

export async function POST(req: Request) {
    try {

        const user = await getCurrentUser();
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const formData = await req.formData();
        const file = formData.get('file') as File;
        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        }
        if (file.size > 20 * 1024 * 1024) {
            return NextResponse.json({ error: 'File size must be less than 20MB' }, { status: 400 });
        }

        const SecretId = process.env.COS_SECRET_ID;
        const SecretKey = process.env.COS_SECRET_KEY;
        const Bucket = process.env.COS_BUCKET;
        const Region = process.env.COS_REGION;
        if (!SecretId || !SecretKey || !Bucket || !Region) {
            return NextResponse.json({ error: 'Server COS config missing' }, { status: 500 });
        }
        const ext = file.name.split('.').pop() || 'bin';
        const objectKey = `uploads/${user.id}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
        const buffer = Buffer.from(await file.arrayBuffer());
        const contentType = file.type || 'application/octet-stream';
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
            },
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
        });

        if (!putRes.ok) {
            const errText = await putRes.text();
            console.error('COS upload failed:', putRes.status, errText);
            return NextResponse.json({ error: 'Failed to upload to COS' }, { status: 500 });
        }

        const fileUrl = `https://${Bucket}.cos.${Region}.myqcloud.com/${objectKey}`;
        return NextResponse.json({
            fileUrl,
            fileType: contentType,
            fileName: file.name,
        });

    } catch (error) {
        console.error('Upload error:', error);
        return NextResponse.json({ error: 'Failed to upload file' }, { status: 500 });
    }
}