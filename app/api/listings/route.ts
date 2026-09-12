import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/server'
import { rateLimit, getRateLimitIdentifier } from '@/lib/rate-limit'
import { validateOrigin } from '@/lib/csrf'

export const dynamic = 'force-dynamic'

const createListingSchema = z.object({
  url: z
    .string()
    .trim()
    .transform((val) => (val && !/^https?:\/\//i.test(val) ? `https://${val}` : val))
    .pipe(z.string().url('Must be a valid website URL')),
  name: z.string().trim().min(1, 'Product name is required').max(100),
  description: z.string().max(500).optional().default(''),
  logoUrl: z.string().nullable().optional(),
})

export async function GET() {
  try {
    const listings = await prisma.listing.findMany({
      where: { published: true },
      orderBy: [{ highestBid: 'desc' }, { createdAt: 'asc' }, { clicks: 'desc' }],
      select: {
        id: true,
        websiteUrl: true,
        domain: true,
        name: true,
        description: true,
        logoUrl: true,
        highestBid: true,
        clicks: true,
        isFree: true,
        createdAt: true,
      },
    })

    return NextResponse.json({ listings })
  } catch (error) {
    console.error('[listings GET] Error fetching listings:', error)
    return NextResponse.json(
      { error: 'Failed to retrieve listings from database.', listings: [] },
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

  // Rate limiting: 10 listing creations per minute per IP
  const identifier = getRateLimitIdentifier(request)
  const rateLimitResult = rateLimit(identifier, 10, 60000)

  if (!rateLimitResult.success) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { status: 429 }
    )
  }

  try {
    const body = await request.json().catch(() => null)
    const data = createListingSchema.parse(body)

    const urlObj = new URL(data.url)
    const domain = urlObj.hostname.replace(/^www\./, '')

    // Check if listing already exists
    const existing = await prisma.listing.findFirst({
      where: {
        OR: [{ websiteUrl: data.url }, { domain }],
      },
    })

    // Prevent modifying an already published listing unauthenticated
    if (existing && existing.published) {
      return NextResponse.json(
        {
          error: 'A published listing for this website already exists. Please place a bid to outbid it.',
          listingId: existing.id,
        },
        { status: 409 }
      )
    }

    const listing = existing
      ? await prisma.listing.update({
          where: { id: existing.id },
          data: {
            name: data.name,
            description: data.description || existing.description,
            logoUrl: data.logoUrl ?? existing.logoUrl,
          },
        })
      : await prisma.listing.create({
          data: {
            websiteUrl: data.url,
            domain,
            name: data.name,
            description: data.description || `Discover ${domain}`,
            logoUrl: data.logoUrl,
            published: false,
            highestBid: 0,
          },
        })

    return NextResponse.json({
      ok: true,
      listing,
      message: 'Listing draft prepared for bidding and checkout.',
    })
  } catch (error: any) {
    console.error('[listings POST] Error:', error)
    const message =
      error instanceof z.ZodError
        ? error.issues[0]?.message
        : error instanceof Error
        ? error.message
        : 'Failed to process listing.'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
