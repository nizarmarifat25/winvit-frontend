import type { CSSProperties } from "react"
import type { ThemeItem } from "@/types/winvit"
import { ExternalLink, Eye } from "lucide-react"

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
  const targetUrl = `${theme.path}?to=${encodeURIComponent(appliedGuest)}`
  const thumbDesktop =
    theme.thumbDesktop || `/asset/img/thumbnails/${theme.id}/desktop.jpg`
  const thumbTablet =
    theme.thumbTablet || `/asset/img/thumbnails/${theme.id}/tablet.jpg`
  const thumbMobile =
    theme.thumbMobile || `/asset/img/thumbnails/${theme.id}/mobile.jpg`
  const cleanPromo = theme.pricePromo.replace(/[^0-9.]/g, "").trim()

  const stageStyle = {
    "--stage-accent-1": theme.palette?.[1] || "#C89B57",
    "--stage-accent-2": theme.palette?.[2] || theme.palette?.[0] || "#E5C27A",
  } as CSSProperties

  return (
    <article
      data-aos="fade-up"
      data-aos-delay={(index % 4) * 60}
      className="theme-card group bg-white border border-[#E5DDD5] rounded-2xl overflow-hidden shadow-[0_6px_24px_-12px_rgba(44,32,24,0.08)] hover:border-[#C89B57]/75 hover:-translate-y-1.5 hover:shadow-[0_24px_48px_-20px_rgba(44,32,24,0.16)] transition-all duration-300 flex flex-col"
    >
      {/* Visual Multi-Device Showcase Stage (Fluid Asymmetric 3D Cascade) */}
      <div className="mockup-stage" style={stageStyle}>
        <div className="mockup-stage-aura" aria-hidden="true" />

        {/* Top Left Category Tag */}
        <span className="absolute top-3 left-3 z-20 bg-white/92 backdrop-blur-md text-[#5B4B3F] text-[10px] font-semibold tracking-wider uppercase px-2.5 py-1 rounded-full border border-[#E5DDD5]/90">
          {theme.categoryName}
        </span>

        {/* Top Right New / Discount Pill */}
        {theme.discount && (
          <span className="absolute top-3 right-3 z-20 bg-[#2C2018] text-[#E5C27A] text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-xs">
            {theme.discount}
          </span>
        )}

        {/* Clickable Multi-Device Studio Diorama -> opens Preview */}
        <div
          role="button"
          tabIndex={0}
          aria-label={`Preview tema ${theme.title}`}
          onClick={() => onPreview(theme, "mobile")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              onPreview(theme, "mobile")
            }
          }}
          className="w-full h-full relative flex items-center justify-center cursor-pointer focus:outline-none"
        >
          <div className="device-ensemble">
            <div className="ensemble-shadow" aria-hidden="true" />

            {/* Back-Left Elevated Anchor: Desktop / MacBook Pro */}
            <button
              type="button"
              title="Preview Tampilan Desktop"
              aria-label={`Preview ${theme.title} versi Desktop`}
              onClick={(e) => {
                e.stopPropagation()
                onPreview(theme, "desktop")
              }}
              className="ensemble-laptop laptop-frame cursor-pointer"
            >
              <div className="laptop-lid">
                <div className="laptop-bezel">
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
              </div>
              <div className="laptop-base">
                <div className="laptop-groove" />
              </div>
            </button>

            {/* Mid-Right Angled Layer: Tablet / iPad Pro */}
            <button
              type="button"
              title="Preview Tampilan Tablet"
              aria-label={`Preview ${theme.title} versi Tablet`}
              onClick={(e) => {
                e.stopPropagation()
                onPreview(theme, "tablet")
              }}
              className="ensemble-tablet tablet-frame cursor-pointer"
            >
              <div className="tablet-bezel">
                <div className="tablet-cam" />
                <div className="tablet-screen">
                  <img
                    src={thumbTablet}
                    onError={(e) => {
                      e.currentTarget.onerror = null
                      e.currentTarget.src = theme.thumb2 || theme.thumb
                    }}
                    alt={`${theme.title} Tablet`}
                    loading="lazy"
                  />
                </div>
                <div className="tablet-glare" />
                <div className="tablet-home-bar" />
              </div>
            </button>

            {/* Foreground Focal Layer: Mobile / iPhone 17 Pro */}
            <button
              type="button"
              title="Preview Tampilan Mobile"
              aria-label={`Preview ${theme.title} versi Mobile`}
              onClick={(e) => {
                e.stopPropagation()
                onPreview(theme, "mobile")
              }}
              className="ensemble-phone phone-frame cursor-pointer"
            >
              <div className="phone-bezel">
                <div className="phone-island" />
                <div className="phone-screen">
                  <img
                    src={thumbMobile}
                    onError={(e) => {
                      e.currentTarget.onerror = null
                      e.currentTarget.src = theme.thumb3 || theme.thumb
                    }}
                    alt={`${theme.title} Mobile`}
                    loading="lazy"
                  />
                </div>
                <div className="phone-glare" />
                <div className="phone-home-bar" />
              </div>
            </button>
          </div>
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
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-baseline gap-1.5 min-w-0">
              <span className="text-[15px] xl:text-base font-extrabold text-[#2C2018] whitespace-nowrap">
                Rp {cleanPromo}
              </span>
              <span className="text-[10.5px] xl:text-[11px] font-medium text-[#9A8A7B] line-through whitespace-nowrap">
                {theme.priceRegular}
              </span>
            </div>

            <a
              href={targetUrl}
              target="_blank"
              rel="noreferrer"
              title="Buka Demo di Tab Baru"
              aria-label={`Buka demo ${theme.title} di tab baru`}
              onClick={(e) => e.stopPropagation()}
              className="w-7 h-7 rounded-full shrink-0 bg-[#FAF6F1] border border-[#E5DDD5] text-[#6B5B4E] hover:bg-[#2C2018] hover:text-[#E5C27A] hover:border-[#2C2018] grid place-items-center transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onPreview(theme, "mobile")}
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
