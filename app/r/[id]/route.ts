import { NextResponse } from 'next/server'
import { prisma } from '@/lib/server'

export const dynamic = 'force-dynamic'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const listing = await prisma.listing.findUnique({
      where: { id },
      select: { id: true, websiteUrl: true },
    })

    if (!listing) {
      return NextResponse.redirect(new URL('/', _request.url))
    }

    // Record click event and increment listing clicks transactionally
    await prisma.$transaction([
      prisma.listingClick.create({
        data: { listingId: listing.id },
      }),
      prisma.listing.update({
        where: { id: listing.id },
        data: { clicks: { increment: 1 } },
      }),
    ])

    // Ensure absolute URL with protocol and validate scheme
    let parsed: URL
    try {
      let targetUrl = listing.websiteUrl.trim()
      if (!/^https?:\/\//i.test(targetUrl)) {
        targetUrl = `https://${targetUrl}`
      }
      parsed = new URL(targetUrl)
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        return NextResponse.redirect(new URL('/', _request.url))
      }
    } catch {
      return NextResponse.redirect(new URL('/', _request.url))
    }

    const response = NextResponse.redirect(parsed.toString(), { status: 302 })
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
    return response
  } catch (error) {
    console.error('[redirect route] Error tracking click:', error)
    return NextResponse.redirect(new URL('/', _request.url))
  }
}

