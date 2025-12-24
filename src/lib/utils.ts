

/**
 * 根据当前路径和语言构建带有语言前缀的路径---处理跳转路径
 * @param path 目标路径（如 '/sign-in' 或 '/chat/123'）
 * @param currentPathname 当前路径名（如 '/en' 或 '/zh/chat/123'）
 * @returns 带语言前缀的路径
 */
export function getLocalizedPath(path: string, locale?: string) {

    const normalPath = path.startsWith('/') ? path : `/${path}`
    if (normalPath === '/en' || normalPath === '/zh' || normalPath.startsWith('/en/') || normalPath.startsWith('/zh/')) {
        return normalPath
    }

    const detectedLocale = locale === 'en' ? 'en' : 'zh'
    if (detectedLocale === 'en') {
        return `/en${normalPath}`
    } else {
        return normalPath
    }
}