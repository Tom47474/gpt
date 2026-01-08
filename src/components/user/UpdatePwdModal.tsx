'use client'

import { createPortal } from "react-dom"
import { useState, useEffect } from "react"

interface UpdatePwdModalProps {
    isOpen: boolean
    onClose: () => void
}

export default function UpdatePwdModal({
    isOpen,
    onClose
}: UpdatePwdModalProps) {
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [error, setError] = useState('')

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

    // 验证密码一致性
    useEffect(() => {
        let timer: NodeJS.Timeout
        if (confirmPassword && password !== confirmPassword) {
            timer = setTimeout(() => {
                setError('两次输入的密码不一致')
            }, 100)
        } else {
            timer = setTimeout(() => {
                setError('')
            }, 100)
        }
        return () => clearTimeout(timer)
    }, [password, confirmPassword])

    // 关闭时重置表单
    useEffect(() => {
        if (!isOpen) {
            setTimeout(() => {
                setPassword('')
                setConfirmPassword('')
                setError('')
            }, 100)
        }
    }, [isOpen])

    const handleSubmit = () => {
        if (!password || !confirmPassword) {
            setError('请填写完整信息')
            return
        }
        if (password !== confirmPassword) {
            setError('两次输入的密码不一致')
            return
        }
        // TODO: 实现修改密码的逻辑
        console.log('修改密码:', password)
        onClose()
    }

    if (!isOpen) return null

    const modalContent = (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center px-4">
            {/* 遮罩层 */}
            <div className="fixed inset-0 backdrop-blur-sm" onClick={onClose} />

            {/* 模态框 */}
            <div
                className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                {/* 标题栏 */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
                    <h2 className="text-sm font-semibold text-gray-900">
                        修改密码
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
                <div className="px-6 py-6 flex flex-col gap-4">
                    {/* 输入密码 */}
                    <div className="flex flex-col gap-1.5">
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                            输入密码
                        </label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none transition-all"
                            placeholder="请输入新密码"
                        />
                    </div>

                    {/* 再次输入密码 */}
                    <div className="flex flex-col gap-1.5">
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                            再次输入密码
                        </label>
                        <input
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none transition-all"
                            placeholder="请再次输入新密码"
                        />
                    </div>

                    {/* 错误提示 */}
                    {error && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                            <p className="text-sm text-red-600">{error}</p>
                        </div>
                    )}

                    {/* 确认修改按钮 */}
                    <div className="flex justify-end gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                            取消
                        </button>
                        <button
                            type="button"
                            onClick={handleSubmit}
                            className="px-4 py-2 text-sm font-medium text-white bg-black hover:bg-gray-800 rounded-lg transition-colors"
                        >
                            确认修改
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )

    return createPortal(modalContent, document.body)
}