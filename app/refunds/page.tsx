import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Refund & Cancellation Policy — BidUp',
  description: 'Refund, cancellation, and dispute policy for bids placed on BidUp.',
}

export default function RefundsPage() {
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
        <p className="hero-kicker">Transparent Billing</p>
        <h1 style={{ fontSize: 24, marginBottom: 16 }}>Refund & Cancellation Policy</h1>

        <div style={{ color: '#4a5550', fontSize: 11, lineHeight: 1.6, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p>
            At <strong>BidUp</strong>, transparency is paramount. Please review our refund policy before completing your bid payment.
          </p>

          <h3 style={{ fontSize: 13, color: 'var(--ink)', margin: '8px 0 2px' }}>1. Nature of the Service</h3>
          <p>
            Bids placed on BidUp are fees for real-time digital advertising and directory placement. When your payment is confirmed by our payment gateway, your listing is published immediately to the rankings board. Because digital placement is rendered instantaneously, <strong>completed bids are generally non-refundable</strong>.
          </p>

          <h3 style={{ fontSize: 13, color: 'var(--ink)', margin: '8px 0 2px' }}>2. Outbidding and Position Changes</h3>
          <p>
            BidUp is a dynamic pay-to-rank platform. When another user places a higher bid and claims a superior rank, your listing moves down the rank list accordingly. Such position changes are an inherent design of the platform and do not qualify for a refund.
          </p>

          <h3 style={{ fontSize: 13, color: 'var(--ink)', margin: '8px 0 2px' }}>3. Double Charges & Technical Glitches</h3>
          <p>
            If your payment method was charged multiple times due to a gateway timeout or network error, or if your bid was charged but your listing failed to activate due to a technical defect on our end, we will gladly issue a <strong>full refund</strong> within 5–7 business days to your original payment method.
          </p>

          <h3 style={{ fontSize: 13, color: 'var(--ink)', margin: '8px 0 2px' }}>4. Requesting Assistance</h3>
          <p>
            For any billing inquiries, dispute resolution, or duplicate transaction issues, please email our support team at <strong>nikhil24112003@gmail.com</strong> with your Order ID and transaction timestamp.
          </p>
        </div>
      </section>

      <footer className="reference-footer">
        <Link href="/">Home</Link>
        <span>·</span>
        <Link href="/terms">Terms of Service</Link>
        <span>·</span>
        <Link href="/privacy">Privacy Policy</Link>
        <span>·</span>
        <Link href="/contact">Contact Support</Link>
      </footer>
    </main>
  )
}

