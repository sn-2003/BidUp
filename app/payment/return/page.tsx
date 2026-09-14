'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { CheckCircle2, AlertCircle, Loader2, ArrowRight } from 'lucide-react'

function PaymentReturnContent() {
  const searchParams = useSearchParams()
  const orderId = searchParams.get('order_id')

  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState<'PAID' | 'PENDING' | 'FAILED' | 'ERROR'>('PENDING')
  const [data, setData] = useState<{
    listingId?: string
    amount?: number
    listing?: { name?: string; domain?: string }
    error?: string
  }>({})

  async function checkStatus(simulate = false) {
    if (!orderId) {
      setStatus('ERROR')
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      const url = `/api/payments/verify?order_id=${encodeURIComponent(orderId)}${
        simulate ? '&simulate=true' : ''
      }`
      const res = await fetch(url)
      const json = await res.json()

      if (json.status === 'PAID') {
        setStatus('PAID')
        setData(json)
      } else if (json.status === 'FAILED') {
        setStatus('FAILED')
        setData(json)
      } else {
        setStatus('PENDING')
        setData(json)
      }
    } catch {
      setStatus('ERROR')
      setData({ error: 'Failed to verify payment status.' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    checkStatus()
  }, [orderId])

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

      <section className="detail-card" style={{ marginTop: 24 }}>
        {loading ? (
          <div style={{ padding: '30px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            <Loader2 className="animate-spin" size={32} color="var(--accent)" />
            <p className="detail-description">Verifying your payment with Cashfree...</p>
          </div>
        ) : status === 'PAID' ? (
          <div>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
              <CheckCircle2 size={48} color="#20b77d" />
            </div>
            <h1>Payment Confirmed!</h1>
            <p className="detail-handle">
              {data.listing?.name || 'Your business'} is now live on the board.
            </p>
            <p className="detail-description">
              Your bid of ₹{data.amount?.toLocaleString('en-IN') || '0'} has been registered. Your rank has been updated.
            </p>

            <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Link href="/" className="primary-action" style={{ padding: '10px 20px', textDecoration: 'none' }}>
                View on Rankings Board <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        ) : status === 'FAILED' ? (
          <div>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
              <AlertCircle size={48} color="#e53e3e" />
            </div>
            <h1>Payment Incomplete</h1>
            <p className="detail-description">
              The transaction could not be completed or was cancelled. Your account was not charged.
            </p>
            <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Link
                href={data.listingId ? `/listing/${data.listingId}` : '/'}
                className="primary-action"
                style={{ padding: '10px 20px', textDecoration: 'none' }}
              >
                Try Again <ArrowRight size={14} />
              </Link>
              <Link
                href="/"
                style={{
                  textAlign: 'center',
                  fontSize: 12,
                  color: 'var(--muted)',
                  textDecoration: 'none',
                  padding: '4px 0',
                }}
              >
                Return to Rankings
              </Link>
            </div>
          </div>
        ) : (
          <div>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
              <Loader2 className="animate-spin" size={48} color="var(--accent)" />
            </div>
            <h1>Awaiting Confirmation</h1>
            <p className="detail-description">
              We are waiting for Cashfree to finalize your payment webhook.
            </p>
            <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button onClick={() => checkStatus(false)} className="primary-action" style={{ padding: '8px 16px' }}>
                Refresh Status
              </button>
              {process.env.NODE_ENV !== 'production' && (
                <button
                  onClick={() => checkStatus(true)}
                  style={{
                    border: '1px dashed var(--line)',
                    borderRadius: 999,
                    background: 'transparent',
                    padding: '6px 12px',
                    fontSize: 10,
                    color: 'var(--muted)',
                    cursor: 'pointer',
                  }}
                >
                  Simulate Payment Success (Local Test Mode)
                </button>
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  )
}

export default function PaymentReturnPage() {
  return (
    <Suspense fallback={<div style={{ textAlign: 'center', padding: 50 }}>Loading...</div>}>
      <PaymentReturnContent />
    </Suspense>
  )
}

