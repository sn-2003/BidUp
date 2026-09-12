'use client'

import { FormEvent, useEffect, useState } from 'react'
import Link from 'next/link'
import Script from 'next/script'
import { ArrowRight, Globe2, Mail, Minus, Plus, RefreshCw, ExternalLink, Loader2, X, Image as ImageIcon } from 'lucide-react'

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

type Listing = {
  id: string
  websiteUrl: string
  domain: string
  name: string
  description: string
  logoUrl?: string | null
  highestBid: number
  clicks: number
  isFree?: boolean
  createdAt: string
}

const formatRupees = (value: number) => `₹${value.toLocaleString('en-IN')}`

function timeAgo(dateString: string) {
  try {
    const diff = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000)
    if (diff < 60) return 'just now'
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
    return `${Math.floor(diff / 86400)}d ago`
  } catch {
    return 'recently'
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return name.slice(0, 2).toUpperCase()
}

function ensureAbsoluteUrl(url: string) {
  const trimmed = (url || '').trim()
  if (!trimmed) return '#'
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

function trackClick(listingId: string) {
  try {
    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      navigator.sendBeacon(
        '/api/analytics/click',
        new Blob([JSON.stringify({ listingId })], { type: 'application/json' })
      )
    } else {
      fetch('/api/analytics/click', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listingId }),
        keepalive: true,
      }).catch(() => {})
    }
  } catch {
    // Ignore tracking errors
  }
}

function ListingLogo({
  logoUrl,
  domain,
  name,
  size = 22,
}: {
  logoUrl?: string | null
  domain: string
  name: string
  size?: number
}) {
  const [currentSrc, setCurrentSrc] = useState<string | null>(() => {
    if (logoUrl) return logoUrl
    if (domain) return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`
    return null
  })
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (logoUrl) {
      setCurrentSrc(logoUrl)
      setFailed(false)
    } else if (domain) {
      setCurrentSrc(`https://www.google.com/s2/favicons?domain=${domain}&sz=128`)
      setFailed(false)
    } else {
      setFailed(true)
    }
  }, [logoUrl, domain])

  if (failed || !currentSrc) {
    return <span style={{ fontSize: size * 0.45, fontWeight: 700 }}>{getInitials(name)}</span>
  }

  return (
    <img
      src={currentSrc}
      alt={name}
      style={{ width: size, height: size, borderRadius: 4, objectFit: 'contain' }}
      onError={() => {
        const googleFavicon = `https://www.google.com/s2/favicons?domain=${domain}&sz=128`
        if (currentSrc !== googleFavicon && domain) {
          setCurrentSrc(googleFavicon)
        } else {
          setFailed(true)
        }
      }}
    />
  )
}

function ListingCard({
  item,
  rank,
  onBidClick,
}: {
  item: Listing
  rank: number
  onBidClick: (item: Listing, amount: number) => void
}) {
  const isTop = rank <= 3
  const isFirst = rank === 1
  const bidAmount = Math.max(99, item.highestBid + 1)
  const destinationUrl = ensureAbsoluteUrl(item.websiteUrl)

  return (
    <a
      href={destinationUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`listing ${isTop ? 'top-rank' : ''}`}
      title={`Visit ${item.name} (${item.domain})`}
      onClick={() => {
        trackClick(item.id)
      }}
    >
      <div className={`rank-badge ${isFirst ? 'badge-first' : ''}`}>#{rank}</div>
      <div className="listing-mark">
        <ListingLogo logoUrl={item.logoUrl} domain={item.domain} name={item.name} size={22} />
      </div>
      <div className="listing-body">
        <div className="listing-top">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <h2>{item.name}</h2>
            <ExternalLink size={11} style={{ color: 'var(--muted)', opacity: 0.6 }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {item.isFree ? (
              <span className="badge-free">FREE</span>
            ) : (
              <strong>{formatRupees(item.highestBid)}</strong>
            )}
            <button
              type="button"
              className="card-bid-btn"
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                onBidClick(item, bidAmount)
              }}
              title={`Bid ${formatRupees(bidAmount)} to outbid ${item.name}`}
            >
              Bid {formatRupees(bidAmount)}
            </button>
          </div>
        </div>
        <p className="listing-description">{item.description}</p>
        <p className="listing-meta">
          {item.domain} · {timeAgo(item.createdAt)} · {item.clicks} clicks
        </p>
      </div>
    </a>
  )
}

