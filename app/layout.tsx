import type { Metadata, Viewport } from 'next'
import './globals.css'
import { Providers } from './providers'

const description = 'A portfolio website showcasing my work and skills.'
const siteUrl = 'https://genoyves.dev'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Geno Yves Cadiot',
  description,
  keywords: 'portfolio, web developer, software engineer, projects, skills',
  authors: [{ name: 'Geno Yves Cadiot', url: siteUrl }],
  creator: 'Geno Yves Cadiot',
  openGraph: {
    title: 'Geno Yves Cadiot',
    description,
    url: siteUrl,
    siteName: 'Geno Yves Cadiot',
    type: 'website',
    images: [{ url: '/og-image.png' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Geno Yves Cadiot',
    images: ['/og-image.png'],
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#000000',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}
