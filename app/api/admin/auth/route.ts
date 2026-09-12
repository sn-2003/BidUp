import { NextResponse } from 'next/server'
import {
  validateAdminPassword,
  getAdminToken,
  isAdminAuthenticated,
  isSecretConfigured,
  ADMIN_COOKIE_NAME,
} from '@/lib/admin-auth'
import { rateLimit, getRateLimitIdentifier } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

export async function GET() {
  const authenticated = await isAdminAuthenticated()
  const configured = isSecretConfigured()
  return NextResponse.json({ authenticated, configured })
}

export async function POST(request: Request) {
  try {
    // Rate limit login attempts: max 5 attempts per 15 minutes per IP
    const ip = getRateLimitIdentifier(request)
    const rateLimitResult = rateLimit(`admin_auth_${ip}`, 5, 15 * 60 * 1000)

    if (!rateLimitResult.success) {
      const minutesRemaining = Math.ceil(((rateLimitResult.resetTime || 0) - Date.now()) / 60000)
      return NextResponse.json(
        {
          error: `Too many login attempts. For security, please wait ${minutesRemaining} minutes before trying again.`,
        },
        { status: 429 }
      )
    }

    const { password } = await request.json().catch(() => ({}))

    const validation = validateAdminPassword(password)
    if (!validation.valid) {
      const statusCode = validation.error?.includes('not configured') ? 503 : 401
      return NextResponse.json({ error: validation.error || 'Invalid admin password' }, { status: statusCode })
    }

    const token = getAdminToken()
    if (!token) {
      return NextResponse.json({ error: 'Server authentication misconfigured' }, { status: 500 })
    }

    const response = NextResponse.json({ ok: true, message: 'Authenticated successfully' })

    response.cookies.set({
      name: ADMIN_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    })

    return response
  } catch (error) {
    console.error('[Admin Auth POST]', error)
    return NextResponse.json({ error: 'Authentication failed' }, { status: 500 })
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true, message: 'Logged out' })
  response.cookies.delete(ADMIN_COOKIE_NAME)
  return response
}
