import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import './globals.css'
import { VisitTracker } from '@/components/visit-tracker'

export const metadata: Metadata = {
  title: 'BidUp — Pay to Rank Directory for Modern Startups',
  description: 'Boost your startup visibility. Higher bids claim top positions on the live discoverability leaderboard.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://bidup.lol'),
  openGraph: {
    title: 'BidUp — Pay to Rank Directory',
    description: 'Boost your startup visibility. Higher bids claim top positions.',
    url: 'https://bidup.lol',
    siteName: 'BidUp',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'BidUp — Pay to Rank Directory',
    description: 'Boost your startup visibility. Higher bids claim top positions.',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#f5f3ec',
  userScalable: true,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <VisitTracker />
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
