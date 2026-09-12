'use client'

import { FormEvent, useEffect, useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ShieldCheck,
  LogOut,
  PlusCircle,
  ExternalLink,
  Trash2,
  Eye,
  EyeOff,
  RefreshCw,
  Search,
  Globe,
  DollarSign,
  MousePointerClick,
  Layers,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Tag,
  ArrowUpRight,
  TrendingUp,
  Clock,
  Copy,
  Check,
} from 'lucide-react'

type AdminListing = {
  id: string
  websiteUrl: string
  domain: string
  name: string
  description: string
  logoUrl: string | null
  highestBid: number
  clicks: number
  published: boolean
  isFree: boolean
  createdAt: string
  _count?: {
    bids: number
    clickEvents: number
  }
}

type AdminBid = {
  id: string
  listingId: string
  bidderEmail: string
  amount: number
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED'
  cashfreeOrderId: string | null
  createdAt: string
  listing: {
    id: string
    name: string
    domain: string
    highestBid: number
    logoUrl?: string | null
  }
}

const formatRupees = (val: number) => `₹${val.toLocaleString('en-IN')}`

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

function formatDateTime(dateString: string) {
  try {
    const d = new Date(dateString)
    return d.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
  } catch {
    return dateString
  }
}

function AdminListingLogo({
  logoUrl,
  domain,
  name,
}: {
  logoUrl?: string | null
  domain: string
  name: string
}) {
  const [src, setSrc] = useState(
    logoUrl || (domain ? `https://www.google.com/s2/favicons?domain=${domain}&sz=64` : null)
  )
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setSrc(logoUrl || (domain ? `https://www.google.com/s2/favicons?domain=${domain}&sz=64` : null))
    setFailed(false)
  }, [logoUrl, domain])

  if (failed || !src) {
    return <>{name.slice(0, 2).toUpperCase()}</>
  }

  return (
    <img
      src={src}
      alt={name}
      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
      onError={() => {
        const fallback = `https://www.google.com/s2/favicons?domain=${domain}&sz=64`
        if (src !== fallback && domain) {
          setSrc(fallback)
        } else {
          setFailed(true)
        }
      }}
    />
  )
}

