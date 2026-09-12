'use client'

import { FormEvent, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Lock, ArrowRight, ShieldCheck, AlertCircle, Loader2 } from 'lucide-react'

export default function AdminLoginPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [isConfigured, setIsConfigured] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/admin/auth')
      .then((res) => res.json())
      .then((data) => {
        if (data.authenticated) {
          router.replace('/admin')
        } else {
          setIsConfigured(data.configured ?? true)
          setCheckingAuth(false)
        }
      })
      .catch(() => setCheckingAuth(false))
  }, [router])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Invalid credentials')
      }

      router.replace('/admin')
    } catch (err: any) {
      setError(err.message || 'Authentication failed')
    } finally {
      setLoading(false)
    }
  }

  if (checkingAuth) {
    return (
      <main className="reference-shell" style={{ minHeight: '80vh', display: 'grid', placeItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--muted)' }}>
          <Loader2 size={20} className="animate-spin" />
          <span>Verifying admin session...</span>
        </div>
      </main>
    )
  }

  return (
    <main className="reference-shell" style={{ minHeight: '85vh', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <header className="reference-header" style={{ marginBottom: 28 }}>
        <Link href="/" className="brand">
          <span className="brand-bars">///</span>
          <span>Bid</span>
          <span>Up</span>
        </Link>
        <div className="live-pill" style={{ background: 'var(--accent-soft)', borderColor: 'var(--accent-border)', color: 'var(--accent)' }}>
          <ShieldCheck size={12} />
          <span>Operator Console</span>
        </div>
      </header>

      <div
        className="form-card"
        style={{
          maxWidth: 420,
          margin: '0 auto',
          width: '100%',
          boxShadow: '0 8px 24px -6px rgba(0,0,0,0.06), 0 2px 6px -1px rgba(0,0,0,0.04)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: '50%',
              background: 'var(--accent-soft)',
              color: 'var(--accent)',
              display: 'grid',
              placeItems: 'center',
              margin: '0 auto 12px',
              border: '1px solid var(--accent-border)',
            }}
          >
            <Lock size={20} />
          </div>
          <h1 style={{ fontSize: 20, fontWeight: 800, margin: '0 0 6px', color: 'var(--ink)' }}>Admin Access</h1>
          <p style={{ margin: 0, fontSize: 12.5, color: 'var(--muted)' }}>
            Enter your secret key to manage startups, curated listings, and auction bids.
          </p>
        </div>

        {!isConfigured && (
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              padding: '12px 14px',
              background: '#fef3c7',
              border: '1px solid #fde68a',
              borderRadius: 8,
              color: '#92400e',
              fontSize: 12,
              marginBottom: 16,
              lineHeight: 1.45,
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Action Required:</strong> <code>ADMIN_SECRET_KEY</code> is not set in your <code>.env</code> file. Set your custom password to enable admin access.
            </div>
          </div>
        )}

        {error && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 14px',
              background: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: 8,
              color: '#b91c1c',
              fontSize: 12,
              marginBottom: 16,
            }}
          >
            <AlertCircle size={15} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group" style={{ marginBottom: 18 }}>
            <label htmlFor="admin-password">Operator Secret Key</label>
            <input
              id="admin-password"
              type="password"
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoFocus
              style={{
                width: '100%',
                padding: '11px 13px',
                borderRadius: 8,
                border: '1px solid var(--line)',
                background: 'var(--paper)',
                fontSize: 14,
                outline: 'none',
              }}
            />
          </div>

          <button
            type="submit"
            disabled={loading || !password}
            className="cta-button"
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              padding: '12px',
              fontSize: 13,
              fontWeight: 600,
              cursor: loading || !password ? 'not-allowed' : 'pointer',
              opacity: loading || !password ? 0.6 : 1,
            }}
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Authenticating...</span>
              </>
            ) : (
              <>
                <span>Enter Dashboard</span>
                <ArrowRight size={15} />
              </>
            )}
          </button>
        </form>
      </div>

      <div style={{ textAlign: 'center', marginTop: 24 }}>
        <Link
          href="/"
          style={{
            fontSize: 12,
            color: 'var(--muted)',
            textDecoration: 'none',
            fontWeight: 500,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          ← Return to public homepage
        </Link>
      </div>
    </main>
  )
}

