import type { PlaceOrderResponse } from "@/lib/api"

const PENDING_ORDER_KEY = "invitaa_pending_order"
const MAX_FALLBACK_AGE_MS = 24 * 60 * 60 * 1000 // 24 hours fallback if expires_at is missing

export interface StoredPendingOrder {
  order: PlaceOrderResponse
  themeName: string
  savedAt: number
}

export function normalizeIsoTimestamp(iso?: string | null): string | null {
  if (!iso) return null
  return iso.replace(/(\.\d{3})\d+/, "$1")
}

export function isOrderExpired(order: PlaceOrderResponse, savedAt: number): boolean {
  const normalized = normalizeIsoTimestamp(order.payment?.expires_at)
  if (normalized) {
    const expiryMs = new Date(normalized).getTime()
    if (!Number.isNaN(expiryMs)) {
      return Date.now() >= expiryMs
    }
  }
  return Date.now() - savedAt > MAX_FALLBACK_AGE_MS
}

export function savePendingOrder(order: PlaceOrderResponse, themeName: string) {
  try {
    const payload: StoredPendingOrder = {
      order,
      themeName,
      savedAt: Date.now(),
    }
    localStorage.setItem(PENDING_ORDER_KEY, JSON.stringify(payload))
  } catch {
    // ignore storage quota / private mode errors
  }
}

export function loadPendingOrder(): StoredPendingOrder | null {
  try {
    const raw = localStorage.getItem(PENDING_ORDER_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredPendingOrder
    if (!parsed?.order?.id) {
      localStorage.removeItem(PENDING_ORDER_KEY)
      return null
    }
    if (isOrderExpired(parsed.order, parsed.savedAt || 0)) {
      localStorage.removeItem(PENDING_ORDER_KEY)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function clearPendingOrder() {
  try {
    localStorage.removeItem(PENDING_ORDER_KEY)
  } catch {
    // ignore
  }
}
