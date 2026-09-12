export function validateOrigin(request: Request): { valid: boolean; error?: string } {
  const origin = request.headers.get('origin')
  const referer = request.headers.get('referer')
  const host = request.headers.get('host')
  
  // Get allowed origins from environment
  const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || []
  const appUrl = process.env.NEXT_PUBLIC_APP_URL
  
  // If no allowed origins configured, allow all (development mode)
  if (allowedOrigins.length === 0 && !appUrl) {
    return { valid: true }
  }
  
  // Build list of allowed origins
  const origins = [...allowedOrigins]
  if (appUrl) {
    origins.push(appUrl)
  }
  
  // Check origin header first (most reliable for CORS requests)
  if (origin) {
    const originUrl = new URL(origin)
    const isAllowed = origins.some(allowed => {
      try {
        const allowedUrl = new URL(allowed)
        return originUrl.origin === allowedUrl.origin
      } catch {
        return false
      }
    })
    
    if (!isAllowed) {
      return { valid: false, error: 'Origin not allowed' }
    }
  }
  
  // Fallback to referer check if origin is missing
  if (referer && !origin) {
    const refererUrl = new URL(referer)
    const isAllowed = origins.some(allowed => {
      try {
        const allowedUrl = new URL(allowed)
        return refererUrl.origin === allowedUrl.origin
      } catch {
        return false
      }
    })
    
    if (!isAllowed) {
      return { valid: false, error: 'Referer not allowed' }
    }
  }
  
  // Check host header as additional validation
  if (host && origins.length > 0) {
    const isAllowed = origins.some(allowed => {
      try {
        const allowedUrl = new URL(allowed)
        return host === allowedUrl.host
      } catch {
        return false
      }
    })
    
    if (!isAllowed) {
      return { valid: false, error: 'Host not allowed' }
    }
  }
  
  return { valid: true }
}

export function addCsrfHeaders(response: Response): Response {
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  return response
}
