export type SiteMetadata = {
  url: string
  domain: string
  title: string
  description: string
  logoUrl: string | null
}

function isPrivateOrLocalHost(hostname: string): boolean {
  const host = hostname.toLowerCase().trim().replace(/^\[|\]$/g, '')
  
  // Standard loopback and local names
  if (['localhost', '127.0.0.1', '0.0.0.0', '::', '::1'].includes(host)) return true
  if (
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost') ||
    host.endsWith('.test') ||
    host.endsWith('.invalid')
  ) {
    return true
  }

  // Integer IP bypasses (e.g. 2130706433 = 127.0.0.1)
  if (/^\d+$/.test(host)) return true

  // Hex IP bypasses (e.g. 0x7f000001)
  if (/^0x[0-9a-f]+$/i.test(host)) return true

  // IPv6 checks (loopback, unique local, link-local, IPv4-mapped)
  if (host.includes(':')) {
    if (host === '::1' || host === '::') return true
    if (host.startsWith('fe8') || host.startsWith('fe9') || host.startsWith('fea') || host.startsWith('feb')) return true // link-local
    if (host.startsWith('fc') || host.startsWith('fd')) return true // unique local
    if (host.includes('::ffff:')) {
      const ipv4Part = host.split('::ffff:')[1]
      if (ipv4Part && isPrivateOrLocalHost(ipv4Part)) return true
    }
  }

  // Check IPv4 standard and octal ranges
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (ipv4Match) {
    const [_, a, b] = ipv4Match.map(Number)
    if (a === 10) return true
    if (a === 127) return true
    if (a === 169 && b === 254) return true // Link-local / Cloud metadata (AWS/GCP/Azure)
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 192 && b === 168) return true
    if (a === 0) return true
    if (a >= 224) return true // Multicast & reserved
  }

  return false
}

function normalizeUrl(value: string) {
  const input = /^https?:\/\//i.test(value) ? value : `https://${value}`
  const url = new URL(input)
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Only HTTP and HTTPS URLs are allowed')
  }
  if (isPrivateOrLocalHost(url.hostname)) {
    throw new Error('Private or local addresses are not allowed')
  }
  return url
}

function readMeta(html: string, names: string[]) {
  for (const name of names) {
    const pattern = new RegExp(
      `<meta[^>]+(?:property|name)=["']${name}["'][^>]+content=["']([^"']+)["']|<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${name}["']`,
      'i'
    )
    const match = html.match(pattern)
    if (match?.[1] || match?.[2]) return (match[1] || match[2]).trim()
  }
  return ''
}

function cleanUrlString(raw: string, baseUrl: URL): string | null {
  try {
    const cleaned = raw.replace(/&amp;/g, '&').trim()
    if (!cleaned) return null
    return new URL(cleaned, baseUrl).toString()
  } catch {
    return null
  }
}

