'use client'

import { FormEvent, useState } from 'react'
import { ArrowRight, Mail, Loader2 } from 'lucide-react'

declare global {
  interface Window {
    Cashfree?: (config: { mode: 'sandbox' | 'production' }) => {
      checkout: (options: {
        paymentSessionId: string
        redirectTarget?: '_self' | '_blank' | '_top' | '_modal'
      }) => Promise<unknown>
    }
  }
}

export function ListingOutbidForm({
  listingId,
  currentHighestBid,
}: {
  listingId: string
  currentHighestBid: number
}) {
  const minBid = Math.max(99, currentHighestBid + 1)
  const [amount, setAmount] = useState(minBid)
  const [email, setEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [notice, setNotice] = useState('')

  async function handleOutbid(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!email.trim() || !email.includes('@')) {
      return setNotice('Please enter a valid email address.')
    }
    if (amount < minBid) {
      return setNotice(`Bid must be at least ₹${minBid.toLocaleString('en-IN')}.`)
    }

    setIsSubmitting(true)
    setNotice('Initiating payment checkout...')

    try {
      const res = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listingId,
          amount,
          bidderEmail: email.trim(),
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to initialize payment.')
      }

      if (data.isMockGateway) {
        window.location.href = `/payment/return?order_id=${data.orderId}`
        return
      }

      if (window.Cashfree && data.paymentSessionId) {
        const cashfree = window.Cashfree({
          mode: data.environment === 'production' ? 'production' : 'sandbox',
        })
        cashfree.checkout({
          paymentSessionId: data.paymentSessionId,
          redirectTarget: '_modal',
        })
        setNotice('Checkout opened. Complete payment to secure your new rank.')
      } else {
        window.location.href = `/payment/return?order_id=${data.orderId}`
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Payment error occurred.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className="detail-bid-form" onSubmit={handleOutbid} style={{ flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          name="amount"
          type="number"
          min={minBid}
          max={10000000}
          value={amount === 0 ? '' : amount}
          onChange={(e) => {
            const val = e.target.value
            if (val === '') {
              setAmount(0)
            } else {
              const num = parseInt(val, 10)
              if (!isNaN(num)) setAmount(Math.min(10_000_000, Math.max(0, num)))
            }
          }}
          onBlur={() => {
            if (amount < minBid) setAmount(minBid)
          }}
          aria-label="Bid amount"
          style={{ flex: 1 }}
          required
        />
        <button className="primary-action" type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <>
              Outbid for ₹{amount.toLocaleString('en-IN')} <ArrowRight size={14} />
            </>
          )}
        </button>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <label
          className="field"
          style={{ flex: 1, minHeight: 32, padding: '0 10px', fontSize: 11 }}
        >
          <Mail size={12} color="var(--muted)" />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your email (for checkout verification)"
            aria-label="Your email"
            required
            style={{ fontSize: 11 }}
          />
        </label>
      </div>

      {notice && (
        <p className="form-notice" style={{ margin: '4px 0 0', textAlign: 'center' }}>
          {notice}
        </p>
      )}
    </form>
  )
}

