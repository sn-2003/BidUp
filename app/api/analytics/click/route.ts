import { NextResponse } from 'next/server'
import { prisma } from '@/lib/server'
import { rateLimit, getRateLimitIdentifier } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  // Rate limiting: max 30 click tracking events per minute per IP to prevent click spam
  const ip = getRateLimitIdentifier(request)
  const rateLimitResult = rateLimit(`click_${ip}`, 30, 60000)
  if (!rateLimitResult.success) {
    return NextResponse.json({ ok: false, error: 'Rate limit exceeded' }, { status: 429 })
  }

  try {
    let listingId: string | null = null

    const contentType = request.headers.get('content-type') || ''
    if (contentType.includes('application/json') || contentType.includes('text/plain')) {
      const body = await request.json().catch(() => ({}))
      listingId = typeof body?.listingId === 'string' ? body.listingId : null
    }

    if (!listingId) {
      return NextResponse.json({ ok: false, error: 'listingId is required' }, { status: 400 })
    }

    // Atomic transaction: record click event and increment listing clicks
    await prisma.$transaction([
      prisma.listingClick.create({
        data: { listingId },
      }),
      prisma.listing.update({
        where: { id: listingId },
        data: { clicks: { increment: 1 } },
      }),
    ])

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[analytics click] Error logging click:', error)
    // Return ok: false silently so it never fails visibly
    return NextResponse.json({ ok: false }, { status: 200 })
  }
}

