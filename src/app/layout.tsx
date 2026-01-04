import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'GPT',
  description: 'GPT is a chatbot that can help you with your questions',
  icons: {
    icon: '/gpt.png',
    shortcut: '/gpt.png',
    apple: '/gpt.png',
  },
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="zh">
            <body>
                {children}
            </body>
        </html>
    )
}