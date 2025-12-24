import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'

const isPublicRoute = createRouteMatcher([
  '/',
  '/zh',
  '/zh(.*)',     
  '/en',
  '/en(.*)',     
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/api/chat'
])

export default clerkMiddleware(async (auth, req) => {

  const { pathname } = req.nextUrl

   // 如果访问 /zh 或 /zh/xxx，重定向到去掉 /zh 的路径（中文不显示前缀）
   if (pathname === '/zh' || pathname.startsWith('/zh/')) {
    const url = req.nextUrl.clone()
    url.pathname = pathname.replace('/zh', '') || '/'
    return NextResponse.redirect(url)
  }

  // 如果访问根路径 /，内部重写为 /zh（URL保持为 /）
  if (pathname === '/') {
    const url = req.nextUrl.clone()
    url.pathname = '/zh'
    return NextResponse.rewrite(url)
  }

  // 如果访问中文路径（没有 /en 前缀，也不是 /zh），重写为 /zh/xxx（URL保持不变）
  // 这样可以让 /chat/123 匹配到 [locale]/chat/[chat_id] 路由
  if (!pathname.startsWith('/en') && !pathname.startsWith('/zh') && !pathname.startsWith('/api') && !pathname.startsWith('/_next')) {
    const url = req.nextUrl.clone()
    url.pathname = `/zh${pathname}`
    return NextResponse.rewrite(url)
  }

  if (!isPublicRoute(req)) {
    await auth.protect()
  }

  return NextResponse.next()
})

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
}