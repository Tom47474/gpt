'use client';

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import type { Components } from 'react-markdown';
import 'highlight.js/styles/github.css';

interface MarkdownProps {
  content: string;
  className?: string;
}

/**
 * Markdown 渲染组件
 * 
 * 功能特性:
 * - 支持 GitHub Flavored Markdown (表格、删除线、任务列表等)
 * - 代码块语法高亮 (使用 highlight.js github 主题)
 * - 自定义渲染器优化样式
 * 
 * @param content - Markdown 内容字符串
 * @param className - 可选的自定义类名
 */
export default function Markdown({ content, className = '' }: MarkdownProps) {
  return (
    <div className={`markdown-body ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={
          {
            // 自定义代码块渲染
            code(props) {
              const { node, inline, className, children, ...restProps } = props;
              const match = /language-(\w+)/.exec(className || '');
              return !inline && match ? (
                <pre className="bg-gray-50 rounded-lg p-4 overflow-x-auto my-2">
                  <code className={className} {...restProps}>
                    {children}
                  </code>
                </pre>
              ) : (
                <code className="bg-gray-100 rounded px-1.5 py-0.5 text-sm" {...restProps}>
                  {children}
                </code>
              );
            },
            // 自定义段落渲染
            p(props) {
              const { node, ...restProps } = props;
              return <p className="mb-2 last:mb-0" {...restProps} />;
            },
            // 自定义列表渲染
            ul(props) {
              const { node, ...restProps } = props;
              return <ul className="list-disc list-inside mb-2 space-y-1" {...restProps} />;
            },
            ol(props) {
              const { node, ...restProps } = props;
              return <ol className="list-decimal list-inside mb-2 space-y-1" {...restProps} />;
            },
            // 自定义引用块渲染
            blockquote(props) {
              const { node, ...restProps } = props;
              return (
                <blockquote
                  className="border-l-4 border-gray-300 pl-4 italic my-2 text-gray-700 bg-gray-50 py-2 pr-2 rounded-r"
                  {...restProps}
                />
              );
            },
            // 自定义表格渲染
            table(props) {
              const { node, ...restProps } = props;
              return (
                <div className="overflow-x-auto my-2">
                  <table className="min-w-full border-collapse border border-gray-300" {...restProps} />
                </div>
              );
            },
            th(props: any) {
              const { node, ...restProps } = props;
              return (
                <th className="border border-gray-300 px-3 py-2 bg-gray-100 font-semibold" {...restProps} />
              );
            },
            td(props: any) {
              const { node, ...restProps } = props;
              return (
                <td className="border border-gray-300 px-3 py-2" {...restProps} />
              );
            },
            // 自定义标题渲染
            h1(props: any) {
              const { node, ...restProps } = props;
              return <h1 className="text-2xl font-bold mt-4 mb-2" {...restProps} />;
            },
            h2(props: any) {
              const { node, ...restProps } = props;
              return <h2 className="text-xl font-bold mt-3 mb-2" {...restProps} />;
            },
            h3(props: any) {
              const { node, ...restProps } = props;
              return <h3 className="text-lg font-bold mt-2 mb-1" {...restProps} />;
            },
            // 自定义链接渲染
            a(props: any) {
              const { node, ...restProps } = props;
              return (
                <a
                  className="text-blue-600 hover:underline break-all"
                  target="_blank"
                  rel="noopener noreferrer"
                  {...restProps}
                />
              );
            },
          } as Components
        }
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
