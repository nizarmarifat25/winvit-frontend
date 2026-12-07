/**
 * Helpers for normalizing Instagram @username inputs <-> full Instagram URLs
 * for groom_social_link and bride_social_link.
 */

export function extractInstagramHandle(raw?: string | null): string {
  if (!raw) return ""
  const trimmed = raw.trim()
  if (!trimmed) return ""

  // If it's a full Instagram URL, pull out the first path segment
  const igMatch = trimmed.match(
    /(?:https?:\/\/)?(?:www\.)?(?:instagram\.com|instagr\.am)\/([^/?#]+)/i
  )
  if (igMatch && igMatch[1]) {
    return igMatch[1].replace(/^@+/, "").trim()
  }

  // If it's another non-IG URL, return empty handle or strip protocol?
  // Keep raw without leading @ if user typed @username or username directly.
  return trimmed.replace(/^@+/, "").replace(/\s+/g, "")
}

export function formatInstagramDisplay(raw?: string | null): string {
  const handle = extractInstagramHandle(raw)
  return handle ? `@${handle}` : ""
}

export function buildInstagramSocialUrl(raw?: string | null): string | null {
  if (!raw) return null
  const trimmed = raw.trim()
  if (!trimmed) return null

  // If already an explicit http(s) URL, normalize IG or keep as-is
  if (/^https?:\/\//i.test(trimmed)) {
    const igMatch = trimmed.match(
      /^https?:\/\/(?:www\.)?(?:instagram\.com|instagr\.am)\/([^/?#]+)/i
    )
    if (igMatch && igMatch[1]) {
      const cleanHandle = igMatch[1].replace(/^@+/, "").trim()
      return cleanHandle ? `https://instagram.com/${cleanHandle}` : null
    }
    return trimmed
  }

  const handle = extractInstagramHandle(trimmed)
  if (!handle) return null
  return `https://instagram.com/${handle}`
}

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function isValidUuid(value?: string | null): boolean {
  return Boolean(value && UUID_REGEX.test(value.trim()))
}
