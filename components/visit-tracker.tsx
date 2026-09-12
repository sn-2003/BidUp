'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

export function VisitTracker() {
  const pathname = usePathname()
  const recorded = useRef<string | null>(null)

  useEffect(() => {
    // Avoid logging API routes or duplicates in the same navigation cycle
    if (pathname.startsWith('/api') || recorded.current === pathname) return
    recorded.current = pathname

    try {
      fetch('/api/analytics/visit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: pathname }),
      }).catch(() => {})
    } catch {
      // Ignore network errors
    }
  }, [pathname])

  return null
}