export function extractLogoFromHtml(html: string, baseUrl: URL): string {
  // 1. Check apple-touch-icon (high-res square icon, best for avatars/leaderboard)
  const appleTouchMatch = html.match(/<link[^>]+rel=["'][^"']*apple-touch-icon(?:-precomposed)?["'][^>]*>/i)
  if (appleTouchMatch) {
    const href = appleTouchMatch[0].match(/href=["']([^"']+)["']/i)?.[1]
    if (href) {
      const resolved = cleanUrlString(href, baseUrl)
      if (resolved) return resolved
    }
  }

  // 2. Scan all <link rel="icon"> tags and pick the highest resolution icon
  const iconMatches = Array.from(html.matchAll(/<link[^>]+rel=["'][^"']*icon[^"']*["'][^>]*>/gi))
  let bestIconHref: string | null = null
  let bestIconScore = -1

  for (const match of iconMatches) {
    const tag = match[0]
    const href = tag.match(/href=["']([^"']+)["']/i)?.[1]
    if (!href) continue

    let score = 0
    // SVGs scale losslessly
    if (/svg/i.test(tag) || /svg/i.test(href)) score += 50
    // Apple touch icon
    if (/apple-touch-icon/i.test(tag)) score += 40
    // Sizes attribute (e.g. sizes="192x192" or "32x32")
    const sizesMatch = tag.match(/sizes=["'](\d+)x\1["']/i)
    if (sizesMatch) {
      const size = parseInt(sizesMatch[1], 10)
      if (size >= 128) score += 35
      else if (size >= 64) score += 25
      else if (size >= 32) score += 15
    }
    // High-res PNGs
    if (/png/i.test(tag) || /png/i.test(href)) score += 15
    // Standard ico
    if (/shortcut/i.test(tag) || /\.ico/i.test(href)) score += 5

    if (score > bestIconScore) {
      bestIconScore = score
      bestIconHref = href
    }
  }

  if (bestIconHref) {
    const resolved = cleanUrlString(bestIconHref, baseUrl)
    if (resolved) return resolved
  }

  // 3. Structured Data: JSON-LD schema (e.g. Organization -> logo)
  const jsonLdMatches = Array.from(html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi))
  for (const match of jsonLdMatches) {
    try {
      const data = JSON.parse(match[1])
      const extractLogo = (obj: any): string | null => {
        if (!obj || typeof obj !== 'object') return null
        if (typeof obj.logo === 'string') return obj.logo
        if (typeof obj.logo?.url === 'string') return obj.logo.url
        if (Array.isArray(obj['@graph'])) {
          for (const item of obj['@graph']) {
            const found = extractLogo(item)
            if (found) return found
          }
        }
        return null
      }
      const found = extractLogo(data)
      if (found) {
        const resolved = cleanUrlString(found, baseUrl)
        if (resolved) return resolved
      }
    } catch {
      // Ignore invalid JSON-LD
    }
  }

  // 4. OpenGraph / Twitter logos or images
  const ogLogo = readMeta(html, ['og:logo'])
  if (ogLogo) {
    const resolved = cleanUrlString(ogLogo, baseUrl)
    if (resolved) return resolved
  }

  const ogImage = readMeta(html, ['og:image', 'twitter:image'])
  if (ogImage) {
    const resolved = cleanUrlString(ogImage, baseUrl)
    if (resolved) return resolved
  }

  // 5. Fallback to Google Favicon Service (128x128 high resolution CDN)
  return `https://www.google.com/s2/favicons?domain=${baseUrl.hostname}&sz=128`
}

export async function fetchSiteMetadata(input: string): Promise<SiteMetadata> {
  const url = normalizeUrl(input)
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), Number(process.env.METADATA_FETCH_TIMEOUT_MS || 8000))
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36 (BidUpBot/2.0)',
      },
      next: { revalidate: 3600 },
    })

    if (!response.ok) {
      throw new Error(`The website returned ${response.status}`)
    }

    const html = (await response.text()).slice(0, 1_000_000)
    const title =
      readMeta(html, ['og:title', 'twitter:title']) ||
      html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim() ||
      url.hostname
    const description =
      readMeta(html, ['og:description', 'description', 'twitter:description']) ||
      `Discover ${url.hostname}`
    const logoUrl = extractLogoFromHtml(html, url)

    return {
      url: url.toString(),
      domain: url.hostname.replace(/^www\./, ''),
      title,
      description,
      logoUrl,
    }
  } catch (error) {
    // If fetching the page failed or timed out, provide clean default metadata with Google favicon CDN
    return {
      url: url.toString(),
      domain: url.hostname.replace(/^www\./, ''),
      title: url.hostname.replace(/^www\./, ''),
      description: `Discover ${url.hostname.replace(/^www\./, '')}`,
      logoUrl: `https://www.google.com/s2/favicons?domain=${url.hostname}&sz=128`,
    }
  } finally {
    clearTimeout(timeout)
  }
}
