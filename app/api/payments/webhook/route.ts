import { NextResponse } from 'next/server'
import { prisma } from '@/lib/server'
import nodeCrypto from 'crypto'

export const dynamic = 'force-dynamic'

async function sign(value: string, secret: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const bytes = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value))
  return Buffer.from(bytes).toString('base64')
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.text()
    const signature = request.headers.get('x-webhook-signature')
    const timestamp = request.headers.get('x-webhook-timestamp')
    const secret = process.env.CASHFREE_WEBHOOK_SECRET || process.env.CASHFREE_SECRET_KEY

    if (!signature || !timestamp || !secret) {
      console.warn('[webhook] Missing signature, timestamp, or CASHFREE_SECRET_KEY.')
      return NextResponse.json({ error: 'Missing webhook configuration.' }, { status: 401 })
    }

    const payload = `${timestamp}${rawBody}`
    const expected = await sign(payload, secret)

    const sigBuf = Buffer.from(signature)
    const expBuf = Buffer.from(expected)

    if (sigBuf.length !== expBuf.length || !nodeCrypto.timingSafeEqual(sigBuf, expBuf)) {
      console.warn('[webhook] Signature verification failed.')
      return NextResponse.json({ error: 'Invalid signature.' }, { status: 401 })
    }

    const event = JSON.parse(rawBody) as {
      type?: string
      event_time?: string
      data?: {
        order?: { order_id?: string; order_amount?: number }
        payment?: { payment_status?: string }
      }
    }

    const orderId = event.data?.order?.order_id
    const paymentStatus = event.data?.payment?.payment_status
    const eventType = event.type || 'PAYMENT_EVENT'
    const eventId = `${orderId || 'unknown'}_${timestamp}`

    console.info(`[webhook] Verified: type=${eventType}, orderId=${orderId}, status=${paymentStatus}`)

    if (!orderId) {
      return NextResponse.json({ received: true, warning: 'No order_id in payload.' })
    }

    // Check idempotency
    const existingEvent = await prisma.webhookEvent.findUnique({
      where: { id: eventId },
    })

    if (existingEvent?.processedAt) {
      return NextResponse.json({ received: true, idempotent: true })
    }

    // Process payment state transactionally
    await prisma.$transaction(async (tx: any) => {
      // Find the bid
      const bid = await tx.bid.findFirst({
        where: {
          OR: [{ cashfreeOrderId: orderId }, { id: orderId.replace(/^bidup_/, '') }],
        },
        include: { listing: true },
      })

      if (bid) {
        const isSuccess =
          paymentStatus === 'SUCCESS' ||
          eventType === 'PAYMENT_SUCCESS_WEBHOOK' ||
          eventType === 'PAYMENT_SUCCESS'

        if (isSuccess) {
          await tx.bid.update({
            where: { id: bid.id },
            data: { paymentStatus: 'PAID' },
          })

          const newHighest = Math.max(bid.listing.highestBid, bid.amount)
          await tx.listing.update({
            where: { id: bid.listingId },
            data: {
              published: true,
              highestBid: newHighest,
              isFree: false,
            },
          })
        } else if (paymentStatus === 'FAILED' || paymentStatus === 'USER_DROPPED') {
          await tx.bid.update({
            where: { id: bid.id },
            data: { paymentStatus: 'FAILED' },
          })
        }
      }

      await tx.webhookEvent.upsert({
        where: { id: eventId },
        create: {
          id: eventId,
          eventType,
          processedAt: new Date(),
        },
        update: {
          processedAt: new Date(),
        },
      })
    })

    return NextResponse.json({ received: true, success: true })
  } catch (error) {
    console.error('[webhook] Processing error:', error)
    return NextResponse.json({ error: 'Webhook processing error.' }, { status: 500 })
  }
}
