import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { verifyToken } from '@/lib/auth'

// 定义公开路由（不需要认证）
const isPublicRoute = (pathname: string): boolean => {
  const publicRoutes = [
    '/',
    '/zh',
    '/en',
    '/sign-in',
    '/sign-up',
    '/api/chat',
    '/api/auth',
    '/api/upload-avatar',
  ]
  
  return publicRoutes.some(route => {
    // 支持通配符匹配，如 /sign-in(.*)
    if (route.includes('(')) {
      const pattern = new RegExp(route.replace(/\(\.\*\)/g, '.*'))
      return pattern.test(pathname)
    }
    return pathname === route || pathname.startsWith(route + '/')
  })
}

// 定义有效的 API 路由
const VALID_API_ROUTES = [
  '/api/chat',
  '/api/create-chat',
  '/api/get-chat',
  '/api/get-chats',
  '/api/get-messages',
  '/api/search-chats',
  '/api/auth', // 认证相关 API 也是有效的
  '/api/upload-avatar',
  '/api/avatars', // 头像访问 API
  '/api/upload',
]

// 检查是否是有效的 API 路由
function isValidApiRoute(pathname: string): boolean {
  return VALID_API_ROUTES.some(route => 
    pathname === route || pathname.startsWith(`${route}/`)
  )
}

// 检查是否是有效的 locale 路径（/zh 或 /en，后面跟 / 或结束）
function isValidLocalePath(pathname: string): boolean {
  return /^\/(zh|en)(\/|$)/.test(pathname)
}

// 从请求中获取并验证 token
function getAuthToken(req: NextRequest): string | null {
  return req.cookies.get('auth-token')?.value || null
}

// 检查用户是否已认证
function isAuthenticated(req: NextRequest): boolean {
  const token = getAuthToken(req)
  if (!token) {
    return false
  }
  const payload = verifyToken(token)
  return payload !== null
}

export default async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  // 0. 处理旧的头像 URL 格式（/avatars/xxx），重定向到新的 API 路由
  if (pathname.startsWith('/avatars/') && !pathname.startsWith('/api/avatars/')) {
    const filename = pathname.replace('/avatars/', '')
    // 安全验证：只允许字母、数字、点、连字符和下划线
    if (/^[a-zA-Z0-9._-]+$/.test(filename)) {
      const url = req.nextUrl.clone()
      url.pathname = `/api/avatars/${filename}`
      return NextResponse.redirect(url, 301) // 301 永久重定向
    }
  }

  // 1. 直接放行静态资源和头像 API 路由
  if (pathname.startsWith('/api/avatars/') ||
      pathname.startsWith('/images/') ||
      pathname.match(/\.(jpg|jpeg|png|gif|webp|svg|ico)$/i)) {
    return NextResponse.next()
  }

  // 2. 处理 API 路由：验证并拦截无效的 API 路径
  if (pathname.startsWith('/api')) {
    // 头像 API 路由已经在上面的 1 步骤处理了，直接放行
    if (pathname.startsWith('/api/avatars/')) {
      return NextResponse.next()
    }
    
    // 检查是否是有效的 API 路由
    if (!isValidApiRoute(pathname)) {
      return new NextResponse(null, { status: 404 })
    }
    
    // 有效的 API 路由继续处理
    // 检查是否需要认证（非公开路由需要认证）
    if (!isPublicRoute(pathname)) {
      if (!isAuthenticated(req)) {
        return new NextResponse(
          JSON.stringify({ error: 'Unauthorized' }),
          {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          }
        )
      }
    }
    return NextResponse.next()
  }

  // 3. 处理无效的 locale 路径（如 /zhkkk, /enkkk）
  if (pathname.startsWith('/zh') || pathname.startsWith('/en')) {
    if (!isValidLocalePath(pathname)) {
      return new NextResponse(null, { status: 404 })
    }
  }

  // 4. 如果访问 /zh 或 /zh/xxx，重定向到去掉 /zh 的路径（中文不显示前缀）
  if (pathname === '/zh' || pathname.startsWith('/zh/')) {
    const url = req.nextUrl.clone()
    url.pathname = pathname.replace('/zh', '') || '/'
    return NextResponse.redirect(url)
  }

  // 5. 如果访问根路径 /，内部重写为 /zh（URL保持为 /）
  if (pathname === '/') {
    const url = req.nextUrl.clone()
    url.pathname = '/zh'
    return NextResponse.rewrite(url)
  }

  // 6. 如果访问中文路径（没有 /en 前缀，也不是 /zh），重写为 /zh/xxx（URL保持不变）
  // 这样可以让 /chat/123 匹配到 [locale]/chat/[chat_id] 路由
  if (!pathname.startsWith('/en') && !pathname.startsWith('/zh') && !pathname.startsWith('/_next')) {
    const url = req.nextUrl.clone()
    url.pathname = `/zh${pathname}`
    return NextResponse.rewrite(url)
  }

  // 7. 权限检查（页面路由）
  // 如果访问的是需要认证的页面，检查用户是否已登录
  if (!isPublicRoute(pathname)) {
    if (!isAuthenticated(req)) {
      // 重定向到登录页面
      const signInUrl = new URL('/sign-in', req.url)
      // 保存原始 URL 以便登录后重定向
      signInUrl.searchParams.set('redirect', pathname)
      return NextResponse.redirect(signInUrl)
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
}