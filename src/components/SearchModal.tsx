'use client'
import { useEffect, useRef } from "react"
import { createPortal } from "react-dom"
import { ChatModel } from "@/db/schema"
import { useTranslation } from "react-i18next"
import { useRouter } from "next/navigation"
import { useLocalizedPath } from "@/hooks/useLocalizedPath"
import HighlightedText from "./HighlightedText"

type SearchResult = ChatModel & {
    matchingSnippets?: Array<{
        snippet: string
        role: string
    }>
}

type Props = {
    isOpen: boolean
    onClose: () => void
    searchQuery: string
    onSearch: (query: string) => void
    searchResults: SearchResult[]
    isLoading: boolean
}

const SearchModal: React.FC<Props> = ({
    isOpen, 
    onClose,
    searchQuery,
    onSearch,
    searchResults,
    isLoading
}) => {
    const { t } = useTranslation('common')
    const router = useRouter()
    const getLocalizedPath = useLocalizedPath()
    const inputRef = useRef<HTMLInputElement>(null)

    // 初始化时聚焦到输入框
    useEffect(() => {
        if (isOpen && inputRef.current) {
            inputRef.current.focus()
        }
    }, [isOpen])

    // 处理ESC
    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen) {
                onClose()
            }
        }
        document.addEventListener('keydown', handleEsc)
        return () => document.removeEventListener('keydown', handleEsc)
    }, [isOpen, onClose])

    // 处理点击遮罩层关闭
    const handleBackdropClick = (e: React.MouseEvent) => {
        if (e.target === e.currentTarget) {
            onClose()
        }
    }

    // 点击搜索结果
    const handleResultClick = (chatId: number) => {
        const chatPath = getLocalizedPath(`/chat/${chatId}?search=${encodeURIComponent(searchQuery)}`)
        router.push(chatPath)
        onClose()
    }

    if (!isOpen) return null

    const modalContent = (
        <div
            className="fixed inset-0 z-[9999] flex items-start justify-center pt-16 px-4"
            onClick={handleBackdropClick}
        >
            {/* 遮罩层 */}
            <div className="fixed inset-0 bg-black/20 backdrop-blur-sm" />
            
            {/* 模态框 */}
            <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl max-h-[80vh] flex flex-col">
                {/* 标题栏 */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
                    <h2 className="text-xl font-semibold text-gray-900">
                        {t('searchChatRecords')}
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                        aria-label={t('searchClose')}
                    >
                        <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* 搜索输入框 */}
                <div className="px-6 py-4 border-b border-gray-200">
                    <div className="relative">
                        <input
                            ref={inputRef}
                            type="text"
                            value={searchQuery}
                            onChange={(e) => onSearch(e.target.value)}
                            placeholder={t('searchPlaceholder')}
                            className="w-full px-4 py-3 pl-10 pr-4 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        <svg
                            className="absolute left-3 top-3.5 w-5 h-5 text-gray-400"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        {searchQuery && (
                            <button
                                onClick={() => onSearch('')}  
                                className="absolute right-3 top-3.5 text-gray-400 hover:text-gray-600"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        )}
                    </div>
                </div>

                {/* 搜索结果列表 */}
                <div className="flex-1 overflow-y-auto px-6 py-4">
                    {isLoading ? (
                        <div className="flex items-center justify-center py-8">
                            <div className="text-sm text-gray-500">{t('searchLoading')}</div>
                        </div>
                    ) : searchQuery.trim() === '' ? (
                        <div className="flex items-center justify-center py-8">
                            <div className="text-sm text-gray-500">
                                {t('searchKeywords')}
                            </div>
                        </div>
                    ) : searchResults.length === 0 ? (
                        <div className="flex items-center justify-center py-8">
                            <div className="text-sm text-gray-500">
                                {t('noSearchResults')}
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-1">
                            {searchResults.map((result) => (
                                <div
                                    key={result.id}
                                    onClick={() => handleResultClick(result.id)}
                                    className="p-4 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors border border-transparent hover:border-gray-300"
                                >
                                    {/* 聊天标题 */}
                                    <h3 className="text-sm font-semibold text-gray-900 mb-2">
                                        <HighlightedText text={result.title} query={searchQuery} />
                                    </h3>
                                    
                                    {/* 匹配的消息片段 */}
                                    {result.matchingSnippets && result.matchingSnippets.length > 0 && (
                                        <div className="mt-2">
                                            {result.matchingSnippets.map((snippet, index) => (
                                                <p
                                                    key={index}
                                                    className="text-sm text-gray-600 line-clamp-2"
                                                >
                                                    <HighlightedText text={snippet.snippet} query={searchQuery} />
                                                </p>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )

    // 使用 Portal 渲染到 body，确保在整个页面中间显示
    return createPortal(modalContent, document.body)
}

export default SearchModal