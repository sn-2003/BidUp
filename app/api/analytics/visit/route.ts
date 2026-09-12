import { NextResponse } from 'next/server'
import { prisma } from '@/lib/server'
import { rateLimit, getRateLimitIdentifier } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  // Rate limit: max 60 visit pings per minute per IP
  const ip = getRateLimitIdentifier(request)
  const rateLimitResult = rateLimit(`visit_${ip}`, 60, 60000)
  if (!rateLimitResult.success) {
    return NextResponse.json({ ok: false, error: 'Rate limit exceeded' }, { status: 429 })
  }

  try {
    const body = await request.json().catch(() => ({}))
    const path = typeof body?.path === 'string' ? body.path.slice(0, 200) : '/'

    await prisma.siteVisit.create({
      data: { path },
    })

    return NextResponse.json({ ok: true })
  } catch (error) {
    // Fail silently so it never interrupts the user's browsing experience
    return NextResponse.json({ ok: false }, { status: 200 })
  }
}

