'use client'

import { useTranslation } from "react-i18next"
import { UserMenuUser } from "./UserMenu"
import { useEffect, useState, useRef } from "react"
import { createPortal } from "react-dom"
import Image from "next/image"
import UpdatePwdModal from "./UpdatePwdModal"
import axios from "@/lib/axios"
import { useAuth } from "@/app/contexts/AuthContext"

interface UserManageModalProps {
    isOpen: boolean
    onClose: () => void
    user: UserMenuUser
}

export default function UserManageModal({
    isOpen,
    onClose,
    user
}: UserManageModalProps) {
    const { t } = useTranslation('common')
    const { refreshUser } = useAuth()
    const [updatePwdModalIsOpen, setUpdatePwdModalIsOpen] = useState(false)
    const [firstName, setFirstName] = useState(user.firstName || '')
    const [lastName, setLastName] = useState(user.lastName || '')
    const [imageUrl, setImageUrl] = useState(user.imageUrl || '')
    const [uploading, setUploading] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)

    // 当 user prop 更新时，同步更新本地 state
    useEffect(() => {
        setImageUrl(user.imageUrl || '')
        setFirstName(user.firstName || '')
        setLastName(user.lastName || '')
    }, [user])


    // 处理图像文件的选择
    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        if (!file.type.startsWith('image/')) {
            alert('请选择一个图像文件')
            return
        }
        if (file.size > 5 * 1024 * 1024) {
            alert('图片大小不能超过 5MB')
            return
        }
        // 预览图片
        const reader = new FileReader()
        reader.onload = (e) => {
            const result = e.target?.result as string
            setImageUrl(result)
        }
        reader.readAsDataURL(file)

        console.log(file)

        // 上传文件
        uploadImage(file)
    }

    const uploadImage = async (file: File) => {
        setUploading(true)
        try {
            const formData = new FormData()
            formData.append('image', file)
            const res = await axios.post('/api/upload-avatar', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            })         
            if (res.data.imageUrl) {
                setImageUrl(res.data.imageUrl)
                await refreshUser()
            }
        } catch (error) {
            console.error('上传头像失败:', error)
            alert('上传头像失败，请重试')
            setImageUrl(user.imageUrl || '')
        } finally {
            setUploading(false)
        }
    }

    // 触发文件选择
    const handleUploadClick = () => {
        fileInputRef.current?.click()
    }


    // ESC关闭
    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen) {
                onClose()
            }
        }
        document.addEventListener('keydown', handleEsc)
        return () => document.removeEventListener('keydown', handleEsc)
    }, [isOpen, onClose])

    if (!isOpen) return

    const modalContent = (
        <div
            className="fixed inset-0 z-[9999] flex items-center justify-center px-4"
        >
            {/* 遮罩层 */}
            <div className="fixed inset-0 backdrop-blur-sm" />

            {/* 模态框 */}
            <div
                className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                {/* 标题栏 */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
                    <h2 className="text-sm font-semibold text-gray-900">
                        {t('manageAccount')}
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                        aria-label="Close"
                    >
                        <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* 内容区域 */}
                <div className="px-6 py-6 flex flex-col gap-3">
                    {/* 隐藏的文件输入 */}
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileSelect}
                        className="hidden"
                    />

                    {/* 用户头像和上传按钮 */}
                    <div className="flex flex-row items-start gap-3 mb-6">
                        {/* 左侧：头像和上传区域 */}
                        <div className="flex flex-row items-start gap-3 flex-1">
                            {/* 头像占位符 */}
                            {user.imageUrl || imageUrl ? (
                                <div className="rounded-full overflow-hidden relative"
                                    style={{ width: '52px', height: '52px', aspectRatio: '1 / 1' }}>
                                    <Image
                                        src={user.imageUrl || imageUrl}
                                        alt={user.firstName || user.email || 'User'}
                                        fill
                                        className="object-cover"
                                        unoptimized
                                    />
                                </div>
                            ) : (
                                <div className="rounded-full bg-blue-600 flex items-center justify-center"
                                    style={{ width: '52px', height: '52px', aspectRatio: '1 / 1' }}>
                                    <span className="text-white text-xs font-medium">
                                        {user.firstName?.[0] || user.email?.[0]?.toUpperCase() || 'U'}
                                    </span>
                                </div>
                            )}

                            {/* 上传按钮和邮箱提示 */}
                            <div className="flex flex-col gap-2">
                                <button
                                    type="button"
                                    onClick={handleUploadClick}
                                    disabled={uploading}
                                    className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-1.5 justify-center disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                    </svg>
                                    {uploading ? '上传中...' : '上传头像'}
                                </button>

                                {/* 邮箱提示 */}
                                <div className="px-3 py-1.5 bg-gray-50 rounded-lg flex items-center gap-1.5">
                                    <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                    </svg>
                                    <span className="text-xs text-gray-700">{user.email}</span>
                                </div>
                            </div>
                        </div>

                    </div>

                    {/* 姓名输入框 */}
                    <div className="grid grid-cols-2 gap-4 mb-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                姓氏
                            </label>
                            <input
                                type="text"
                                value={firstName}
                                onChange={(e) => setFirstName(e.target.value)}
                                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none transition-all"
                                placeholder="First name"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                名字
                            </label>
                            <input
                                type="text"
                                value={lastName}
                                onChange={(e) => setLastName(e.target.value)}
                                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none transition-all"
                                placeholder="Last name"
                            />
                        </div>
                    </div>

                    {/* 修改密码按钮 */}
                    <div className="flex justify-between">
                        <button
                            type="button"
                            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                            onClick={() => setUpdatePwdModalIsOpen(true)}
                        >
                            修改密码
                        </button>
                        <button
                            type="button"
                            className="px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors cursor-pointer"
                            style={{ backgroundColor: '#dc2626' }}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#b91c1c'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#dc2626'}
                        >
                            保存修改
                        </button>
                    </div>
                </div>
            </div>
            <UpdatePwdModal isOpen={updatePwdModalIsOpen} onClose={() => setUpdatePwdModalIsOpen(false)} />
        </div>
    )

    return createPortal(modalContent, document.body)
}

