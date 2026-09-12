import { NextResponse } from 'next/server'
import { prisma } from '@/lib/server'

export const dynamic = 'force-dynamic'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const listing = await prisma.listing.findFirst({
      where: {
        OR: [{ id }, { domain: id }],
        published: true,
      },
      include: {
        bids: {
          where: { paymentStatus: 'PAID' },
          orderBy: { amount: 'desc' },
          take: 10,
          select: {
            id: true,
            amount: true,
            createdAt: true,
          },
        },
      },
    })

    if (!listing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 })
    }

    return NextResponse.json({ listing })
  } catch (error) {
    console.error('[listing/[id] GET] Error:', error)
    return NextResponse.json(
      { error: 'Failed to retrieve listing details.' },
      { status: 500 }
    )
  }
}

