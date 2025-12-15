'use client'

import React from 'react'
import { IconBase } from './IconBase'

interface IconProps {
    className?: string;
    style?: React.CSSProperties;
    onClick?: () => void;
    size?: number | string;
}

export const GPTIcon: React.FC<IconProps> = (props) => {
    return <IconBase type="icon-chatgpt" {...props} />
}

export const SendIcon: React.FC<IconProps> = (props) => {
    return <IconBase type="icon-fasong-jiantou" {...props} />
}