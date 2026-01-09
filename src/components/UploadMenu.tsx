'use client'

import { useState, useRef, useEffect } from 'react'


interface MenuOption {
    id: string
    label: string
    icon: React.ReactNode
    onClick?: () => void
}

interface UploadMenuProps {
    onFileSelect?: (files: FileList | null) => void
    accept?: string
    multiple?: boolean
    options?: MenuOption[]
}

const DEFAULT_OPTIONS: MenuOption[] = [
    {
        id: 'upload',
        label: '添加照片和文件',
        icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
            </svg>
        )
    },
    // {
    //     id: 'create-image',
    //     label: '创建图片',
    //     icon: (
    //         <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    //             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
    //         </svg>
    //     )
    // },
    // {
    //     id: 'think',
    //     label: '思考',
    //     icon: (
    //         <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    //             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
    //         </svg>
    //     )
    // },
    // {
    //     id: 'research',
    //     label: '深度研究',
    //     icon: (
    //         <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    //             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    //         </svg>
    //     )
    // },
    // {
    //     id: 'shopping',
    //     label: '智能购物',
    //     icon: (
    //         <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    //             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
    //         </svg>
    //     )
    // },
    // {
    //     id: 'learn',
    //     label: '研究与学习',
    //     icon: (
    //         <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    //             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    //         </svg>
    //     )
    // },
]

export default function UploadMenu({
    onFileSelect,
    accept = "image/*,.pdf,.doc,.docx,.txt",
    multiple = true,
    options = DEFAULT_OPTIONS
}: UploadMenuProps) {
    const [menuOpen, setMenuOpen] = useState(false)
    const menuRef = useRef<HTMLDivElement>(null)
    const buttonRef = useRef<HTMLButtonElement>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)

    // 点击外部关闭菜单
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                menuRef.current &&
                !menuRef.current.contains(event.target as Node) &&
                buttonRef.current &&
                !buttonRef.current.contains(event.target as Node)
            ) {
                setMenuOpen(false)
            }
        }

        if (menuOpen) {
            document.addEventListener('mousedown', handleClickOutside)
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside)
        }
    }, [menuOpen])

    const handleMenuToggle = () => {
        setMenuOpen(!menuOpen)
    }

    const handleMenuOptionClick = (option: MenuOption) => {
        if (option.id === 'upload') {
            // 触发文件选择
            fileInputRef.current?.click()
            setMenuOpen(false)
        } else if (option.onClick) {
            // 执行自定义点击处理
            option.onClick()
            setMenuOpen(false)
        } else {
            // 默认行为：关闭菜单
            setMenuOpen(false)
        }
    }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files
        if (onFileSelect) {
            onFileSelect(files)
        }
        // 重置 input，允许重复选择同一文件
        if (fileInputRef.current) {
            fileInputRef.current.value = ''
        }
    }

    return (
        <div className="relative flex-shrink-0">
            <button
                ref={buttonRef}
                className="flex-shrink-0 text-gray-500 hover:text-gray-700 cursor-pointer transition-colors"
                onClick={handleMenuToggle}
                aria-label="打开上传菜单"
            >
                {menuOpen ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                )}
            </button>

            {/* 下拉菜单 */}
            {menuOpen && (
                <div
                    ref={menuRef}
                    className="absolute bottom-full left-0 mb-2 w-56 bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden z-50"
                    style={{ maxHeight: '400px', overflowY: 'auto' }}
                >
                    {options.map((option) => (
                        <button
                            key={option.id}
                            onClick={() => handleMenuOptionClick(option)}
                            className="w-full flex items-center gap-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-50 transition-colors first:rounded-t-xl last:rounded-b-xl cursor-pointer"
                        >
                            <span className="text-gray-600 flex-shrink-0">
                                {option.icon}
                            </span>
                            <span className="text-sm font-medium">{option.label}</span>
                        </button>
                    ))}
                </div>
            )}

            {/* 隐藏的文件输入 */}
            <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept={accept}
                multiple={multiple}
                onChange={handleFileChange}
            />
        </div>
    )
}