'use client'

import { useState, useRef, useEffect } from 'react'

export interface SelectOption {
  key: string
  label: string
  disabled?: boolean
}

interface SelectComponentProps {
  options: SelectOption[]
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  className?: string
  placement?: 'top' | 'bottom'
}

export default function SelectComponent({
  options,
  value,
  onChange,
  placeholder,
  className,
  placement = 'bottom'
}: SelectComponentProps) {
  const [isOpen, setIsOpen] = useState(false)
  const selectRef = useRef<HTMLDivElement>(null)

  // 点击外部关闭下拉框
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (selectRef.current && !selectRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  // 按 ESC 键关闭
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const selectedOption = options.find(option => option.key === value)

  const handleSelect = (optionKey: string) => {
    onChange?.(optionKey)
    setIsOpen(false)
  }

  const menuClasses = placement === 'top' 
    ?  'absolute left-0 bottom-full mb-1 w-full bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-20 max-h-60 overflow-auto'
    : 'absolute left-0 top-full mt-1 w-full bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-20 max-h-60 overflow-auto'


  return (
    <div className={`relative ${className}`} ref={selectRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex flex-row items-center justify-between rounded-lg border px-3 py-1.5 bg-white border-gray-300 hover:bg-gray-50 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors min-w-[150px]"
      >
        <span className="text-sm text-gray-700">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <svg
          className={`w-4 h-4 text-gray-500 ml-2 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <>
          {/* 遮罩层 */}
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />
          
          {/* 下拉菜单 */}
          <div className={menuClasses}>
            {options.map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => !option.disabled && handleSelect(option.key)}
                disabled={option.disabled}
                className={`w-full text-left px-3 py-2 text-sm transition-colors ${
                  value === option.key
                    ? 'bg-blue-50 text-blue-700 font-medium'
                    : option.disabled
                    ? 'text-gray-400 cursor-not-allowed'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}