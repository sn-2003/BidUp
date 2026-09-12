import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/server'
import { isAdminAuthenticated } from '@/lib/admin-auth'

export const dynamic = 'force-dynamic'

const createListingSchema = z.object({
  url: z
    .string()
    .trim()
    .transform((val) => (val && !/^https?:\/\//i.test(val) ? `https://${val}` : val))
    .pipe(z.string().url('Must be a valid website URL')),
  name: z.string().trim().min(1, 'Name is required').max(100),
  description: z.string().max(500).optional().default(''),
  logoUrl: z.string().nullable().optional(),
  isFree: z.boolean().default(true),
  bidAmount: z.number().int().nonnegative().max(10_000_000, 'Maximum bid is ₹1,00,00,000').optional().default(0),
  bidderEmail: z.string().email().optional().or(z.literal('')),
})

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const listings = await prisma.listing.findMany({
      orderBy: [{ highestBid: 'desc' }, { createdAt: 'asc' }, { clicks: 'desc' }],
      include: {
        _count: {
          select: { bids: true, clickEvents: true },
        },
      },
    })

    return NextResponse.json({ listings })
  } catch (error) {
    console.error('[admin/listings GET]', error)
    return NextResponse.json({ error: 'Failed to fetch listings' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const data = createListingSchema.parse(body)

    const urlObj = new URL(data.url)
    const domain = urlObj.hostname.replace(/^www\./, '')

    const finalIsFree = Boolean(data.isFree && (!data.bidAmount || data.bidAmount === 0))
    const finalBidAmount = finalIsFree ? 0 : Math.max(0, data.bidAmount || 0)

    let listing = await prisma.listing.findFirst({
      where: {
        OR: [{ websiteUrl: data.url }, { domain }],
      },
    })

    if (!listing) {
      listing = await prisma.listing.create({
        data: {
          websiteUrl: data.url,
          domain,
          name: data.name,
          description: data.description || `Discover ${domain}`,
          logoUrl: data.logoUrl || null,
          highestBid: finalBidAmount,
          published: true,
          isFree: finalIsFree,
        },
      })
    } else {
      listing = await prisma.listing.update({
        where: { id: listing.id },
        data: {
          name: data.name,
          description: data.description || listing.description,
          logoUrl: data.logoUrl ?? listing.logoUrl,
          published: true,
          highestBid: finalIsFree ? 0 : Math.max(listing.highestBid, finalBidAmount),
          isFree: finalIsFree,
        },
      })
    }

    // If an offline bid amount was provided, record a PAID bid in the database
    if (finalBidAmount > 0) {
      await prisma.bid.create({
        data: {
          listingId: listing.id,
          amount: finalBidAmount,
          bidderEmail: data.bidderEmail || `founder@${domain}`,
          paymentStatus: 'PAID',
          cashfreeOrderId: `OFFLINE-${Date.now()}`,
        },
      })
    }

    return NextResponse.json({ ok: true, listing })
  } catch (error) {
    const message =
      error instanceof z.ZodError
        ? error.issues[0]?.message
        : error instanceof Error
        ? error.message
        : 'Failed to create listing'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}

export async function PATCH(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { id, published, isFree, highestBid, name, description, logoUrl, bidderEmail } = await request.json()

    if (!id) {
      return NextResponse.json({ error: 'Listing ID is required' }, { status: 400 })
    }

    const currentListing = await prisma.listing.findUnique({ where: { id } })
    if (!currentListing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 })
    }

    const updateData: {
      published?: boolean
      isFree?: boolean
      highestBid?: number
      name?: string
      description?: string
      logoUrl?: string | null
    } = {}

    if (typeof published === 'boolean') updateData.published = published
    if (typeof isFree === 'boolean') {
      updateData.isFree = isFree
      if (isFree) {
        updateData.highestBid = 0
      }
    }
    if (typeof highestBid === 'number') {
      const sanitized = Math.min(10_000_000, Math.floor(Math.max(0, highestBid)))
      updateData.highestBid = sanitized
      if (sanitized > 0) {
        updateData.isFree = false
      }
    }
    if (name) updateData.name = name
    if (description !== undefined) updateData.description = description
    if (logoUrl !== undefined) updateData.logoUrl = logoUrl ? logoUrl.trim() : null

    const updated = await prisma.listing.update({
      where: { id },
      data: updateData,
    })

    // If offline bid was set/increased, log a PAID bid record for audit ledger & revenue
    if (typeof highestBid === 'number' && highestBid > 0 && highestBid > currentListing.highestBid) {
      await prisma.bid.create({
        data: {
          listingId: id,
          amount: highestBid,
          bidderEmail: bidderEmail || `founder@${currentListing.domain}`,
          paymentStatus: 'PAID',
          cashfreeOrderId: `OFFLINE-${Date.now()}`,
        },
      })
    }

    return NextResponse.json({ ok: true, listing: updated })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update listing' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'Listing ID is required' }, { status: 400 })
    }

    await prisma.listing.delete({
      where: { id },
    })

    return NextResponse.json({ ok: true, message: 'Listing deleted successfully' })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete listing' }, { status: 500 })
  }
}

