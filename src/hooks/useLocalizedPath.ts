

import { useParams } from 'next/navigation'
import { getLocalizedPath } from '@/lib/utils'

export function useLocalizedPath() {
    const params = useParams()
    const locale = params?.locale as string
    return (path: string) => {
        return getLocalizedPath(path, locale)
    }
}