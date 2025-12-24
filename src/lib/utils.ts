

/**
 * 根据当前路径和语言构建带有语言前缀的路径---处理跳转路径
 * @param path 目标路径（如 '/sign-in' 或 '/chat/123'）
 * @param currentPathname 当前路径名（如 '/en' 或 '/zh/chat/123'）
 * @returns 带语言前缀的路径
 */
export function getLocalizedPath(path: string, currentPathname?: string) {
    if (path.startsWith('/en/') || path.startsWith('/zh/')) {
        return path
    }

    const pathSeg = (currentPathname || '').split('/').filter(Boolean)
    const locale = pathSeg[0] === 'en' ? 'en' : 'zh'

    if (locale === 'en') {
        return `/en${path}`
    } else {
        return path.startsWith('/') ? path : `/${path}`
    }
}
/**
 * 从路径中提取语言
 * @param pathname 
 * @returns 语言（如 'en' 或 'zh'）
 */
export function getLocaleFromPath(pathname: string) : string {
    const pathSeg = pathname.split('/').filter(Boolean)
    return pathSeg[0] === 'en' ? 'en' : 'zh'
}