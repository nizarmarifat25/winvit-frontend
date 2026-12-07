import { useEffect, useState } from "react"
import { checkInvitationSlugApi, getAccessToken } from "@/lib/api"

export type SlugCheckStatus =
  | "idle"
  | "checking"
  | "available"
  | "taken"
  | "error"

export interface SlugAvailabilityState {
  status: SlugCheckStatus
  checkedSlug: string
  message: string
}

export function sanitizeSlugInput(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+/, "")
}

export function finalizeSlug(raw: string): string {
  return sanitizeSlugInput(raw).replace(/-+$/, "")
}

export function useSlugAvailability(
  slug: string,
  options?: {
    excludeId?: string | null
    enabled?: boolean
    debounceMs?: number
  }
): SlugAvailabilityState {
  const enabled = options?.enabled !== false
  const excludeId = options?.excludeId ?? null
  const debounceMs = options?.debounceMs ?? 450

  const normalized = finalizeSlug(slug)
  const [state, setState] = useState<SlugAvailabilityState>({
    status: "idle",
    checkedSlug: "",
    message: "",
  })

  useEffect(() => {
    if (!enabled || !normalized || !getAccessToken()) {
      setState({ status: "idle", checkedSlug: "", message: "" })
      return
    }

    let cancelled = false
    setState({
      status: "checking",
      checkedSlug: normalized,
      message: "Mengecek ketersediaan slug...",
    })

    const timer = window.setTimeout(async () => {
      try {
        const res = await checkInvitationSlugApi(normalized, excludeId)
        if (cancelled) return
        if (res?.available) {
          setState({
            status: "available",
            checkedSlug: normalized,
            message: "Slug tersedia dan bisa digunakan.",
          })
        } else {
          setState({
            status: "taken",
            checkedSlug: normalized,
            message: "Slug sudah digunakan undangan lain, silakan pilih yang lain.",
          })
        }
      } catch (err: any) {
        if (cancelled) return
        setState({
          status: "error",
          checkedSlug: normalized,
          message: err?.message || "Gagal mengecek ketersediaan slug.",
        })
      }
    }, debounceMs)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [normalized, excludeId, enabled, debounceMs])

  return state
}
