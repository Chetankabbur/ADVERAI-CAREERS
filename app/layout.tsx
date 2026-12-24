import { Analytics } from '@vercel/analytics/next'
import { Geist, Geist_Mono } from 'next/font/google'
import type { Metadata, Viewport } from 'next'
import './globals.css'

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  title: 'Careers at Adverai — Make the next thing matter',
  description: 'Build more thoughtful advertising with a team that pairs creative instinct with intelligent technology.',
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/Adverai.jpg',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/Adverai.jpg',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/iAdverai.jpg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/Adverai.jpg',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#f7f8fa',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="bg-background">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
