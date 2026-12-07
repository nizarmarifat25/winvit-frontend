import { useEffect, useRef, useState } from "react"
import type { ThemeItem } from "@/types/winvit"
import type { PreviewDeviceMode } from "./ThemePreviewModal"
import { ThemeCatalogCard } from "./ThemeCatalogCard"
import { ChevronLeft, ChevronRight } from "lucide-react"

interface ThemeCategoryCarouselProps {
  id: string
  title: string
  badge?: string
  themes: ThemeItem[]
  appliedGuest: string
  onPreview: (theme: ThemeItem, preferred: PreviewDeviceMode) => void
  onOrder: (theme: ThemeItem) => void
}

export function ThemeCategoryCarousel({
  id,
  title,
  badge,
  themes,
  appliedGuest,
  onPreview,
  onOrder,
}: ThemeCategoryCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null)
  const [canLeft, setCanLeft] = useState(false)
  const [canRight, setCanRight] = useState(false)

  const syncScrollState = () => {
    const el = trackRef.current
    if (!el) return
    setCanLeft(el.scrollLeft > 8)
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8)
  }

  useEffect(() => {
    syncScrollState()
    const el = trackRef.current
    if (!el) return
    const ro = new ResizeObserver(syncScrollState)
    ro.observe(el)
    return () => ro.disconnect()
  }, [themes.length])

  const scrollByCards = (dir: -1 | 1) => {
    const el = trackRef.current
    if (!el) return
    const step = Math.max(290, Math.round(el.clientWidth * 0.78))
    el.scrollBy({ left: dir * step, behavior: "smooth" })
  }

  if (themes.length === 0) return null

  return (
    <section
      id={`cat-${id}`}
      className="scroll-mt-24 space-y-3.5"
      aria-label={`Kategori ${title}`}
    >
      {/* Clean Minimal Row Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="font-serif-display text-xl sm:text-2xl font-bold text-[#2C2018] leading-tight truncate">
            {title}
          </h2>
          {badge && (
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white border border-[#E5DDD5] text-[#A8763E] shrink-0">
              {badge}
            </span>
          )}
        </div>

        {(canLeft || canRight) && (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              aria-label={`Geser ${title} ke kiri`}
              disabled={!canLeft}
              onClick={() => scrollByCards(-1)}
              className={`w-8 h-8 rounded-full border flex items-center justify-center transition ${
                canLeft
                  ? "bg-white border-[#DDD2C6] text-[#2C2018] hover:border-[#2C2018] hover:bg-[#2C2018] hover:text-white cursor-pointer"
                  : "bg-transparent border-[#EAE2D9] text-[#C8BDB2] cursor-not-allowed"
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label={`Geser ${title} ke kanan`}
              disabled={!canRight}
              onClick={() => scrollByCards(1)}
              className={`w-8 h-8 rounded-full border flex items-center justify-center transition ${
                canRight
                  ? "bg-white border-[#DDD2C6] text-[#2C2018] hover:border-[#2C2018] hover:bg-[#2C2018] hover:text-white cursor-pointer"
                  : "bg-transparent border-[#EAE2D9] text-[#C8BDB2] cursor-not-allowed"
              }`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Horizontal Swipeable Track */}
      <div
        ref={trackRef}
        onScroll={syncScrollState}
        className="flex gap-4 overflow-x-auto scroll-smooth snap-x snap-mandatory no-scrollbar pt-1 pb-2 -mx-5 px-5 sm:mx-0 sm:px-0"
      >
        {themes.map((theme, idx) => (
          <div
            key={theme.id}
            className="shrink-0 snap-start w-[76vw] max-w-[292px] sm:w-[276px] lg:w-[290px]"
          >
            <ThemeCatalogCard
              theme={theme}
              index={idx}
              hideCategoryBadge
              appliedGuest={appliedGuest}
              onPreview={onPreview}
              onOrder={onOrder}
            />
          </div>
        ))}
      </div>
    </section>
  )
}
