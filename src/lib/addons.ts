export const ORDER_ADD_ONS = [
  {
    id: "full_service",
    label: "Terima Beres",
    description:
      "Tim kami bantu input seluruh data & setup undangan kamu sampai siap sebar.",
    price: 20000,
    requiresPhotoTheme: false,
  },
  {
    id: "extra_photo",
    label: "Tambah 5 Foto Galeri",
    description:
      "Tambahan 5 slot foto ekstra untuk ditampilkan di galeri undangan.",
    price: 10000,
    requiresPhotoTheme: true,
  },
] as const

export type OrderAddOnId = (typeof ORDER_ADD_ONS)[number]["id"]

const ADD_ON_LABEL_MAP: Record<string, string> = {
  full_service: "Terima Beres (+Rp 20.000)",
  extra_photo: "Tambah 5 Foto Galeri (+Rp 10.000)",
}

/**
 * Convert comma-separated BE add_ons codes (e.g. "full_service,extra_photo")
 * into human-readable labels for UI display. Preserves unknown/legacy strings.
 */
export function formatOrderAddOnList(raw?: string | null): string[] {
  if (!raw || typeof raw !== "string") return []
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => ADD_ON_LABEL_MAP[part.toLowerCase()] || part)
}
