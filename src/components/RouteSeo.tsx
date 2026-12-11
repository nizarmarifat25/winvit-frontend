import { useEffect } from "react"
import { useLocation } from "react-router-dom"

const SITE_ORIGIN = "https://invitaa.id"

interface SeoConfig {
  title: string
  description: string
  canonicalPath: string
  noindex?: boolean
}

function resolveRouteSeo(pathname: string, search: string): SeoConfig {
  if (pathname === "/") {
    return {
      title: "Invitaa — Web Undangan Pernikahan Digital Mulai Rp 40.000",
      description:
        "Buat web undangan pernikahan digital eksklusif di Invitaa mulai Rp 40.000. Tersedia tema Adat Nusantara, Luxury, Editorial, hingga tema Tanpa Foto (Ilustrasi 3D).",
      canonicalPath: "/",
    }
  }

  if (pathname === "/tema") {
    const params = new URLSearchParams(search)
    if (params.get("tier") === "basic") {
      return {
        title: "Tema Undangan Digital Tanpa Foto Mulai Rp 40.000 — Invitaa",
        description:
          "Pilihan tema undangan pernikahan digital tanpa foto (ilustrasi 3D) mulai Rp 40.000. Ada Adat Jawa, Aesan Palembang, Hijab, hingga Formal & Outdoor.",
        canonicalPath: "/tema?tier=basic",
      }
    }
    return {
      title: "Katalog Tema Undangan Pernikahan Digital — Invitaa",
      description:
        "Jelajahi koleksi tema web undangan pernikahan digital Eksklusif & Basic Tanpa Foto di Invitaa. Live preview langsung di HP, Tablet, dan Desktop.",
      canonicalPath: "/tema",
    }
  }

  if (pathname === "/daftar") {
    return {
      title: "Pesan Undangan Pernikahan Digital — Invitaa",
      description:
        "Pesan web undangan pernikahan digital Invitaa sekarang. Proses cepat, pembayaran QRIS otomatis, dan dashboard edit mudah kapan saja.",
      canonicalPath: "/daftar",
    }
  }

  if (pathname.startsWith("/u/")) {
    const slug = pathname.replace(/^\/u\//, "").replace(/\/$/, "")
    const pretty = slug
      ? slug
          .split("-")
          .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
          .join(" & ")
      : "Undangan Pernikahan"
    return {
      title: `Undangan Pernikahan ${pretty} — Invitaa`,
      description: `Undangan pernikahan digital ${pretty}. Buka untuk melihat detail acara, lokasi Google Maps, dan kirim ucapan doa restu.`,
      canonicalPath: pathname,
    }
  }

  // Private / transactional / auth routes should not be indexed by Google
  return {
    title: "Invitaa — Dashboard & Akun",
    description: "Kelola undangan pernikahan digital Anda di Invitaa.",
    canonicalPath: pathname,
    noindex: true,
  }
}

function upsertMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement("meta")
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute("content", content)
}

function upsertCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!el) {
    el = document.createElement("link")
    el.setAttribute("rel", "canonical")
    document.head.appendChild(el)
  }
  el.setAttribute("href", href)
}

export function RouteSeo() {
  const { pathname, search } = useLocation()

  useEffect(() => {
    const cfg = resolveRouteSeo(pathname, search)
    const canonicalUrl = `${SITE_ORIGIN}${cfg.canonicalPath}`

    document.title = cfg.title
    upsertMeta("name", "description", cfg.description)
    upsertMeta(
      "name",
      "robots",
      cfg.noindex ? "noindex, nofollow" : "index, follow"
    )
    upsertMeta("property", "og:title", cfg.title)
    upsertMeta("property", "og:description", cfg.description)
    upsertMeta("property", "og:url", canonicalUrl)
    upsertMeta("name", "twitter:title", cfg.title)
    upsertMeta("name", "twitter:description", cfg.description)
    upsertCanonical(canonicalUrl)
  }, [pathname, search])

  return null
}