export default function AdminDashboardPage() {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<'listings' | 'bids'>('listings')
  const [checkingAuth, setCheckingAuth] = useState(true)

  // Data states
  const [listings, setListings] = useState<AdminListing[]>([])
  const [bids, setBids] = useState<AdminBid[]>([])
  const [loadingListings, setLoadingListings] = useState(false)
  const [loadingBids, setLoadingBids] = useState(false)

  // Filter
  const [searchQuery, setSearchQuery] = useState('')
  const [bidStatusFilter, setBidStatusFilter] = useState<'ALL' | 'PAID' | 'PENDING' | 'REFUNDED_FAILED'>('PAID')
  const [bidSearchQuery, setBidSearchQuery] = useState('')
  const [copiedText, setCopiedText] = useState<string | null>(null)

  function copyToClipboard(text: string) {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text)
      setCopiedText(text)
      setTimeout(() => setCopiedText(null), 2000)
    }
  }

  // Form states for adding a startup
  const [newUrl, setNewUrl] = useState('')
  const [newName, setNewName] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [newLogo, setNewLogo] = useState('')
  const [newIsFree, setNewIsFree] = useState(true)
  const [newBidAmount, setNewBidAmount] = useState(99)
  const [newBidderEmail, setNewBidderEmail] = useState('')
  const [fetchingMeta, setFetchingMeta] = useState(false)
  const [submittingListing, setSubmittingListing] = useState(false)
  const [formFeedback, setFormFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  // Check authentication
  useEffect(() => {
    fetch('/api/admin/auth')
      .then((res) => res.json())
      .then((data) => {
        if (!data.authenticated) {
          router.replace('/admin/login')
        } else {
          setCheckingAuth(false)
          loadListings()
          loadBids()
        }
      })
      .catch(() => router.replace('/admin/login'))
  }, [router])

  async function handleLogout() {
    try {
      await fetch('/api/admin/auth', { method: 'DELETE' })
      router.replace('/admin/login')
    } catch {
      router.replace('/admin/login')
    }
  }

  async function loadListings() {
    setLoadingListings(true)
    try {
      const res = await fetch('/api/admin/listings')
      const data = await res.json()
      if (res.ok) {
        setListings(data.listings || [])
      }
    } catch (err) {
      console.error('Failed to load admin listings', err)
    } finally {
      setLoadingListings(false)
    }
  }

  async function loadBids() {
    setLoadingBids(true)
    try {
      const res = await fetch('/api/admin/bids')
      const data = await res.json()
      if (res.ok) {
        setBids(data.bids || [])
      }
    } catch (err) {
      console.error('Failed to load admin bids', err)
    } finally {
      setLoadingBids(false)
    }
  }

  // Metadata auto-fetch
  async function handleFetchMetadata() {
    if (!newUrl || !newUrl.includes('.')) return
    setFetchingMeta(true)
    try {
      const res = await fetch('/api/metadata', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: newUrl }),
      })
      const data = await res.json()
      if (res.ok && data) {
        if (data.title) setNewName(data.title)
        if (data.description) setNewDesc(data.description)
        if (data.logoUrl) setNewLogo(data.logoUrl)
        if (data.url) setNewUrl(data.url)
      }
    } catch (err) {
      console.error('Error fetching metadata', err)
    } finally {
      setFetchingMeta(false)
    }
  }

  // Direct add startup
  async function handleAddListing(e: FormEvent) {
    e.preventDefault()
    setFormFeedback(null)
    setSubmittingListing(true)

    try {
      const res = await fetch('/api/admin/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: newUrl,
          name: newName,
          description: newDesc,
          logoUrl: newLogo || null,
          isFree: newIsFree,
          bidAmount: newIsFree ? 0 : Number(newBidAmount || 0),
          bidderEmail: newIsFree ? '' : newBidderEmail.trim(),
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to list startup')
      }

      setFormFeedback({
        type: 'success',
        message: `Successfully listed "${newName || newUrl}" as a ${newIsFree ? 'FREE curated startup' : `sponsored startup with ₹${newBidAmount} bid`}!`,
      })

      // Reset form
      setNewUrl('')
      setNewName('')
      setNewDesc('')
      setNewLogo('')
      setNewIsFree(true)
      setNewBidAmount(99)
      setNewBidderEmail('')

      // Refresh listings & bids
      loadListings()
      loadBids()
    } catch (err: any) {
      setFormFeedback({
        type: 'error',
        message: err.message || 'Error listing startup',
      })
    } finally {
      setSubmittingListing(false)
    }
  }

  // Edit offline bid for existing listing
  async function handleEditBid(item: AdminListing) {
    const input = window.prompt(
      `Enter offline bid amount in ₹ for "${item.name}" (enter 0 to mark as FREE):`,
      item.isFree ? '99' : String(item.highestBid)
    )
    if (input === null) return
    const amount = parseInt(input.trim(), 10)
    if (isNaN(amount) || amount < 0) {
      alert('Please enter a valid non-negative number.')
      return
    }

    try {
      const res = await fetch('/api/admin/listings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: item.id,
          highestBid: amount,
          isFree: amount === 0,
        }),
      })
      if (res.ok) {
        loadListings()
        loadBids()
      } else {
        alert('Failed to update bid amount.')
      }
    } catch {
      alert('Failed to update bid amount.')
    }
  }

  // Toggle publish state
  async function togglePublish(listing: AdminListing) {
    try {
      const res = await fetch('/api/admin/listings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: listing.id, published: !listing.published }),
      })
      if (res.ok) {
        setListings((prev) =>
          prev.map((item) => (item.id === listing.id ? { ...item, published: !listing.published } : item))
        )
      }
    } catch (err) {
      alert('Failed to update listing status')
    }
  }

  // Toggle Free status
  async function toggleFree(listing: AdminListing) {
    try {
      const res = await fetch('/api/admin/listings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: listing.id, isFree: !listing.isFree }),
      })
      if (res.ok) {
        setListings((prev) =>
          prev.map((item) => (item.id === listing.id ? { ...item, isFree: !listing.isFree } : item))
        )
      }
    } catch (err) {
      alert('Failed to toggle Free status')
    }
  }

  // Delete listing
  async function deleteListing(id: string, name: string) {
    if (!window.confirm(`Are you sure you want to permanently delete "${name}" and all its bids?`)) {
      return
    }

    try {
      const res = await fetch(`/api/admin/listings?id=${id}`, { method: 'DELETE' })
      if (res.ok) {
        setListings((prev) => prev.filter((item) => item.id !== id))
      } else {
        alert('Failed to delete listing')
      }
    } catch {
      alert('Failed to delete listing')
    }
  }

  // Update Bid Status
  async function updateBidStatus(bidId: string, paymentStatus: 'PAID' | 'PENDING' | 'REFUNDED' | 'FAILED') {
    try {
      const res = await fetch('/api/admin/bids', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: bidId, paymentStatus }),
      })
      if (res.ok) {
        setBids((prev) =>
          prev.map((b) => (b.id === bidId ? { ...b, paymentStatus } : b))
        )
        loadListings() // Reload listings as highestBid might change
      }
    } catch {
      alert('Failed to update bid status')
    }
  }

  // Computed metrics
  const totalClicks = useMemo(() => listings.reduce((acc, curr) => acc + (curr.clicks || 0), 0), [listings])
  const freeListingsCount = useMemo(() => listings.filter((l) => l.isFree).length, [listings])

  // Bid & Revenue metrics
  const paidBids = useMemo(() => bids.filter((b) => b.paymentStatus === 'PAID'), [bids])
  const pendingBids = useMemo(() => bids.filter((b) => b.paymentStatus === 'PENDING'), [bids])
  const refundedOrFailedBids = useMemo(
    () => bids.filter((b) => b.paymentStatus === 'REFUNDED' || b.paymentStatus === 'FAILED'),
    [bids]
  )

  const paidRevenue = useMemo(
    () => paidBids.reduce((acc, curr) => acc + curr.amount, 0),
    [paidBids]
  )

  const avgPaidBid = useMemo(
    () => (paidBids.length > 0 ? Math.round(paidRevenue / paidBids.length) : 0),
    [paidBids, paidRevenue]
  )

  const maxPaidBid = useMemo(
    () => (paidBids.length > 0 ? Math.max(...paidBids.map((b) => b.amount)) : 0),
    [paidBids]
  )

  const pendingRevenue = useMemo(
    () => pendingBids.reduce((acc, curr) => acc + curr.amount, 0),
    [pendingBids]
  )

  const filteredListings = useMemo(() => {
    if (!searchQuery) return listings
    const q = searchQuery.toLowerCase().trim()
    return listings.filter(
      (l) => l.name.toLowerCase().includes(q) || l.domain.toLowerCase().includes(q) || l.websiteUrl.toLowerCase().includes(q)
    )
  }, [listings, searchQuery])

  const filteredBids = useMemo(() => {
    let list = bids

    if (bidStatusFilter === 'PAID') {
      list = list.filter((b) => b.paymentStatus === 'PAID')
    } else if (bidStatusFilter === 'PENDING') {
      list = list.filter((b) => b.paymentStatus === 'PENDING')
    } else if (bidStatusFilter === 'REFUNDED_FAILED') {
      list = list.filter((b) => b.paymentStatus === 'REFUNDED' || b.paymentStatus === 'FAILED')
    }

    if (!bidSearchQuery) return list

    const q = bidSearchQuery.toLowerCase().trim()
    return list.filter((b) => {
      const startupName = b.listing?.name?.toLowerCase() || ''
      const startupDomain = b.listing?.domain?.toLowerCase() || ''
      const email = b.bidderEmail?.toLowerCase() || ''
      const orderId = b.cashfreeOrderId?.toLowerCase() || ''
      const amountStr = String(b.amount)
      return (
        startupName.includes(q) ||
        startupDomain.includes(q) ||
        email.includes(q) ||
        orderId.includes(q) ||
        amountStr.includes(q)
      )
    })
  }, [bids, bidStatusFilter, bidSearchQuery])

  if (checkingAuth) {
    return (
      <main className="admin-shell" style={{ minHeight: '80vh', display: 'grid', placeItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--muted)' }}>
          <Loader2 size={20} className="animate-spin" />
          <span>Validating operator access...</span>
        </div>
      </main>
    )
  }

  return (
    <main className="admin-shell">
      {/* Admin Header */}
      <header className="admin-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Link href="/" className="brand">
            <span className="brand-bars">///</span>
            <span>Bid</span>
            <span>Up</span>
          </Link>
          <div className="admin-pill admin-pill-accent">
            <ShieldCheck size={13} />
            <span>Operator Mode</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Link href="/" className="admin-action-btn" target="_blank" rel="noopener noreferrer">
            <Globe size={13} />
            <span>View Live Site</span>
            <ExternalLink size={11} style={{ opacity: 0.6 }} />
          </Link>
          <button type="button" onClick={handleLogout} className="admin-action-btn danger">
            <LogOut size={13} />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Metrics Grid */}
      <section className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Layers size={13} />
            <span>Total Listings</span>
          </div>
          <div className="admin-stat-val">{listings.length}</div>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={13} style={{ color: '#16a34a' }} />
            <span>Free Curated</span>
          </div>
          <div className="admin-stat-val" style={{ color: '#1b5917' }}>
            {freeListingsCount}
          </div>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <MousePointerClick size={13} />
            <span>Outbound Clicks</span>
          </div>
          <div className="admin-stat-val">{totalClicks}</div>
        </div>

        <div
          className="admin-stat-card"
          onClick={() => {
            setActiveTab('bids')
            setBidStatusFilter('PAID')
          }}
          style={{
            cursor: 'pointer',
            transition: 'all 0.15s ease',
            border: activeTab === 'bids' && bidStatusFilter === 'PAID' ? '1px solid var(--accent)' : undefined,
          }}
          title="Click to view itemized settled revenue ledger"
        >
          <div className="admin-stat-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <DollarSign size={13} style={{ color: 'var(--accent)' }} />
              <span>Settled Revenue</span>
            </div>
            <span style={{ fontSize: 10, color: 'var(--accent)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 2 }}>
              Inspect <ArrowUpRight size={10} />
            </span>
          </div>
          <div className="admin-stat-val" style={{ color: 'var(--accent)' }}>
            {formatRupees(paidRevenue)}
          </div>
          <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
            {paidBids.length} settled transaction{paidBids.length === 1 ? '' : 's'}
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="admin-tabs">
        <button
          type="button"
          className={`admin-tab-btn ${activeTab === 'listings' ? 'active' : ''}`}
          onClick={() => setActiveTab('listings')}
        >
          Startups & Listings ({listings.length})
        </button>
        <button
          type="button"
          className={`admin-tab-btn ${activeTab === 'bids' ? 'active' : ''}`}
          onClick={() => setActiveTab('bids')}
        >
          Revenue & Bids Ledger ({bids.length})
        </button>
      </div>

      {activeTab === 'listings' ? (
        <>
          {/* Direct Startup Adder Section */}
          <section className="admin-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <div>
                <h2 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 700 }}>Curate & List a Startup</h2>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--muted)' }}>
                  Add your favorite startups directly without bidding. Tag them as <strong>FREE</strong> to display on the leaderboard.
                </p>
              </div>
              <span className="badge-free" style={{ padding: '4px 8px', fontSize: 11 }}>
                FREE CURATION
              </span>
            </div>

            {formFeedback && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '10px 14px',
                  borderRadius: 8,
                  fontSize: 12,
                  marginBottom: 16,
                  background: formFeedback.type === 'success' ? '#edf5ea' : '#fef2f2',
                  border: `1px solid ${formFeedback.type === 'success' ? '#cbe3c3' : '#fecaca'}`,
                  color: formFeedback.type === 'success' ? '#1b5917' : '#b91c1c',
                }}
              >
                {formFeedback.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                <span>{formFeedback.message}</span>
              </div>
            )}

            <form onSubmit={handleAddListing}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label htmlFor="admin-url">Website URL *</label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      id="admin-url"
                      type="url"
                      placeholder="https://example.com"
                      value={newUrl}
                      onChange={(e) => setNewUrl(e.target.value)}
                      onBlur={() => {
                        if (newUrl && !newName) handleFetchMetadata()
                      }}
                      required
                      style={{
                        flex: 1,
                        padding: '9px 12px',
                        border: '1px solid var(--line)',
                        borderRadius: 6,
                        background: 'var(--paper)',
                        fontSize: 13,
                        outline: 'none',
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleFetchMetadata}
                      disabled={fetchingMeta || !newUrl}
                      className="admin-action-btn"
                      title="Auto-fetch site details"
                      style={{ padding: '0 12px' }}
                    >
                      {fetchingMeta ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                    </button>
                  </div>
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label htmlFor="admin-name">Product Name *</label>
                  <input
                    id="admin-name"
                    type="text"
                    placeholder="e.g. Acme Studio"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    required
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      border: '1px solid var(--line)',
                      borderRadius: 6,
                      background: 'var(--paper)',
                      fontSize: 13,
                      outline: 'none',
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14, marginTop: 14 }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label htmlFor="admin-desc">One-line Pitch / Description</label>
                  <input
                    id="admin-desc"
                    type="text"
                    placeholder="e.g. Next-gen collaboration for remote engineering teams"
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      border: '1px solid var(--line)',
                      borderRadius: 6,
                      background: 'var(--paper)',
                      fontSize: 13,
                      outline: 'none',
                    }}
                  />
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label htmlFor="admin-logo">Logo / Favicon Image URL (Optional)</label>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input
                      id="admin-logo"
                      type="url"
                      placeholder="https://.../logo.png"
                      value={newLogo}
                      onChange={(e) => setNewLogo(e.target.value)}
                      style={{
                        flex: 1,
                        padding: '9px 12px',
                        border: '1px solid var(--line)',
                        borderRadius: 6,
                        background: 'var(--paper)',
                        fontSize: 13,
                        outline: 'none',
                      }}
                    />
                    {newLogo && (
                      <div
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 6,
                          border: '1px solid var(--line)',
                          display: 'grid',
                          placeItems: 'center',
                          overflow: 'hidden',
                          background: 'white',
                          flexShrink: 0,
                        }}
                      >
                        <img
                          src={newLogo}
                          alt="preview"
                          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none'
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div
                style={{
                  marginTop: 18,
                  padding: '14px 16px',
                  background: '#fcfbf8',
                  border: '1px solid var(--line)',
                  borderRadius: 8,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    gap: 20,
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    marginBottom: newIsFree ? 0 : 14,
                  }}
                >
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      cursor: 'pointer',
                      fontSize: 13,
                      fontWeight: 600,
                      color: newIsFree ? 'var(--ink)' : 'var(--muted)',
                    }}
                  >
                    <input
                      type="radio"
                      name="pricingType"
                      checked={newIsFree}
                      onChange={() => setNewIsFree(true)}
                      style={{ width: 16, height: 16, accentColor: '#16a34a' }}
                    />
                    <span>Free Curated Startup (Displays FREE tag, ₹0 bid)</span>
                  </label>

                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      cursor: 'pointer',
                      fontSize: 13,
                      fontWeight: 600,
                      color: !newIsFree ? 'var(--accent)' : 'var(--muted)',
                    }}
                  >
                    <input
                      type="radio"
                      name="pricingType"
                      checked={!newIsFree}
                      onChange={() => setNewIsFree(false)}
                      style={{ width: 16, height: 16, accentColor: 'var(--accent)' }}
                    />
                    <span>Offline Paid / Sponsored (Custom bid amount)</span>
                  </label>
                </div>

                {!newIsFree && (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                      gap: 12,
                      paddingTop: 12,
                      borderTop: '1px dashed var(--line)',
                    }}
                  >
                    <div className="form-group" style={{ margin: 0 }}>
                      <label htmlFor="admin-bid-amount">Offline Bid Amount (₹) *</label>
                      <input
                        id="admin-bid-amount"
                        type="number"
                        min="1"
                        value={newBidAmount}
                        onChange={(e) => setNewBidAmount(Math.max(1, Number(e.target.value)))}
                        placeholder="e.g. 500"
                        required={!newIsFree}
                        style={{
                          width: '100%',
                          padding: '9px 12px',
                          border: '1px solid var(--line)',
                          borderRadius: 6,
                          background: 'var(--paper)',
                          fontSize: 13,
                          outline: 'none',
                        }}
                      />
                    </div>

                    <div className="form-group" style={{ margin: 0 }}>
                      <label htmlFor="admin-bidder-email">Founder / Bidder Email (Optional)</label>
                      <input
                        id="admin-bidder-email"
                        type="email"
                        value={newBidderEmail}
                        onChange={(e) => setNewBidderEmail(e.target.value)}
                        placeholder="founder@example.com"
                        style={{
                          width: '100%',
                          padding: '9px 12px',
                          border: '1px solid var(--line)',
                          borderRadius: 6,
                          background: 'var(--paper)',
                          fontSize: 13,
                          outline: 'none',
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  marginTop: 16,
                  paddingTop: 14,
                  borderTop: '1px solid #f0ede4',
                }}
              >
                <button
                  type="submit"
                  disabled={submittingListing || !newUrl || !newName}
                  className="cta-button"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '10px 20px',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: submittingListing ? 'not-allowed' : 'pointer',
                    opacity: submittingListing ? 0.7 : 1,
                  }}
                >
                  {submittingListing ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Publishing...</span>
                    </>
                  ) : (
                    <>
                      <PlusCircle size={14} />
                      <span>Publish {newIsFree ? 'Free Startup' : `Paid Startup (${formatRupees(newBidAmount)})`}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>

          {/* Listings Management Table */}
          <section>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12,
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Marketplace Listings Moderation</h2>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ position: 'relative' }}>
                  <Search
                    size={14}
                    style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }}
                  />
                  <input
                    type="text"
                    placeholder="Filter by name or domain..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{
                      padding: '6px 12px 6px 30px',
                      fontSize: 12,
                      borderRadius: 6,
                      border: '1px solid var(--line)',
                      background: 'var(--paper)',
                      outline: 'none',
                      width: 210,
                    }}
                  />
                </div>

                <button
                  type="button"
                  onClick={loadListings}
                  disabled={loadingListings}
                  className="admin-action-btn"
                  title="Reload listings"
                >
                  <RefreshCw size={12} className={loadingListings ? 'animate-spin' : ''} />
                </button>
              </div>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Startup</th>
                    <th>Status</th>
                    <th>Bid / Tag</th>
                    <th>Clicks</th>
                    <th>Created</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingListings && listings.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '32px 0', color: 'var(--muted)' }}>
                        <Loader2 size={18} className="animate-spin" style={{ margin: '0 auto 6px' }} />
                        Loading listings...
                      </td>
                    </tr>
                  ) : filteredListings.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '32px 0', color: 'var(--muted)' }}>
                        No listings found matching your search.
                      </td>
                    </tr>
                  ) : (
                    filteredListings.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div
                              style={{
                                width: 28,
                                height: 28,
                                borderRadius: 6,
                                border: '1px solid var(--line)',
                                background: '#faf8f5',
                                display: 'grid',
                                placeItems: 'center',
                                overflow: 'hidden',
                                flexShrink: 0,
                                fontSize: 10,
                                fontWeight: 700,
                              }}
                            >
                              <AdminListingLogo logoUrl={item.logoUrl} domain={item.domain} name={item.name} />
                            </div>
                            <div>
                              <div style={{ fontWeight: 700, color: 'var(--ink)' }}>{item.name}</div>
                              <a
                                href={item.websiteUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                  fontSize: 11,
                                  color: 'var(--muted)',
                                  textDecoration: 'none',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 3,
                                }}
                              >
                                {item.domain}
                                <ArrowUpRight size={10} />
                              </a>
                            </div>
                          </div>
                        </td>

                        <td>
                          {item.published ? (
                            <span className="admin-pill admin-pill-success">
                              <Eye size={11} />
                              Published
                            </span>
                          ) : (
                            <span className="admin-pill admin-pill-muted">
                              <EyeOff size={11} />
                              Hidden
                            </span>
                          )}
                        </td>

                        <td>
                          {item.isFree ? (
                            <span className="badge-free">FREE</span>
                          ) : (
                            <span style={{ fontWeight: 700 }}>{formatRupees(item.highestBid)}</span>
                          )}
                        </td>

                        <td>
                          <span style={{ fontWeight: 600 }}>{item.clicks}</span>
                        </td>

                        <td style={{ color: 'var(--muted)', fontSize: 11.5 }}>{timeAgo(item.createdAt)}</td>

                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
                            <button
                              type="button"
                              onClick={() => togglePublish(item)}
                              className="admin-action-btn"
                              title={item.published ? 'Unpublish from leaderboard' : 'Publish to leaderboard'}
                            >
                              {item.published ? <EyeOff size={12} /> : <Eye size={12} />}
                              <span>{item.published ? 'Hide' : 'Show'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleEditBid(item)}
                              className="admin-action-btn"
                              title="Edit offline bid amount"
                            >
                              <DollarSign size={12} />
                              <span>Edit Bid</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => toggleFree(item)}
                              className="admin-action-btn"
                              title={item.isFree ? 'Switch to paid bid mode' : 'Tag as FREE startup'}
                            >
                              <Tag size={12} />
                              <span>{item.isFree ? 'Make Paid' : 'Make Free'}</span>
                            </button>

                            <Link
                              href={`/listing/${item.id}`}
                              target="_blank"
                              className="admin-action-btn"
                              title="View detail page"
                            >
                              <ExternalLink size={12} />
                            </Link>

                            <button
                              type="button"
                              onClick={() => deleteListing(item.id, item.name)}
                              className="admin-action-btn danger"
                              title="Permanently delete"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        /* Detailed Bids & Revenue Ledger Section */
        <section>
          {/* Section Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 16,
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div>
              <h2 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 700 }}>Revenue & Bids Ledger</h2>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--muted)' }}>
                Detailed audit trail of all transactions: who paid, target startup, settled amount, exact timestamp, and gateway reference.
              </p>
            </div>

            <button
              type="button"
              onClick={loadBids}
              disabled={loadingBids}
              className="admin-action-btn"
              title="Reload transactions"
            >
              <RefreshCw size={12} className={loadingBids ? 'animate-spin' : ''} />
              <span>Refresh Ledger</span>
            </button>
          </div>

          {/* Revenue Financial Summary Cards */}
          <div className="admin-stats-grid" style={{ marginBottom: 20 }}>
            <div className="admin-stat-card" style={{ background: '#f6fbf5', borderColor: '#cbe3c3' }}>
              <div className="admin-stat-label" style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#1b5917' }}>
                <CheckCircle2 size={13} />
                <span>Settled Revenue</span>
              </div>
              <div className="admin-stat-val" style={{ color: '#1b5917' }}>
                {formatRupees(paidRevenue)}
              </div>
              <div style={{ fontSize: 11, color: '#2d6a4f', marginTop: 4 }}>
                {paidBids.length} settled transaction{paidBids.length === 1 ? '' : 's'}
              </div>
            </div>

            <div className="admin-stat-card">
              <div className="admin-stat-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <TrendingUp size={13} style={{ color: 'var(--accent)' }} />
                <span>Average Settled Bid</span>
              </div>
              <div className="admin-stat-val">
                {formatRupees(avgPaidBid)}
              </div>
              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
                Across {paidBids.length} completed payment{paidBids.length === 1 ? '' : 's'}
              </div>
            </div>

            <div className="admin-stat-card">
              <div className="admin-stat-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Sparkles size={13} style={{ color: '#d97706' }} />
                <span>Largest Single Bid</span>
              </div>
              <div className="admin-stat-val" style={{ color: '#92400e' }}>
                {formatRupees(maxPaidBid)}
              </div>
              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
                Highest auction payment
              </div>
            </div>

            <div className="admin-stat-card">
              <div className="admin-stat-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Clock size={13} style={{ color: '#b45309' }} />
                <span>Pending Checkouts</span>
              </div>
              <div className="admin-stat-val" style={{ color: '#b45309' }}>
                {formatRupees(pendingRevenue)}
              </div>
              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
                {pendingBids.length} order{pendingBids.length === 1 ? '' : 's'} awaiting completion
              </div>
            </div>
          </div>

          {/* Filter Chips & Search Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 16,
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            {/* Status Tabs */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setBidStatusFilter('PAID')}
                style={{
                  border: bidStatusFilter === 'PAID' ? '1px solid #1b5917' : '1px solid var(--line)',
                  background: bidStatusFilter === 'PAID' ? '#edf5ea' : 'var(--paper)',
                  color: bidStatusFilter === 'PAID' ? '#1b5917' : 'var(--ink)',
                  fontWeight: bidStatusFilter === 'PAID' ? 700 : 500,
                  fontSize: 12,
                  padding: '6px 12px',
                  borderRadius: 6,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <CheckCircle2 size={12} style={{ color: '#1b5917' }} />
                <span>Settled / Paid ({paidBids.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setBidStatusFilter('ALL')}
                style={{
                  border: bidStatusFilter === 'ALL' ? '1px solid var(--ink)' : '1px solid var(--line)',
                  background: bidStatusFilter === 'ALL' ? '#f0ede4' : 'var(--paper)',
                  color: 'var(--ink)',
                  fontWeight: bidStatusFilter === 'ALL' ? 700 : 500,
                  fontSize: 12,
                  padding: '6px 12px',
                  borderRadius: 6,
                  cursor: 'pointer',
                }}
              >
                All Bids ({bids.length})
              </button>

              <button
                type="button"
                onClick={() => setBidStatusFilter('PENDING')}
                style={{
                  border: bidStatusFilter === 'PENDING' ? '1px solid #d97706' : '1px solid var(--line)',
                  background: bidStatusFilter === 'PENDING' ? '#fef9ed' : 'var(--paper)',
                  color: bidStatusFilter === 'PENDING' ? '#92400e' : 'var(--ink)',
                  fontWeight: bidStatusFilter === 'PENDING' ? 700 : 500,
                  fontSize: 12,
                  padding: '6px 12px',
                  borderRadius: 6,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Clock size={12} style={{ color: '#d97706' }} />
                <span>Pending ({pendingBids.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setBidStatusFilter('REFUNDED_FAILED')}
                style={{
                  border: bidStatusFilter === 'REFUNDED_FAILED' ? '1px solid #9ca3af' : '1px solid var(--line)',
                  background: bidStatusFilter === 'REFUNDED_FAILED' ? '#f3f4f6' : 'var(--paper)',
                  color: bidStatusFilter === 'REFUNDED_FAILED' ? '#374151' : 'var(--ink)',
                  fontWeight: bidStatusFilter === 'REFUNDED_FAILED' ? 700 : 500,
                  fontSize: 12,
                  padding: '6px 12px',
                  borderRadius: 6,
                  cursor: 'pointer',
                }}
              >
                Refunded / Failed ({refundedOrFailedBids.length})
              </button>
            </div>

            {/* Search Input */}
            <div style={{ position: 'relative' }}>
              <Search
                size={14}
                style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }}
              />
              <input
                type="text"
                placeholder="Search payer, startup, order ID..."
                value={bidSearchQuery}
                onChange={(e) => setBidSearchQuery(e.target.value)}
                style={{
                  padding: '6px 12px 6px 30px',
                  fontSize: 12,
                  borderRadius: 6,
                  border: '1px solid var(--line)',
                  background: 'var(--paper)',
                  outline: 'none',
                  width: 250,
                }}
              />
              {bidSearchQuery && (
                <button
                  type="button"
                  onClick={() => setBidSearchQuery('')}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--muted)',
                    cursor: 'pointer',
                    fontSize: 12,
                  }}
                  title="Clear search"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Transactions Table */}
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>When (Date & Time)</th>
                  <th>Who Paid</th>
                  <th>Target Startup</th>
                  <th>Amount (What)</th>
                  <th>Cashfree Order</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Override</th>
                </tr>
              </thead>
              <tbody>
                {loadingBids && bids.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '36px 0', color: 'var(--muted)' }}>
                      <Loader2 size={20} className="animate-spin" style={{ margin: '0 auto 8px' }} />
                      Loading revenue ledger...
                    </td>
                  </tr>
                ) : filteredBids.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '36px 0', color: 'var(--muted)' }}>
                      <div style={{ marginBottom: 6, fontWeight: 600 }}>No transactions found</div>
                      <div style={{ fontSize: 12 }}>
                        {bids.length === 0
                          ? 'No bids or transactions have been recorded in the database yet.'
                          : 'No entries match your current filter or search query.'}
                      </div>
                      {(bidStatusFilter !== 'ALL' || bidSearchQuery) && bids.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setBidStatusFilter('ALL')
                            setBidSearchQuery('')
                          }}
                          className="admin-action-btn"
                          style={{ marginTop: 12, display: 'inline-flex' }}
                        >
                          Reset Filters
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredBids.map((bid) => (
                    <tr key={bid.id}>
                      {/* When: exact localized date & time + relative time */}
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--ink)', fontSize: 12 }}>
                          {formatDateTime(bid.createdAt)}
                        </div>
                        <div style={{ marginTop: 2 }}>
                          <span className="admin-pill admin-pill-muted" style={{ fontSize: 10, padding: '1px 6px' }}>
                            {timeAgo(bid.createdAt)}
                          </span>
                        </div>
                      </td>

                      {/* Who Paid: founder email with 1-click copy */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontWeight: 600, color: 'var(--ink)', fontSize: 12 }}>
                            {bid.bidderEmail || '—'}
                          </span>
                          {bid.bidderEmail && (
                            <button
                              type="button"
                              onClick={() => copyToClipboard(bid.bidderEmail)}
                              title="Copy email address"
                              style={{
                                border: 'none',
                                background: 'transparent',
                                cursor: 'pointer',
                                padding: 2,
                                color: copiedText === bid.bidderEmail ? '#1b5917' : 'var(--muted)',
                                display: 'inline-flex',
                                alignItems: 'center',
                              }}
                            >
                              {copiedText === bid.bidderEmail ? <Check size={11} /> : <Copy size={11} />}
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Target Startup: Logo, Name, Domain Link */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: 6,
                              border: '1px solid var(--line)',
                              background: '#faf8f5',
                              display: 'grid',
                              placeItems: 'center',
                              overflow: 'hidden',
                              flexShrink: 0,
                              fontSize: 10,
                              fontWeight: 700,
                            }}
                          >
                            <AdminListingLogo
                              logoUrl={bid.listing?.logoUrl}
                              domain={bid.listing?.domain}
                              name={bid.listing?.name || 'Startup'}
                            />
                          </div>
                          <div>
                            <Link
                              href={`/listing/${bid.listing?.id}`}
                              target="_blank"
                              style={{
                                color: 'var(--ink)',
                                textDecoration: 'none',
                                fontWeight: 700,
                                fontSize: 12.5,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 3,
                              }}
                            >
                              {bid.listing?.name}
                              <ArrowUpRight size={10} style={{ opacity: 0.6 }} />
                            </Link>
                            <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                              {bid.listing?.domain}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Amount (What): settled ₹ amount */}
                      <td>
                        <div
                          style={{
                            fontWeight: 800,
                            fontSize: 14,
                            color: bid.paymentStatus === 'PAID' ? '#1b5917' : 'var(--ink)',
                          }}
                        >
                          {formatRupees(bid.amount)}
                        </div>
                        <div style={{ fontSize: 10.5, color: 'var(--muted)', marginTop: 1 }}>
                          INR · Base Bid
                        </div>
                      </td>

                      {/* Cashfree Order ID & Reference */}
                      <td>
                        {bid.cashfreeOrderId ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <span
                              style={{
                                fontSize: 11,
                                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                                background: '#f4f3ef',
                                padding: '2px 6px',
                                borderRadius: 4,
                                color: 'var(--ink)',
                                border: '1px solid #e5e3dc',
                              }}
                            >
                              {bid.cashfreeOrderId}
                            </span>
                            <button
                              type="button"
                              onClick={() => copyToClipboard(bid.cashfreeOrderId!)}
                              title="Copy Cashfree Order ID"
                              style={{
                                border: 'none',
                                background: 'transparent',
                                cursor: 'pointer',
                                padding: 2,
                                color: copiedText === bid.cashfreeOrderId ? '#1b5917' : 'var(--muted)',
                                display: 'inline-flex',
                                alignItems: 'center',
                              }}
                            >
                              {copiedText === bid.cashfreeOrderId ? (
                                <Check size={11} style={{ color: '#1b5917' }} />
                              ) : (
                                <Copy size={11} />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--muted)', fontSize: 11 }}>—</span>
                        )}
                        <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2 }}>
                          Bid ID: {bid.id.slice(0, 8)}...
                        </div>
                      </td>

                      {/* Payment Status Pill */}
                      <td>
                        {bid.paymentStatus === 'PAID' && (
                          <span className="admin-pill admin-pill-success">
                            <CheckCircle2 size={11} />
                            PAID
                          </span>
                        )}
                        {bid.paymentStatus === 'PENDING' && (
                          <span className="admin-pill admin-pill-warning">
                            <Clock size={11} />
                            PENDING
                          </span>
                        )}
                        {bid.paymentStatus === 'REFUNDED' && (
                          <span className="admin-pill admin-pill-muted">REFUNDED</span>
                        )}
                        {bid.paymentStatus === 'FAILED' && (
                          <span className="admin-pill admin-pill-danger">
                            <AlertCircle size={11} />
                            FAILED
                          </span>
                        )}
                      </td>

                      {/* Actions / Override */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
                          {bid.paymentStatus !== 'PAID' && (
                            <button
                              type="button"
                              onClick={() => updateBidStatus(bid.id, 'PAID')}
                              className="admin-action-btn"
                              style={{ color: '#1b5917', fontWeight: 600 }}
                              title="Manually confirm payment and update leaderboard"
                            >
                              Mark Paid
                            </button>
                          )}
                          {bid.paymentStatus === 'PAID' && (
                            <button
                              type="button"
                              onClick={() => updateBidStatus(bid.id, 'REFUNDED')}
                              className="admin-action-btn danger"
                              title="Mark this transaction as REFUNDED"
                            >
                              Refund
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Footer */}
      <footer style={{ marginTop: 40, paddingTop: 16, borderTop: '1px solid var(--line)', textAlign: 'center', color: 'var(--muted)', fontSize: 11.5 }}>
        BidUp Operator Console · Authenticated via secure operator token
      </footer>
    </main>
  )
}

