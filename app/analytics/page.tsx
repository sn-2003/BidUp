import Link from 'next/link'
import { BarChart3, ChevronDown } from 'lucide-react'
import { prisma } from '@/lib/server'

export const dynamic = 'force-dynamic'

function timeAgo(date: Date) {
  const diff = Math.floor((Date.now() - date.getTime()) / 1000)
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  const days = Math.floor(diff / 86400)
  return `${days} ${days === 1 ? 'day' : 'days'} ago`
}

export default async function AnalyticsPage() {
  let listingsCount = 0
  let totalClicks = 0
  let totalVisitors = 0
  let mostClicked: Array<{ id: string; name: string; domain: string; clicks: number }> = []
  let recentBids: Array<{ id: string; createdAt: Date; listing?: { id: string; name: string } | null }> = []

  try {
    const [listingsRes, clicksRes, visitorsRes, clickedListings, recentPaidBids] =
      await Promise.all([
        prisma.listing.count({ where: { published: true } }),
        prisma.listing.aggregate({
          where: { published: true },
          _sum: { clicks: true },
        }),
        prisma.siteVisit.count(),
        prisma.listing.findMany({
          where: { published: true },
          orderBy: { clicks: 'desc' },
          take: 10,
          select: {
            id: true,
            name: true,
            domain: true,
            clicks: true,
          },
        }),
        prisma.bid.findMany({
          where: { paymentStatus: 'PAID' },
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: {
            id: true,
            createdAt: true,
            listing: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        }),
      ])

    listingsCount = listingsRes
    totalClicks = clicksRes._sum.clicks || 0
    totalVisitors = visitorsRes
    mostClicked = clickedListings
    recentBids = recentPaidBids
  } catch (err) {
    console.error('[Analytics] Error loading aggregate metrics:', err)
  }

  const statItems = [
    ['Published Listings', listingsCount.toString()],
    ['Outbound Clicks', totalClicks.toLocaleString('en-IN')],
    ['Site Visits', totalVisitors.toLocaleString('en-IN')],
  ]

  return (
    <main className="site-shell analytics-page">
      <header className="topbar">
        <Link className="back-link" href="/">
          ← Back to listings
        </Link>
        <Link href="/" className="brand">
          <span className="brand-bars">///</span>
          <span>Bid</span>
          <span>Up</span>
        </Link>
        <span className="topbar-spacer" />
      </header>

      <section className="analytics-panel analytics-page-panel">
        <div className="analytics-header">
          <div>
            <p className="eyebrow">
              <BarChart3 size={12} /> Marketplace pulse
            </p>
            <h1>Analytics</h1>
            <p className="analytics-copy">
              Live marketplace traffic, visitor impressions, and verified outbound clicks registered on BidUp.
            </p>
          </div>
          <button className="period-button" type="button">
            All Time Live Data <ChevronDown size={12} />
          </button>
        </div>

        <div className="stat-grid" style={{ gridTemplateColumns: `repeat(${statItems.length}, 1fr)` }}>
          {statItems.map(([label, value]) => (
            <div className="stat" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>

        <div className="analytics-card">
          <div className="card-title">
            Most clicked listings <span>outbound clicks</span>
          </div>
          {mostClicked.length === 0 ? (
            <p style={{ color: 'var(--muted)', fontSize: 10, margin: '10px 0' }}>
              No listings with recorded clicks yet.
            </p>
          ) : (
            mostClicked.map((item, i) => (
              <div className="rank-row" key={item.id}>
                <span>
                  <b>#{i + 1}</b>{' '}
                  <span style={{ color: 'inherit' }}>
                    {item.name}
                  </span>
                </span>
                <span>
                  {item.clicks.toLocaleString('en-IN')} clicks
                </span>
              </div>
            ))
          )}
        </div>

        <div className="analytics-card recent">
          <div className="card-title">
            Recent activity <span>verified bids</span>
          </div>
          {recentBids.length === 0 ? (
            <p style={{ color: 'var(--muted)', fontSize: 10, margin: '10px 0' }}>
              No bid activity recorded yet.
            </p>
          ) : (
            recentBids.map((b) => (
              <div className="rank-row" key={b.id}>
                <span>
                  {b.listing ? (
                    <span style={{ color: 'inherit' }}>
                      {b.listing.name}
                    </span>
                  ) : (
                    'Verified Listing'
                  )}
                </span>
                <span style={{ color: 'var(--muted)' }}>
                  Verified bid · {timeAgo(b.createdAt)}
                </span>
              </div>
            ))
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginTop: 16 }}>
          <Link className="analytics-footer back-footer" href="/">
            ← Back to the board
          </Link>
          <div style={{ display: 'flex', gap: 8, fontSize: 10, color: 'var(--muted)' }}>
            <Link href="/terms" style={{ color: 'inherit' }}>Terms</Link>
            <span>·</span>
            <Link href="/privacy" style={{ color: 'inherit' }}>Privacy</Link>
            <span>·</span>
            <Link href="/refunds" style={{ color: 'inherit' }}>Refunds</Link>
            <span>·</span>
            <Link href="/contact" style={{ color: 'inherit' }}>Support</Link>
          </div>
        </div>
      </section>
    </main>
  )
}
