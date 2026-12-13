import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/shared/ThemeProvider'
import { getBranding, brandCssVars } from '@/lib/branding'
import { APP_NAME, APP_TAGLINE } from '@/lib/brand'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  title: `${APP_NAME} — ${APP_TAGLINE}`,
  description: 'Build, assign and track employee training.',
  icons: { icon: '/favicon.svg' },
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
      </body>
    </html>
  )
}
