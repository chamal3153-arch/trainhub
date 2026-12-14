import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/shared/ThemeProvider'
import { getBranding, brandCssVars } from '@/lib/branding'
import { APP_NAME, APP_TAGLINE } from '@/lib/brand'
import { RegisterServiceWorker } from '@/components/pwa/RegisterServiceWorker'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  title: `${APP_NAME} — ${APP_TAGLINE}`,
  description: 'Build, assign and track employee training.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180' }],
  },
  appleWebApp: {
    capable: true,
    title: APP_NAME,
    statusBarStyle: 'default',
  },
  applicationName: APP_NAME,
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#1E1B4B',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Per-org accent colour: overrides the violet design tokens for this tenant.
  const { brandColor } = await getBranding()
  const brandCss = brandCssVars(brandColor)

  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased">
        {brandCss && <style data-brand="accent" dangerouslySetInnerHTML={{ __html: brandCss }} />}
        <ThemeProvider />
        {children}
        <RegisterServiceWorker />
      </body>
    </html>
  )
}
