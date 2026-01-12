import { NextRequest, NextResponse } from 'next/server';
import { readFile, readdir } from 'fs/promises';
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



    // 获取头像目录路径（支持多个可能的路径）
    // 在 standalone 模式下，process.cwd() 应该是 .next/standalone 目录
    // PM2 的 cwd 设置为 $DEPLOY_ROOT/current/.next/standalone
    const cwd = process.cwd();
    const possiblePaths = [
      join(cwd, 'public', 'avatars'), // 标准路径
      join(cwd, '..', 'public', 'avatars'), // 如果 cwd 不对，尝试上一级
    ];
    
    // 查找文件存在的路径
    let filePath: string | null = null;
    let avatarsDir: string | null = null;
    
    for (const dir of possiblePaths) {
      const testPath = join(dir, filename);
      if (existsSync(testPath)) {
        filePath = testPath;
        avatarsDir = dir;
        break;
      }
    }
    
    // 如果没找到，使用第一个路径（用于日志）
    if (!avatarsDir) {
      avatarsDir = possiblePaths[0];
      filePath = join(avatarsDir, filename);
    }

    // 添加调试日志（始终记录，便于排查问题）
    console.log('Avatar request:', {
      filename,
      cwd,
      avatarsDir,
      filePath,
      exists: filePath ? existsSync(filePath) : false,
      possiblePaths
    });

    // 检查文件是否存在
    if (!filePath || !existsSync(filePath)) {
      // 列出目录内容以便调试
      let dirContents: string[] = [];
      try {
        if (avatarsDir && existsSync(avatarsDir)) {
          dirContents = (await readdir(avatarsDir)).slice(0, 10);
        }
      } catch {
        // 忽略读取目录错误
      }
      
      console.error('Avatar file not found:', {
        filename,
        cwd,
        avatarsDir,
        filePath,
        possiblePaths,
        dirExists: avatarsDir ? existsSync(avatarsDir) : false,
        dirContents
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
