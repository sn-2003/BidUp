import Link from 'next/link'
import Script from 'next/script'
import { notFound } from 'next/navigation'
import { ExternalLink } from 'lucide-react'
import { prisma } from '@/lib/server'
import { ListingOutbidForm } from '@/components/listing-outbid-form'

export const dynamic = 'force-dynamic'

export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  let listing = null
  try {
    listing = await prisma.listing.findFirst({
      where: {
        OR: [{ id }, { domain: id }],
        published: true,
      },
      include: {
        bids: {
          where: { paymentStatus: 'PAID' },
          orderBy: { amount: 'desc' },
          take: 5,
        },
      },
    })
  } catch (err) {
    console.error('[ListingPage] Database query error:', err)
  }

  if (!listing) {
    notFound()
  }

  return (
    <>
      <Script src="https://sdk.cashfree.com/js/v3/cashfree.js" strategy="afterInteractive" />
      <main className="reference-shell detail-page">
        <header className="reference-header">
          <Link href="/" className="brand">
            <span className="brand-bars">///</span>
            <span>Bid</span>
            <span>Up</span>
          </Link>
          <Link href="/" className="back-link">
            ← Back to rankings
          </Link>
        </header>

        <section className="detail-card">
          <p className="hero-kicker">Ranked business listing</p>
          <h1>{listing.name}</h1>
          <p className="detail-handle">
            <a
              href={`/r/${listing.id}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: 'var(--accent)',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              {listing.domain} <ExternalLink size={12} />
            </a>
          </p>
          <p className="detail-description">{listing.description}</p>

          <div className="detail-stats">
            <span>
              Current bid <b>{listing.isFree ? 'FREE (Curated)' : `₹${listing.highestBid.toLocaleString('en-IN')}`}</b>
            </span>
            <span>
              Clicks <b>{listing.clicks.toLocaleString('en-IN')}</b>
            </span>
          </div>

          <ListingOutbidForm listingId={listing.id} currentHighestBid={listing.highestBid} />

          {listing.bids && listing.bids.length > 0 && (
            <div style={{ marginTop: 24, textAlign: 'left' }}>
              <p
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: 'var(--muted)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  marginBottom: 8,
                }}
              >
                Recent Verified Bids
              </p>
              <div style={{ borderTop: '1px solid var(--line)' }}>
                {listing.bids.map((b: { id: string; amount: number; bidderEmail: string }) => (
                  <div
                    key={b.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '6px 0',
                      borderBottom: '1px solid #eee',
                      fontSize: 10,
                    }}
                  >
                    <span>{b.bidderEmail.replace(/(.{2})(.*)(?=@)/, '$1***')}</span>
                    <strong style={{ color: 'var(--accent)' }}>
                      ₹{b.amount.toLocaleString('en-IN')}
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="hero-helper" style={{ marginTop: 20 }}>
            Listings update automatically upon verified payment.
          </p>
        </section>

        <footer className="reference-footer" style={{ flexWrap: 'wrap', gap: '6px 12px' }}>
          <Link href="/">Rankings</Link>
          <span>·</span>
          <Link href="/terms">Terms</Link>
          <span>·</span>
          <Link href="/privacy">Privacy</Link>
          <span>·</span>
          <Link href="/refunds">Refunds</Link>
          <span>·</span>
          <Link href="/contact">Support</Link>
        </footer>
      </main>
    </>
  )
}
