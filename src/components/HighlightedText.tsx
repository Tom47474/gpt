'use client'

import React from 'react'

type HighlightedTextProps = {
    text: string
    query?: string | null
    highlightClassName?: string
}

export default function HighlightedText({
    text,
    query,
    highlightClassName = 'bg-yellow-300 text-gray-900 px-1 rounded'
}: HighlightedTextProps) {
    if (!query || !query.trim()) {
        return <>{text}</>
    }

    const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const parts = text.split(new RegExp(`(${escapedQuery})`, 'gi'))

    return (
        <>
          {parts.map((part, index) => 
            part.toLowerCase() === query.toLowerCase() ? (
              <mark key={index} className={highlightClassName}>
                {part}
              </mark>
            ) : (
              <React.Fragment key={index}>{part}</React.Fragment>
            )
          )}
        </>
      )
}