import { NextResponse } from 'next/server'
import { prisma } from '@/lib/server'
import { isAdminAuthenticated } from '@/lib/admin-auth'

export const dynamic = 'force-dynamic'

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const bids = await prisma.bid.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        listing: {
          select: { id: true, name: true, domain: true, highestBid: true, logoUrl: true },
        },
      },
    })

    return NextResponse.json({ bids })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch bids' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { id, paymentStatus } = await request.json()

    if (!id || !['PENDING', 'PAID', 'FAILED', 'REFUNDED'].includes(paymentStatus)) {
      return NextResponse.json({ error: 'Invalid bid ID or status' }, { status: 400 })
    }

    const updatedBid = await prisma.$transaction(async (tx: any) => {
      const bid = await tx.bid.update({
        where: { id },
        data: { paymentStatus },
        include: { listing: true },
      })

      if (paymentStatus === 'PAID') {
        const newHighest = Math.max(bid.listing.highestBid, bid.amount)
        await tx.listing.update({
          where: { id: bid.listingId },
          data: {
            published: true,
            highestBid: newHighest,
            isFree: false,
          },
        })
      }

      return bid
    })

    return NextResponse.json({ ok: true, bid: updatedBid })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update bid status' }, { status: 500 })
  }
}

