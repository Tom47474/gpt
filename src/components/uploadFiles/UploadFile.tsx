'use client'

import { useState, useEffect, forwardRef, useImperativeHandle } from 'react';

export interface FileItem {
    id: string;
    file: File;
    preview?: string;
}

interface UploadFileProps {
    maxFilesCount: number;
    onFilesChange?: (files: FileItem[]) => void;
    accept?: string;
}

export interface UploadFileHandle {
    handleFileSelect: (files: FileList | null) => void;
    clear: () => void;
}

const UploadFile = forwardRef<UploadFileHandle, UploadFileProps>(({
    maxFilesCount = 5,
    onFilesChange,
    accept = "image/*,.pdf,.doc,.docx,.txt",
}, ref) => {
    const [selectedFiles, setSelectedFiles] = useState<FileItem[]>([]);
    const [filesLimitMessage, setFilesLimitMessage] = useState<string>('');

    const clear = () => {
        selectedFiles.forEach(fileItem => {
            if (fileItem.preview) {
                URL.revokeObjectURL(fileItem.preview);
            }
        });
        setSelectedFiles([]);
        if (onFilesChange) {
            onFilesChange([])
        }
    }

    const handleFileSelect = (files: FileList | null) => {
        if (!files || files.length === 0) return;
        // 上传的文件
        const fileArray = Array.from(files);
        // 已经上传过的文件的数量
        const currentFilesCount = selectedFiles.length;
        // 去重
        const uniqueFilesArray = fileArray.filter(newFile => {
            return !selectedFiles.some((existingFile: FileItem) =>
                existingFile.file.name === newFile.name &&
                existingFile.file.size === newFile.size &&
                existingFile.file.lastModified === newFile.lastModified
            )
        })

        // 上传的文件的数量
        const newFilesCount = uniqueFilesArray.length;
        // 总文件数量
        const totalCount = currentFilesCount + newFilesCount;

        if (totalCount > maxFilesCount) {
            const allowedCount = maxFilesCount - currentFilesCount;
            if (allowedCount <= 0) {
                setFilesLimitMessage(`最多上传${maxFilesCount}个文件`);
                return;
            }
            uniqueFilesArray.splice(allowedCount);
            setFilesLimitMessage(`最多上传${maxFilesCount}个文件，当前已上传${currentFilesCount}个文件，最多再上传${allowedCount}个文件`);
        } else {
            setFilesLimitMessage('');
        }

        // 拿到新上传的文件
        const newFiles: FileItem[] = [];

        uniqueFilesArray.forEach((file) => {
            const fileItem: FileItem = {
                id: `${Date.now()}-${Math.random()}`,
                file: file,
            };
            // 如果是图片，则预览
            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    const preview = e.target?.result as string;
                    // 如果已有的文件有这个图片的预览，则更新
                    setSelectedFiles((prev: FileItem[]) => prev.map((item: FileItem) =>
                        item.id === fileItem.id ? { ...item, preview } : item
                    ))
                }
                reader.readAsDataURL(file);  // 将图片文件读取为base64格式
            }
            newFiles.push(fileItem);
        })

        const updatedFiles = [...selectedFiles, ...newFiles];
        setSelectedFiles(updatedFiles);

        // 通知父组件文件变化
        if (onFilesChange) {
            onFilesChange(updatedFiles);
        }
    }

    // 暴露 handleFileSelect 方法给父组件
    useImperativeHandle(ref, () => ({
        handleFileSelect,
        clear
    }));

    useEffect(() => {
        if (selectedFiles.length < maxFilesCount) {
            setTimeout(() => {
                setFilesLimitMessage('');
            }, 0);
        }
    }, [selectedFiles.length, maxFilesCount])

    useEffect(() => {
        if (onFilesChange) {
            onFilesChange(selectedFiles);
        }
    }, [selectedFiles, onFilesChange])

    const handleRemoveFile = (id: string) => {
        setSelectedFiles((prev: FileItem[]) => {
            const fileToRemove = prev.find(item => item.id === id);
            if (fileToRemove?.preview) {
                URL.revokeObjectURL(fileToRemove.preview);
            }
            const updatedFiles = prev.filter(item => item.id !== id);

            return updatedFiles;
        })
    }

    const formatFileSize = (bytes: number): string => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    }

    const getFileIcon = (type: string) => {
        if (type.startsWith('image/')) {
            return (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
            );
        }
        return (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
        );
    }


    return (
        <>
            {selectedFiles.length > 0 && (
                <div className="w-full px-4 pt-4 pb-2 border-b border-gray-100">
                    <div className="flex flex-wrap gap-3">
                        {selectedFiles.map((fileItem) => (
                            <div
                                key={fileItem.id}
                                className="relative group flex items-center bg-gray-100 rounded-lg border border-gray-200 p-1">
                                {/* 图片预览 */}
                                {fileItem.preview ? (
                                    <div className="w-9 h-9 rounded overflow-hidden flex-shrink-0">
                                        <img
                                            src={fileItem.preview}
                                            alt={fileItem.file.name}
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                ) : (
                                    <div className="w-9 h-9 rounded bg-gray-200 flex items-center justify-center flex-shrink-0 text-gray-500">
                                        {getFileIcon(fileItem.file.type)}
                                    </div>
                                )}
                                {/* 文件信息 */}
                                <div className="flex-1 p-1">
                                    <p className="text-sm font-medium text-gray-700 truncate max-w-[150px]">
                                        {fileItem.file.name}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                        {formatFileSize(fileItem.file.size)}
                                    </p>
                                </div>
                                <button
                                    onClick={() => handleRemoveFile(fileItem.id)}
                                    className="flex-shrink-0 w-6 h-6 flex items-center justify-center text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors cursor-pointer">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                        ))}
                    </div>
                    {filesLimitMessage && (
                        <div className="text-sm text-red-500 mt-2">
                            {filesLimitMessage}
                        </div>
                    )}
                </div>
            )}
        </>
    )
})

UploadFile.displayName = 'UploadFile'

export default UploadFile