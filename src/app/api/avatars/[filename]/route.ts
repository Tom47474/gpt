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
      : join(process.cwd(), '..', 'avatars');
    
    const filePath = join(avatarsDir, filename);

    // 检查文件是否存在
    if (!existsSync(filePath)) {
      return new NextResponse('File not found', { status: 404 });
    }

    // 读取文件
    const fileBuffer = await readFile(filePath);
    
    // 返回文件
    return new NextResponse(fileBuffer);
  } catch (error) {
    console.error('Error serving avatar:', error);
    return new NextResponse('Internal server error', { status: 500 });
  }
}
