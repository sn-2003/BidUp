import { NextResponse } from 'next/server'
import { prisma, getEnv } from '@/lib/server'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const orderId = searchParams.get('order_id')
    const simulate = searchParams.get('simulate') === 'true'

    if (!orderId) {
      return NextResponse.json({ error: 'order_id parameter is required.' }, { status: 400 })
    }

    const bid = await prisma.bid.findFirst({
      where: {
        OR: [{ cashfreeOrderId: orderId }, { id: orderId.replace(/^bidup_/, '') }],
      },
      include: { listing: true },
    })

    if (!bid) {
      return NextResponse.json({ error: 'Bid not found for this order.' }, { status: 404 })
    }

    if (bid.paymentStatus === 'PAID') {
      return NextResponse.json({
        status: 'PAID',
        listingId: bid.listingId,
        amount: bid.amount,
        listing: bid.listing,
      })
    }

    const appId = getEnv('CASHFREE_APP_ID')
    const secretKey = getEnv('CASHFREE_SECRET_KEY')
    const isMock = !appId || !secretKey || appId.includes('your_cashfree')
    const isLocalDev = process.env.NODE_ENV !== 'production'

    // Handle local development simulation (strictly disallowed in production)
    if (isLocalDev && (isMock || simulate)) {
      const updatedListing = await prisma.$transaction(async (tx: any) => {
        await tx.bid.update({
          where: { id: bid.id },
          data: { paymentStatus: 'PAID' },
        })

        const newHighest = Math.max(bid.listing.highestBid, bid.amount)
        return await tx.listing.update({
          where: { id: bid.listingId },
          data: {
            published: true,
            highestBid: newHighest,
            isFree: false,
          },
        })
      })

      return NextResponse.json({
        status: 'PAID',
        simulated: true,
        listingId: bid.listingId,
        amount: bid.amount,
        listing: updatedListing,
      })
    }

    // Check with Cashfree API
    const isProduction = process.env.CASHFREE_ENV === 'production'
    const baseUrl = isProduction ? 'https://api.cashfree.com' : 'https://sandbox.cashfree.com'

    const cfRes = await fetch(`${baseUrl}/pg/orders/${orderId}`, {
      headers: {
        'x-client-id': appId,
        'x-client-secret': secretKey,
        'x-api-version': process.env.CASHFREE_API_VERSION || '2025-01-01',
      },
    })

    if (cfRes.ok) {
      const cfData = await cfRes.json()
      if (cfData.order_status === 'PAID') {
        const updatedListing = await prisma.$transaction(async (tx: any) => {
          await tx.bid.update({
            where: { id: bid.id },
            data: { paymentStatus: 'PAID' },
          })

          const newHighest = Math.max(bid.listing.highestBid, bid.amount)
          return await tx.listing.update({
            where: { id: bid.listingId },
            data: {
              published: true,
              highestBid: newHighest,
              isFree: false,
            },
          })
        })

        return NextResponse.json({
          status: 'PAID',
          listingId: bid.listingId,
          amount: bid.amount,
          listing: updatedListing,
        })
      } else if (cfData.order_status === 'FAILED' || cfData.order_status === 'TERMINATED' || cfData.order_status === 'EXPIRED') {
        await prisma.bid.update({
          where: { id: bid.id },
          data: { paymentStatus: 'FAILED' },
        })
        return NextResponse.json({
          status: 'FAILED',
          listingId: bid.listingId,
          amount: bid.amount,
        })
      }
    }

    return NextResponse.json({
      status: bid.paymentStatus,
      listingId: bid.listingId,
      amount: bid.amount,
    })
  } catch (error) {
    console.error('[payments/verify] Error:', error)
    return NextResponse.json({ error: 'Failed to verify payment status.' }, { status: 500 })
  }
}

