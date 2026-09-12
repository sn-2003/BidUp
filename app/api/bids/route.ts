import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/server'
import { rateLimit, getRateLimitIdentifier } from '@/lib/rate-limit'
import { validateOrigin } from '@/lib/csrf'

export const dynamic = 'force-dynamic'

const bidSchema = z.object({
  listingId: z.string().min(1, 'Listing ID is required'),
  amount: z.number().int().min(99, 'Minimum bid is ₹99').max(10_000_000, 'Maximum bid is ₹1,00,00,000'),
  bidderEmail: z.string().email('Valid email address is required').optional().or(z.literal('')).default(''),
})

export async function GET() {
  try {
    const bids = await prisma.bid.findMany({
      where: { paymentStatus: 'PAID' },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: {
        id: true,
        amount: true,
        createdAt: true,
        listing: {
          select: {
            id: true,
            name: true,
            domain: true,
          },
        },
      },
    })

    return NextResponse.json({ bids })
  } catch (error) {
    console.error('[bids GET] Error:', error)
    return NextResponse.json(
      { error: 'Failed to retrieve recent bids.', bids: [] },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  // CSRF/Origin check
  const originValidation = validateOrigin(request)
  if (!originValidation.valid) {
    return NextResponse.json(
      { error: originValidation.error || 'Invalid origin' },
      { status: 403 }
    )
  }

  // Rate limiting: 5 bids per minute per IP
  const identifier = getRateLimitIdentifier(request)
  const rateLimitResult = rateLimit(identifier, 5, 60000)
  
  if (!rateLimitResult.success) {
    return NextResponse.json(
      { error: 'Too many bid attempts. Please try again later.' },
      { 
        status: 429,
        headers: {
          'X-RateLimit-Limit': '5',
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': rateLimitResult.resetTime?.toString() || '',
        }
      }
    )
  }

  try {
    const body = await request.json().catch(() => null)
    const data = bidSchema.parse(body)

    const listing = await prisma.listing.findUnique({
      where: { id: data.listingId },
    })

    if (!listing || !listing.published) {
      return NextResponse.json({ error: 'Listing not found or not currently active.' }, { status: 404 })
    }

    if (data.amount <= listing.highestBid) {
      return NextResponse.json(
        { error: `Bid must be higher than current bid of ₹${listing.highestBid}.` },
        { status: 400 }
      )
    }

    const effectiveEmail = data.bidderEmail?.trim() || `founder@${listing.domain || 'bidup.lol'}`

    // Create a pending bid in database
    const bid = await prisma.bid.create({
      data: {
        listingId: listing.id,
        amount: data.amount,
        bidderEmail: effectiveEmail,
        paymentStatus: 'PENDING',
      },
    })

    return NextResponse.json({
      ok: true,
      bidId: bid.id,
      listingId: listing.id,
      amount: bid.amount,
      message: 'Bid created. Proceed to payment.',
    })
  } catch (error) {
    console.error('[bids POST] Error:', error)
    const message =
      error instanceof z.ZodError
        ? error.issues[0]?.message
        : error instanceof Error
        ? error.message
        : 'Failed to submit bid.'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
