import type { CSSProperties } from "react"
import type { ThemeItem } from "@/types/winvit"
import { Eye } from "lucide-react"

interface ThemeCatalogCardProps {
  theme: ThemeItem
  appliedGuest: string
  index?: number
  hideCategoryBadge?: boolean
  onPreview: (theme: ThemeItem, preferred: "mobile" | "tablet" | "desktop") => void
  onOrder: (theme: ThemeItem) => void
}

export function ThemeCatalogCard({
  theme,
  index = 0,
  hideCategoryBadge = false,
  onPreview,
  onOrder,
}: ThemeCatalogCardProps) {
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
      data-aos-delay={(index % 4) * 50}
      className="theme-card h-full group bg-white border border-[#EAE2D9] rounded-2xl overflow-hidden shadow-[0_4px_18px_-10px_rgba(44,32,24,0.08)] hover:border-[#C89B57]/75 hover:-translate-y-1 hover:shadow-[0_20px_40px_-18px_rgba(44,32,24,0.16)] transition-all duration-300 flex flex-col"
    >
      {/* Visual Multi-Device Showcase Stage */}
      <div className="mockup-stage" style={stageStyle}>
        <div className="mockup-stage-aura" aria-hidden="true" />

        {/* Optional Category Tag (hidden inside grouped category rows) */}
        {!hideCategoryBadge && (
          <span className="absolute top-2.5 left-2.5 z-20 bg-white/90 backdrop-blur-md text-[#5B4B3F] text-[10px] font-semibold tracking-wider uppercase px-2.5 py-0.5 rounded-full border border-[#E5DDD5]/80">
            {theme.categoryName}
          </span>
        )}

        {/* Minimal New / Hemat Badge */}
        {theme.discount && (
          <span className="absolute top-2.5 right-2.5 z-20 bg-[#2C2018]/90 text-[#E5C27A] text-[9.5px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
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

      {/* Minimalist To-The-Point Card Footer */}
      <div className="p-3.5 flex flex-col flex-1 justify-between gap-3">
        <div className="space-y-1">
          <h3 className="font-serif-display text-[17px] font-bold text-[#2C2018] leading-snug truncate">
            {theme.title}
          </h3>
          <div className="flex items-baseline gap-2">
            <span className="text-[15px] font-extrabold text-[#A8763E] whitespace-nowrap">
              Rp {cleanPromo}
            </span>
            {theme.priceRegular && (
              <span className="text-[11px] font-medium text-[#9A8A7B] line-through whitespace-nowrap">
                {theme.priceRegular}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onPreview(theme, "mobile")}
            className="h-9 rounded-xl border border-[#E5DDD5] bg-[#FAF6F1]/60 text-[#2C2018] hover:border-[#2C2018] hover:bg-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-[#A8763E]" />
            Preview
          </button>
          <button
            type="button"
            onClick={() => onOrder(theme)}
            className="h-9 rounded-xl bg-[#2C2018] hover:bg-[#A8763E] text-white text-xs font-semibold inline-flex items-center justify-center transition cursor-pointer"
          >
            Pilih
          </button>
        </div>
      </div>
    </article>
  )
}
