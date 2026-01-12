import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await params;
    
    // 安全验证：只允许字母、数字、点、连字符和下划线
    if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
      return new NextResponse('Invalid filename', { status: 400 });
    }



    // 获取头像目录路径（从环境变量或默认路径）
    const avatarsDir = process.env.AVATARS_UPLOAD_DIR 
      ? process.env.AVATARS_UPLOAD_DIR
      : join(process.cwd(), 'public', 'avatars');
    
    const filePath = join(avatarsDir, filename);

    // 添加调试日志（生产环境可以移除或改为条件日志）
    if (process.env.NODE_ENV !== 'production') {
      console.log('Avatar request:', {
        filename,
        cwd: process.cwd(),
        avatarsDir,
        filePath,
        exists: existsSync(filePath)
      });
    }

    // 检查文件是否存在
    if (!existsSync(filePath)) {
      console.error('Avatar file not found:', {
        filename,
        cwd: process.cwd(),
        avatarsDir,
        filePath,
        envDir: process.env.AVATARS_UPLOAD_DIR
      });
      return new NextResponse('File not found', { status: 404 });
    }

    // 读取文件
    const fileBuffer = await readFile(filePath);
    
    // 根据文件扩展名确定 Content-Type
    const ext = filename.split('.').pop()?.toLowerCase();
    const contentType = ext === 'jpg' || ext === 'jpeg' 
      ? 'image/jpeg' 
      : ext === 'png' 
      ? 'image/png' 
      : ext === 'gif'
      ? 'image/gif'
      : ext === 'webp'
      ? 'image/webp'
      : 'image/jpeg';

    // 返回文件，设置适当的缓存头
    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (error) {
    console.error('Error serving avatar:', error);
    return new NextResponse('Internal server error', { status: 500 });
  }
}
