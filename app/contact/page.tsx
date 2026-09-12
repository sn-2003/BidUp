import Link from 'next/link'
import type { Metadata } from 'next'
import { Mail, ShieldCheck, Clock } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Contact Us & Support — BidUp',
  description: 'Get help with your listing, bid transactions, or platform inquiries.',
}

export default function ContactPage() {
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
        <p className="hero-kicker">Help & Support</p>
        <h1 style={{ fontSize: 24, marginBottom: 16 }}>Contact Us</h1>

        <div style={{ color: '#4a5550', fontSize: 11, lineHeight: 1.6, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p>
            Have questions regarding your listing, payment status, or platform partnerships? We are here to assist you.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 12, marginTop: 6 }}>
            <div style={{ border: '1px solid var(--line)', borderRadius: 12, padding: 14, background: 'var(--paper)', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <Mail size={20} color="var(--accent)" style={{ marginTop: 2 }} />
              <div>
                <strong style={{ color: 'var(--ink)', fontSize: 12, display: 'block' }}>Email Support</strong>
                <span style={{ color: 'var(--muted)', fontSize: 10 }}>For billing, listing claims, and technical queries:</span>
                <p style={{ margin: '4px 0 0', fontWeight: 700, color: 'var(--accent)' }}>
                  support@bidup.lol
                </p>
              </div>
            </div>

            <div style={{ border: '1px solid var(--line)', borderRadius: 12, padding: 14, background: 'var(--paper)', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <Clock size={20} color="var(--accent)" style={{ marginTop: 2 }} />
              <div>
                <strong style={{ color: 'var(--ink)', fontSize: 12, display: 'block' }}>Response Time</strong>
                <span style={{ color: 'var(--muted)', fontSize: 10 }}>We typically review and respond to inquiries within 12–24 business hours.</span>
              </div>
            </div>

            <div style={{ border: '1px solid var(--line)', borderRadius: 12, padding: 14, background: 'var(--paper)', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <ShieldCheck size={20} color="var(--accent)" style={{ marginTop: 2 }} />
              <div>
                <strong style={{ color: 'var(--ink)', fontSize: 12, display: 'block' }}>Listing Ownership Verification</strong>
                <span style={{ color: 'var(--muted)', fontSize: 10 }}>
                  To edit or delete a listing, email us from an address matching your website domain or the email used during checkout.
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="reference-footer">
        <Link href="/">Home</Link>
        <span>·</span>
        <Link href="/terms">Terms</Link>
        <span>·</span>
        <Link href="/privacy">Privacy</Link>
        <span>·</span>
        <Link href="/refunds">Refunds</Link>
      </footer>
    </main>
  )
}

