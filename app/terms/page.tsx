import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Terms of Service — BidUp',
  description: 'Terms and conditions for listing and bidding on BidUp.',
}

export default function TermsPage() {
  return (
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

      <section className="detail-card" style={{ textAlign: 'left', marginTop: 24 }}>
        <p className="hero-kicker">Legal & Guidelines</p>
        <h1 style={{ fontSize: 24, marginBottom: 16 }}>Terms of Service</h1>

        <div style={{ color: '#4a5550', fontSize: 11, lineHeight: 1.6, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p>
            Welcome to <strong>BidUp</strong>. By accessing or using our marketplace (located at bidup.lol and associated domains), you agree to be bound by these Terms of Service.
          </p>

          <h3 style={{ fontSize: 13, color: 'var(--ink)', margin: '8px 0 2px' }}>1. Marketplace Mechanics</h3>
          <p>
            BidUp operates a pay-to-rank discovery directory for software products, websites, creators, and online businesses. Listings are ordered dynamically based on the highest active bid placed and verified via our payment gateway.
          </p>

          <h3 style={{ fontSize: 13, color: 'var(--ink)', margin: '8px 0 2px' }}>2. Bidding & Payments</h3>
          <p>
            The minimum starting bid is ₹99. Placing a bid constitutes a purchase of digital advertising placement on the platform. All payments are processed securely via third-party payment gateways (Cashfree Payments). You must provide accurate payment and contact details.
          </p>

          <h3 style={{ fontSize: 13, color: 'var(--ink)', margin: '8px 0 2px' }}>3. Prohibited Content</h3>
          <p>
            We strictly prohibit listings promoting illegal activities, malware, phishing, explicit adult material, deceptive schemes, hate speech, or intellectual property violations. We reserve the right to remove any listing that violates these terms without a refund.
          </p>

          <h3 style={{ fontSize: 13, color: 'var(--ink)', margin: '8px 0 2px' }}>4. Ranking & Outbidding</h3>
          <p>
            Position on the board is competitive. While your bid secures a top rank at the time of publication, subsequent higher bids from other businesses will supersede your position. Bids are considered fully consumed upon publishing.
          </p>

          <h3 style={{ fontSize: 13, color: 'var(--ink)', margin: '8px 0 2px' }}>5. Limitation of Liability</h3>
          <p>
            BidUp is provided on an &quot;as is&quot; basis without warranties of guaranteed traffic, conversion rates, or sales volume.
          </p>

          <p style={{ marginTop: 10, color: 'var(--muted)', fontSize: 10 }}>
            Last updated: September 2026. For inquiries, contact <Link href="/contact" style={{ color: 'var(--teal-dark)' }}>Support</Link>.
          </p>
        </div>
      </section>

      <footer className="reference-footer">
        <Link href="/">Home</Link>
        <span>·</span>
        <Link href="/privacy">Privacy Policy</Link>
        <span>·</span>
        <Link href="/refunds">Refund Policy</Link>
      </footer>
    </main>
  )
}

