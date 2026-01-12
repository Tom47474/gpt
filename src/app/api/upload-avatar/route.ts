import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { updateUserImageUrl } from '@/db/index';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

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

        // 5. 生成唯一文件名（用户ID + 时间戳 + 扩展名）
        const fileExtension = image.name.split('.').pop() || 'jpg';
        const fileName = `${user.id}-${Date.now()}.${fileExtension}`;
        
        // 6. 设置保存路径（保存到 public/avatars 目录）
        // 在 standalone 模式下，process.cwd() 应该是 .next/standalone 目录
        // PM2 的 cwd 设置为 $DEPLOY_ROOT/current/.next/standalone
        const avatarsDir = join(process.cwd(), 'public', 'avatars');

        // 7. 如果目录不存在，创建目录
        if (!existsSync(avatarsDir)) {
            await mkdir(avatarsDir, { recursive: true });
        }

        // 8. 将文件保存到服务器
        const filePath = join(avatarsDir, fileName);
        const bytes = await image.arrayBuffer();
        const buffer = Buffer.from(bytes);
        await writeFile(filePath, buffer);
        
        // 添加调试日志
        console.log('Avatar uploaded:', {
            fileName,
            cwd: process.cwd(),
            avatarsDir,
            filePath,
            fileSize: buffer.length,
            exists: existsSync(filePath)
        });

        // 9. 生成文件的访问 URL（通过 API 路由访问）
        const imageUrl = `/api/avatars/${fileName}`;

        // 10. 更新数据库中的 imageUrl
        const updatedUser = await updateUserImageUrl(user.id, imageUrl);
        
        if (!updatedUser) {
            // 如果数据库更新失败，删除已保存的文件
            const fs = await import('fs/promises');
            try {
                await fs.unlink(filePath);
            } catch (err) {
                console.error('Failed to delete file after DB update failure:', err);
            }
            return NextResponse.json(
                { error: 'Failed to update database' },
                { status: 500 }
            );
        }

        // 11. 返回成功响应
        return NextResponse.json({ imageUrl });
    } catch (error) {
        console.error('Error uploading avatar:', error);
        return NextResponse.json(
            { error: 'Failed to upload avatar' },
            { status: 500 }
        );
    }
}

