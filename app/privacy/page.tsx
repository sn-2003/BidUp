import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Privacy Policy — BidUp',
  description: 'How BidUp collects, uses, and protects your information.',
}

export default function PrivacyPage() {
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
        <p className="hero-kicker">Data Protection</p>
        <h1 style={{ fontSize: 24, marginBottom: 16 }}>Privacy Policy</h1>

        <div style={{ color: '#4a5550', fontSize: 11, lineHeight: 1.6, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p>
            Your privacy is essential to us. This Privacy Policy explains how <strong>BidUp</strong> collects, uses, and safeguards personal information when you use our service.
          </p>

          <h3 style={{ fontSize: 13, color: 'var(--ink)', margin: '8px 0 2px' }}>1. Information We Collect</h3>
          <p>
            • <strong>Listing Information:</strong> Website URL, business name, description, and preview logos submitted by you or extracted from public metadata.<br />
            • <strong>Account & Contact Data:</strong> Email address provided during bidding for receipts, order verification, and ownership management.<br />
            • <strong>Usage Data:</strong> Anonymized site visit timestamps and outbound click interactions to power our transparent public pulse analytics.
          </p>

          <h3 style={{ fontSize: 13, color: 'var(--ink)', margin: '8px 0 2px' }}>2. Payment Processing</h3>
          <p>
            We do not store your credit card numbers, UPI PINs, or sensitive banking credentials on our servers. All financial transactions are handled directly by PCI-DSS certified payment aggregators (Cashfree Payments).
          </p>

          <h3 style={{ fontSize: 13, color: 'var(--ink)', margin: '8px 0 2px' }}>3. How We Use Your Data</h3>
          <p>
            We use your data solely to publish and rank your listing, send transaction receipts, track marketplace analytics, and prevent fraud or spam. We never sell your personal data to third parties.
          </p>

          <h3 style={{ fontSize: 13, color: 'var(--ink)', margin: '8px 0 2px' }}>4. Data Retention & Removal</h3>
          <p>
            You can request updates or deletion of your listing details at any time by contacting our support team with proof of domain ownership.
          </p>

          <p style={{ marginTop: 10, color: 'var(--muted)', fontSize: 10 }}>
            Questions? Contact <Link href="/contact" style={{ color: 'var(--teal-dark)' }}>support</Link>.
          </p>
        </div>
      </section>

      <footer className="reference-footer">
        <Link href="/">Home</Link>
        <span>·</span>
        <Link href="/terms">Terms of Service</Link>
        <span>·</span>
        <Link href="/refunds">Refund Policy</Link>
      </footer>
    </main>
  )
}

