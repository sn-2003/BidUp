import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma, getEnv } from '@/lib/server'
import { rateLimit, getRateLimitIdentifier } from '@/lib/rate-limit'
import { validateOrigin } from '@/lib/csrf'

export const dynamic = 'force-dynamic'

const orderSchema = z.object({
  listingId: z.string().optional(),
  url: z
    .string()
    .trim()
    .transform((val) => (val && !/^https?:\/\//i.test(val) ? `https://${val}` : val))
    .pipe(z.string().url('Must be a valid website URL'))
    .optional(),
  name: z.string().optional(),
  description: z.string().optional(),
  logoUrl: z.string().nullable().optional(),
  amount: z.number().int().min(99, 'Minimum bid is ₹99').max(10_000_000, 'Maximum bid is ₹1,00,00,000'),
  bidderEmail: z.string().email().optional().or(z.literal('')).default(''),
})

export async function POST(request: Request) {
  // CSRF/Origin check
  const originValidation = validateOrigin(request)
  if (!originValidation.valid) {
    return NextResponse.json(
      { error: originValidation.error || 'Invalid origin' },
      { status: 403 }
    )
  }

  // Rate limiting: 5 orders per minute per IP
  const identifier = getRateLimitIdentifier(request)
  const rateLimitResult = rateLimit(identifier, 5, 60000)
  
  if (!rateLimitResult.success) {
    return NextResponse.json(
      { error: 'Too many order attempts. Please try again later.' },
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
    const data = orderSchema.parse(body)

    let listingId = data.listingId

    // If listingId was not directly provided, find or create the listing from url and details
    if (!listingId) {
      if (!data.url || !data.name) {
        return NextResponse.json(
          { error: 'Website URL and product name are required for new listings.' },
          { status: 400 }
        )
      }

      const domain = new URL(data.url).hostname.replace(/^www\./, '')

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
            published: false,
            highestBid: 0,
          },
        })
      } else {
        // If already published, preserve existing verified details to prevent defacement.
        // If unpublished draft, allow updating details.
        if (!listing.published) {
          listing = await prisma.listing.update({
            where: { id: listing.id },
            data: {
              name: data.name,
              description: data.description || listing.description,
              logoUrl: data.logoUrl ?? listing.logoUrl,
            },
          })
        }
      }

      listingId = listing.id
    }

    // Verify listing exists
    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
    })

    if (!listing) {
      return NextResponse.json({ error: 'Listing not found.' }, { status: 404 })
    }

    // If listing is already published, bid must be strictly higher than current highest bid
    if (listing.published && data.amount <= listing.highestBid) {
      return NextResponse.json(
        { error: `Bid amount must be higher than current highest bid of ₹${listing.highestBid}.` },
        { status: 400 }
      )
    }

    // If bidder email is omitted, generate a founder handle for database & gateway records
    const effectiveEmail =
      data.bidderEmail && data.bidderEmail.trim()
        ? data.bidderEmail.trim()
        : `founder@${listing.domain || 'bidup.lol'}`

    // Create a pending bid in database
    const bid = await prisma.bid.create({
      data: {
        listingId: listing.id,
        amount: data.amount,
        bidderEmail: effectiveEmail,
        paymentStatus: 'PENDING',
      },
    })

    const orderId = `bidup_${bid.id}`

    const appId = getEnv('CASHFREE_APP_ID')
    const secretKey = getEnv('CASHFREE_SECRET_KEY')
    const isMock = !appId || !secretKey || appId.includes('your_cashfree')

    // If Cashfree keys are not configured yet, support local development test session
    if (isMock) {
      if (process.env.NODE_ENV === 'production') {
        return NextResponse.json(
          { error: 'Payment gateway credentials are not configured in production.' },
          { status: 503 }
        )
      }

      await prisma.bid.update({
        where: { id: bid.id },
        data: { cashfreeOrderId: orderId },
      })

      return NextResponse.json({
        ok: true,
        orderId,
        paymentSessionId: `mock_session_${bid.id}`,
        isMockGateway: true,
        listingId: listing.id,
        amount: data.amount,
        message: 'Order created. Cashfree credentials not configured yet; simulated test payment ready.',
      })
    }

    // Real Cashfree PG API call
    const isProduction = process.env.CASHFREE_ENV === 'production'
    const baseUrl = isProduction ? 'https://api.cashfree.com' : 'https://sandbox.cashfree.com'
    const appUrl = getEnv('NEXT_PUBLIC_APP_URL', 'http://localhost:3000')

    const response = await fetch(`${baseUrl}/pg/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-client-id': appId,
        'x-client-secret': secretKey,
        'x-api-version': process.env.CASHFREE_API_VERSION || '2025-01-01',
        'x-idempotency-key': crypto.randomUUID(),
      },
      body: JSON.stringify({
        order_id: orderId,
        order_amount: data.amount,
        order_currency: 'INR',
        customer_details: {
          customer_id: effectiveEmail.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 45) || `cust_${Date.now()}`,
          customer_email: effectiveEmail,
          customer_phone: '9999999999',
        },
        order_meta: {
          return_url: `${appUrl}/payment/return?order_id={order_id}`,
        },
      }),
    })

    if (!response.ok) {
      const errData = await response.json().catch(() => null)
      console.error('[Cashfree error]', response.status, errData)
      return NextResponse.json(
        { error: errData?.message || 'Cashfree could not create the order.' },
        { status: response.status }
      )
    }

    const dataFromCashfree = await response.json()

    // Store cashfreeOrderId in bid
    await prisma.bid.update({
      where: { id: bid.id },
      data: { cashfreeOrderId: orderId },
    })

    return NextResponse.json({
      ok: true,
      orderId,
      paymentSessionId: dataFromCashfree.payment_session_id,
      listingId: listing.id,
      amount: data.amount,
      environment: isProduction ? 'production' : 'sandbox',
    })
  } catch (error) {
    console.error('[payments/create-order] Error:', error)
    const message =
      error instanceof z.ZodError
        ? error.issues[0]?.message
        : error instanceof Error
        ? error.message
        : 'Unable to start payment.'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
