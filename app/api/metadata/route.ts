import { NextResponse } from 'next/server'
import { z } from 'zod'
import { fetchSiteMetadata } from '@/lib/metadata'
import { rateLimit, getRateLimitIdentifier } from '@/lib/rate-limit'
import { validateOrigin } from '@/lib/csrf'

const inputSchema = z.object({ url: z.string().trim().min(3).max(2048) })

export async function POST(request: Request) {
  // CSRF/Origin check
  const originValidation = validateOrigin(request)
  if (!originValidation.valid) {
    return NextResponse.json(
      { error: originValidation.error || 'Invalid origin' },
      { status: 403 }
    )
  }

  // Rate limiting: 10 requests per minute per IP
  const identifier = getRateLimitIdentifier(request)
  const rateLimitResult = rateLimit(identifier, 10, 60000)
  
  if (!rateLimitResult.success) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { 
        status: 429,
        headers: {
          'X-RateLimit-Limit': '10',
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': rateLimitResult.resetTime?.toString() || '',
        }
      }
    )
  }

  try {
    const body = inputSchema.parse(await request.json())
    const metadata = await fetchSiteMetadata(body.url)
    return NextResponse.json(metadata)
  } catch (error) {
    const message = error instanceof z.ZodError ? 'Enter a valid website URL.' : error instanceof Error ? error.message : 'Unable to fetch website metadata.'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
