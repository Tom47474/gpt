'use client'
import React from 'react'

interface IconBaseProps {
    type: string;
    className?: string;
    style?: React.CSSProperties;
    onClick?: () => void;
    size?: number | string;
}

/**
 * 基础图标组件
 * 所有 IconFont 图标都基于此组件
 */
export const IconBase: React.FC<IconBaseProps> = ({
    type,
    className = '',
    style,
    onClick,
    size,
    ...props
}) => {
    const mergedStyle: React.CSSProperties = {
        ...(size && { fontSize: typeof size === 'number' ? `${size}px` : size }),
        ...style,
    };

    return (
        <i
            className={`iconfont ${type} ${className}`}
            style={mergedStyle}
            onClick={onClick}
            {...props}
        />
    )
}