export default function Page() {
  const [listings, setListings] = useState<Listing[]>([])
  const [loading, setLoading] = useState(true)
  const [bid, setBid] = useState(99)
  const [url, setUrl] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [email, setEmail] = useState('')
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [isFetchingMetadata, setIsFetchingMetadata] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showForm, setShowForm] = useState(false)

  function handleCardBidClick(item: Listing, targetBid: number) {
    setBid(targetBid)
    setShowForm(true)
    setNotice(`Targeting ${formatRupees(targetBid)} to beat "${item.name}". Enter your startup details below to claim this spot.`)
    window.scrollTo({ top: 120, behavior: 'smooth' })
  }

  async function loadListings() {
    try {
      setLoading(true)
      const res = await fetch('/api/listings')
      if (!res.ok) throw new Error('Failed to load listings')
      const data = await res.json()
      if (Array.isArray(data.listings)) {
        setListings(data.listings)
        const highestBidOnPlatform = data.listings.reduce(
          (max: number, item: Listing) => Math.max(max, item.highestBid || 0),
          0
        )
        setBid(highestBidOnPlatform > 0 ? highestBidOnPlatform + 1 : 99)
      }
    } catch {
      setNotice('Could not load current rankings. Please refresh.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadListings()
  }, [])

  useEffect(() => {
    const value = url.trim()
    if (value.length < 4 || value.startsWith('@')) return

    const timer = window.setTimeout(async () => {
      setIsFetchingMetadata(true)
      try {
        const response = await fetch('/api/metadata', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: value }),
        })
        if (!response.ok) return
        const metadata = await response.json()
        setName(metadata.title || '')
        setDescription(metadata.description || '')
        setLogoUrl(metadata.logoUrl || null)
        setNotice('Website metadata preview fetched.')
      } catch {
        setNotice('Could not fetch metadata automatically. You can enter details manually.')
      } finally {
        setIsFetchingMetadata(false)
      }
    }, 600)

    return () => window.clearTimeout(timer)
  }, [url])

  async function submitBid(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!url.trim() || !name.trim()) {
      return setNotice('Please enter your website URL and product name.')
    }
    if (!email.trim() || !email.includes('@')) {
      return setNotice('Please enter a valid email for payment receipt and bid verification.')
    }
    if (bid < 99) {
      return setNotice('The minimum starting bid is ₹99.')
    }

    let cleanUrl = url.trim()
    if (cleanUrl && !/^https?:\/\//i.test(cleanUrl)) {
      cleanUrl = `https://${cleanUrl}`
    }

    setIsSubmitting(true)
    setNotice('Creating your order...')

    try {
      const res = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: cleanUrl,
          name: name.trim(),
          description: description.trim(),
          logoUrl,
          amount: bid,
          bidderEmail: email.trim(),
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to start payment.')
      }

      if (data.isMockGateway) {
        setNotice('Test order initialized! Redirecting to confirmation...')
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
        setNotice('Checkout modal opened. Complete payment to publish your listing.')
      } else {
        window.location.href = `/payment/return?order_id=${data.orderId}`
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to complete checkout.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const highestPlatformBid = listings.reduce((max, l) => Math.max(max, l.highestBid || 0), 0)
  const minBidToTakeFirst = highestPlatformBid > 0 ? highestPlatformBid + 1 : 99
  const predictedRank = listings.filter((item) => (item.highestBid || 0) >= bid).length + 1
  const takesFirstPlace = predictedRank === 1

  return (
    <>
      <Script src="https://sdk.cashfree.com/js/v3/cashfree.js" strategy="lazyOnload" />
      <main className="reference-shell">
        <header className="reference-header">
          <Link href="/" className="brand">
            <span className="brand-bars">///</span>
            <span>Bid</span>
            <span>Up</span>
          </Link>
          <div className="live-pill">
            <span className="live-dot" /> <b>Live rankings</b> · {listings.length} listings ·{' '}
            <Link href="/analytics">see analytics →</Link>
          </div>
        </header>

        <section className="auction-hero">
          <p className="hero-kicker">Boost your visibility</p>
          <h1>
            <span>Bid to rank #{predictedRank} Spot</span>
            <div className="hero-stepper-row">
              <button
                type="button"
                className="stepper"
                onClick={() => setBid(Math.max(99, bid - 1))}
                aria-label="Decrease bid"
              >
                <Minus size={14} />
              </button>
              <div className="hero-bid-input-wrap">
                <span className="hero-currency-symbol">₹</span>
                <input
                  type="number"
                  min="99"
                  value={bid === 0 ? '' : bid}
                  onChange={(e) => {
                    const val = e.target.value
                    if (val === '') {
                      setBid(0)
                    } else {
                      const num = parseInt(val, 10)
                      if (!isNaN(num)) setBid(Math.max(0, num))
                    }
                  }}
                  onBlur={() => {
                    if (bid < 99) setBid(99)
                  }}
                  style={{ width: `${Math.max(2.4, String(bid || 99).length * 1.05)}ch` }}
                  className="hero-bid-input"
                  aria-label="Custom bid amount"
                />
              </div>
              <button
                type="button"
                className="stepper"
                onClick={() => setBid(bid + 1)}
                aria-label="Increase bid"
              >
                <Plus size={14} />
              </button>
            </div>
          </h1>
          <p className="hero-note">
            Minimum ₹99. Higher bids = top positions.{' '}
            <b>
              {takesFirstPlace
                ? `${formatRupees(bid)} takes the #1 Spot!`
                : `${formatRupees(minBidToTakeFirst)} needed to take #1 Spot.`}
            </b>
          </p>

          {!showForm ? (
            <div className="hero-cta-row">
              <button
                type="button"
                className="cta-open-button"
                onClick={() => setShowForm(true)}
              >
                Claim #{predictedRank} Spot for {formatRupees(bid)} <ArrowRight size={14} />
              </button>
            </div>
          ) : (
            <div className="expandable-form-card">
              <div className="form-card-header">
                <h3>Submit Listing · {formatRupees(bid)}</h3>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  aria-label="Close form"
                >
                  <X size={16} />
                </button>
              </div>

              <form className="listing-form" onSubmit={submitBid}>
                <div className="url-row">
                  <label className="field url-field">
                    <Globe2 size={14} />
                    <input
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder="Website (e.g. https://yourstartup.com)"
                      aria-label="Website"
                      autoFocus
                      required
                    />
                    <span className="metadata-status">
                      {isFetchingMetadata ? 'Fetching…' : logoUrl ? 'Preview' : ''}
                    </span>
                  </label>
                  <button className="primary-action" type="submit" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 size={14} className="animate-spin" /> Processing…
                      </>
                    ) : (
                      <>
                        BidUp {formatRupees(bid)} <ArrowRight size={14} />
                      </>
                    )}
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
                  <label className="field" style={{ margin: 0 }}>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Product or startup name"
                      aria-label="Product name"
                      required
                    />
                  </label>
                  <label className="field" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ color: 'var(--accent)', fontWeight: 700, fontSize: 13 }}>₹</span>
                    <input
                      type="number"
                      min="99"
                      value={bid === 0 ? '' : bid}
                      onChange={(e) => {
                        const val = e.target.value
                        if (val === '') {
                          setBid(0)
                        } else {
                          const num = parseInt(val, 10)
                          if (!isNaN(num)) setBid(Math.max(0, num))
                        }
                      }}
                      onBlur={() => {
                        if (bid < 99) setBid(99)
                      }}
                      placeholder="Custom bid (min ₹99)"
                      aria-label="Custom bid amount"
                      required
                      style={{ fontWeight: 700, color: 'var(--accent)', width: '100%' }}
                    />
                  </label>
                </div>

                <label className="field">
                  <Mail size={14} color="var(--muted)" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Your email (for payment receipt & claiming)"
                    aria-label="Your email"
                    required
                  />
                </label>

                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 8,
                      border: '1px solid var(--line)',
                      background: '#faf8f5',
                      display: 'grid',
                      placeItems: 'center',
                      overflow: 'hidden',
                      flexShrink: 0,
                    }}
                    title="Logo preview"
                  >
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt="Logo preview"
                        style={{ width: 26, height: 26, objectFit: 'contain', borderRadius: 4 }}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none'
                        }}
                      />
                    ) : (
                      <ImageIcon size={16} style={{ color: 'var(--muted)', opacity: 0.5 }} />
                    )}
                  </div>
                  <label className="field" style={{ margin: 0, flex: 1 }}>
                    <input
                      value={logoUrl || ''}
                      onChange={(e) => setLogoUrl(e.target.value.trim() || null)}
                      placeholder="Logo URL (auto-fetched or paste custom image URL)"
                      aria-label="Logo URL"
                    />
                  </label>
                </div>

                <label className="field description-field">
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Short description of what your business does"
                    aria-label="Description"
                  />
                </label>
              </form>

              <p className="hero-helper" style={{ margin: '8px 0 4px', fontSize: 10.5 }}>
                Already on the list? Enter your same URL to outbid and boost your rank.
              </p>

              {notice && (
                <p className="form-notice" role="status">
                  {notice}
                </p>
              )}
            </div>
          )}

          <div className="refresh-row">
            <span>Live from database</span>
            <button type="button" onClick={() => loadListings()} disabled={loading}>
              <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>
        </section>

        <section className="rankings-panel">
          {loading && listings.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--muted)' }}>
              <Loader2 size={20} className="animate-spin" style={{ margin: '0 auto 8px' }} />
              Loading live rankings...
            </div>
          ) : listings.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--muted)' }}>
              No listings published yet. Be the very first to claim #1!
            </div>
          ) : (
            listings.map((item, index) => (
              <ListingCard
                key={item.id}
                item={item}
                rank={index + 1}
                onBidClick={handleCardBidClick}
              />
            ))
          )}

          <div className="panel-footer">
            <button
              type="button"
              className="panel-footer-cta"
              onClick={() => {
                setBid(99)
                setShowForm(true)
                setNotice('Starting your bid at ₹99. Enter your startup details below.')
                window.scrollTo({ top: 120, behavior: 'smooth' })
              }}
            >
              Claim a spot on the leaderboard · From ₹99 <ArrowRight size={12} />
            </button>
          </div>
        </section>

        <footer className="reference-footer" style={{ flexWrap: 'wrap', gap: '6px 12px' }}>
          <Link href="/analytics">Analytics</Link>
          <span>·</span>
          <Link href="/terms">Terms</Link>
          <span>·</span>
          <Link href="/privacy">Privacy</Link>
          <span>·</span>
          <Link href="/refunds">Refunds</Link>
          <span>·</span>
          <Link href="/contact">Support</Link>
          <span>·</span>
          <Link href="/admin">Admin</Link>
        </footer>
      </main>
    </>
  )
}
