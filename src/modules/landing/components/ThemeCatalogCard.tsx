import { useState } from "react"
import type { ThemeItem } from "@/types/winvit"
import {
  ExternalLink,
  Eye,
  Laptop,
  Smartphone,
  Tablet,
} from "lucide-react"

export type CardDeviceMode = "trio" | "tablet" | "desktop"

interface ThemeCatalogCardProps {
  theme: ThemeItem
  appliedGuest: string
  index?: number
  onPreview: (theme: ThemeItem, preferred: "mobile" | "tablet" | "desktop") => void
  onOrder: (theme: ThemeItem) => void
}

export function ThemeCatalogCard({
  theme,
  appliedGuest,
  index = 0,
  onPreview,
  onOrder,
}: ThemeCatalogCardProps) {
  const [activeDev, setActiveDev] = useState<CardDeviceMode>("trio")

  const targetUrl = `${theme.path}?to=${encodeURIComponent(appliedGuest)}`
  const thumbMobile =
    theme.thumbMobile || `/asset/img/thumbnails/${theme.id}/mobile.jpg`
  const thumbMobile2 =
    theme.thumbMobile || `/asset/img/thumbnails/${theme.id}/mobile-2.jpg`
  const thumbMobile3 =
    theme.thumbMobile || `/asset/img/thumbnails/${theme.id}/mobile-3.jpg`
  const thumbTablet =
    theme.thumbTablet || `/asset/img/thumbnails/${theme.id}/tablet.jpg`
  const thumbDesktop =
    theme.thumbDesktop || `/asset/img/thumbnails/${theme.id}/desktop.jpg`
  const cleanPromo = theme.pricePromo.replace(/[^0-9.]/g, "").trim()

  const preferredPreviewDevice =
    activeDev === "desktop"
      ? "desktop"
      : activeDev === "tablet"
        ? "tablet"
        : "mobile"

  return (
    <article
      data-aos="fade-up"
      data-aos-delay={(index % 4) * 60}
      className="theme-card group bg-white border border-[#E5DDD5] rounded-2xl overflow-hidden shadow-[0_6px_24px_-12px_rgba(44,32,24,0.08)] hover:border-[#C89B57]/75 hover:-translate-y-1.5 hover:shadow-[0_24px_48px_-20px_rgba(44,32,24,0.16)] transition-all duration-300 flex flex-col"
    >
      {/* Visual Device Showcase Stage */}
      <div className="mockup-stage">
        {/* Top Left Category Tag */}
        <span className="absolute top-3.5 left-3.5 z-15 bg-white/90 backdrop-blur-md text-[#5B4B3F] text-[10px] font-semibold tracking-wider uppercase px-2.5 py-1 rounded-full border border-[#E5DDD5]">
          {theme.categoryName}
        </span>

        {/* Top Right New / Discount Pill */}
        {theme.discount && (
          <span className="absolute top-3.5 right-3.5 z-15 bg-[#2C2018] text-[#E5C27A] text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-xs">
            {theme.discount}
          </span>
        )}

        {/* Clickable Mockup Viewport -> opens Preview */}
        <div
          role="button"
          tabIndex={0}
          aria-label={`Preview tema ${theme.title}`}
          onClick={() => onPreview(theme, preferredPreviewDevice)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              onPreview(theme, preferredPreviewDevice)
            }
          }}
          className="w-full h-full relative flex items-center justify-center cursor-pointer focus:outline-none"
        >
          {activeDev === "trio" && (
            <div className="w-full h-full flex items-center justify-center pb-4">
              <div className="phone-frame phone-trio phone-left">
                <div className="phone-island" />
                <div className="phone-screen">
                  <img
                    src={thumbMobile}
                    onError={(e) => {
                      e.currentTarget.onerror = null
                      e.currentTarget.src = theme.thumb
                    }}
                    alt={`${theme.title} HP 1`}
                    loading="lazy"
                  />
                </div>
                <div className="phone-glare" />
                <div className="phone-home-bar" />
              </div>
              <div className="phone-frame phone-trio phone-center">
                <div className="phone-island" />
                <div className="phone-screen">
                  <img
                    src={thumbMobile2}
                    onError={(e) => {
                      e.currentTarget.onerror = null
                      e.currentTarget.src = theme.thumb2 || theme.thumb
                    }}
                    alt={`${theme.title} HP 2`}
                    loading="lazy"
                  />
                </div>
                <div className="phone-glare" />
                <div className="phone-home-bar" />
              </div>
              <div className="phone-frame phone-trio phone-right">
                <div className="phone-island" />
                <div className="phone-screen">
                  <img
                    src={thumbMobile3}
                    onError={(e) => {
                      e.currentTarget.onerror = null
                      e.currentTarget.src = theme.thumb3 || theme.thumb
                    }}
                    alt={`${theme.title} HP 3`}
                    loading="lazy"
                  />
                </div>
                <div className="phone-glare" />
                <div className="phone-home-bar" />
              </div>
            </div>
          )}

          {activeDev === "tablet" && (
            <div className="tablet-frame mb-3">
              <div className="tablet-cam" />
              <div className="tablet-screen">
                <img
                  src={thumbTablet}
                  onError={(e) => {
                    e.currentTarget.onerror = null
                    e.currentTarget.src = theme.thumb
                  }}
                  alt={`${theme.title} Tablet`}
                  loading="lazy"
                />
              </div>
              <div className="tablet-glare" />
            </div>
          )}

          {activeDev === "desktop" && (
            <div className="laptop-frame mb-3">
              <div className="laptop-lid">
                <div className="laptop-notch" />
                <div className="laptop-screen">
                  <img
                    src={thumbDesktop}
                    onError={(e) => {
                      e.currentTarget.onerror = null
                      e.currentTarget.src = theme.thumb
                    }}
                    alt={`${theme.title} Desktop`}
                    loading="lazy"
                  />
                </div>
                <div className="laptop-glare" />
              </div>
              <div className="laptop-base">
                <div className="laptop-groove" />
              </div>
            </div>
          )}
        </div>

        {/* Floating Bottom Controls: Device Switcher + New Tab Link */}
        <div className="absolute bottom-3 inset-x-3.5 z-18 flex items-center justify-between pointer-events-none">
          <div className="w-8" />
          <div className="pointer-events-auto inline-flex gap-1 p-1 bg-white/92 backdrop-blur-md rounded-full border border-[#E5DDD5] shadow-xs">
            {(
              [
                { id: "trio" as const, title: "Tampilan HP", Icon: Smartphone },
                { id: "tablet" as const, title: "Tampilan Tablet", Icon: Tablet },
                { id: "desktop" as const, title: "Tampilan Laptop", Icon: Laptop },
              ] as const
            ).map(({ id, title, Icon }) => (
              <button
                key={id}
                type="button"
                title={title}
                onClick={(e) => {
                  e.stopPropagation()
                  setActiveDev(id)
                }}
                className={`w-7 h-6 rounded-full inline-flex items-center justify-center transition cursor-pointer ${
                  activeDev === id
                    ? "bg-[#2C2018] text-[#E5C27A]"
                    : "text-[#8C7868] hover:text-[#2C2018]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>

          <a
            href={targetUrl}
            target="_blank"
            rel="noreferrer"
            title="Buka Demo di Tab Baru"
            onClick={(e) => e.stopPropagation()}
            className="pointer-events-auto w-8 h-8 rounded-full bg-white/92 border border-[#E5DDD5] text-[#6B5B4E] hover:bg-[#2C2018] hover:text-[#E5C27A] hover:border-[#2C2018] grid place-items-center shadow-xs transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Clean Editorial Card Body */}
      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-serif-display text-lg font-bold text-[#2C2018] leading-snug truncate">
            {theme.title}
          </h3>
          {theme.palette && theme.palette.length > 0 && (
            <div className="flex items-center -space-x-1 shrink-0" aria-hidden="true">
              {theme.palette.slice(0, 3).map((hex, i) => (
                <span
                  key={`${theme.id}-pal-${i}`}
                  style={{ backgroundColor: hex }}
                  className="w-3 h-3 rounded-full ring-2 ring-white border border-black/10"
                />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2.5 pt-2.5 border-t border-[#F0E8DE]">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-extrabold text-[#2C2018]">
              Rp {cleanPromo}
            </span>
            <span className="text-[11px] font-medium text-[#9A8A7B] line-through">
              {theme.priceRegular}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onPreview(theme, preferredPreviewDevice)}
              className="h-9 rounded-xl border border-[#DFD3C6] bg-[#FAF6F1]/70 text-[#2C2018] hover:border-[#2C2018] hover:bg-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-[#A8763E]" />
              Preview
            </button>
            <button
              type="button"
              onClick={() => onOrder(theme)}
              className="h-9 rounded-xl bg-[#2C2018] hover:bg-[#A8763E] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              Pilih Tema
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}
