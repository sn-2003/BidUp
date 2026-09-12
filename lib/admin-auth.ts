import { cookies } from 'next/headers'
import crypto from 'crypto'

const ADMIN_COOKIE_NAME = 'bidup_admin_session'

export function getAdminSecret(): string | null {
  const secret = process.env.ADMIN_SECRET_KEY?.trim()
  if (!secret) {
    return null
  }
  return secret
}

export function isSecretConfigured(): boolean {
  return Boolean(getAdminSecret())
}

export function validateAdminPassword(password: string): { valid: boolean; error?: string } {
  const secret = getAdminSecret()
  if (!secret) {
    return {
      valid: false,
      error: 'ADMIN_SECRET_KEY is not configured in .env. Please set a secure ADMIN_SECRET_KEY in your environment variables.',
    }
  }

  if (!password || typeof password !== 'string') {
    return { valid: false, error: 'Password is required' }
  }

  // Constant-time comparison using SHA-256 digests to prevent timing attacks
  const passwordHash = crypto.createHash('sha256').update(password).digest()
  const secretHash = crypto.createHash('sha256').update(secret).digest()

  const valid = crypto.timingSafeEqual(passwordHash, secretHash)
  return { valid, error: valid ? undefined : 'Invalid admin password' }
}

export async function isAdminAuthenticated(): Promise<boolean> {
  try {
    const secret = getAdminSecret()
    if (!secret) return false

    const cookieStore = await cookies()
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value
    if (!token) return false

    const expectedToken = getAdminToken()
    if (!expectedToken) return false

    const tokenHash = crypto.createHash('sha256').update(token).digest()
    const expectedHash = crypto.createHash('sha256').update(expectedToken).digest()

    return crypto.timingSafeEqual(tokenHash, expectedHash)
  } catch {
    return false
  }
}

export function getAdminToken(): string | null {
  const secret = getAdminSecret()
  if (!secret) return null
  // Sign the session with HMAC-SHA256 so the raw secret is never stored in cookies
  return crypto.createHmac('sha256', secret).update('bidup-operator-session-v1').digest('hex')
}

export { ADMIN_COOKIE_NAME }
