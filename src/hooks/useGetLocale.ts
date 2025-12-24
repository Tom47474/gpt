import { useParams } from "next/navigation";


export function useGetLocale() {
    const params = useParams()
    const locale = params?.locale as string
    return locale
}