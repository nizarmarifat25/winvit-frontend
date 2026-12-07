import { useState, useEffect, useMemo } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import AOS from "aos"
import "aos/dist/aos.css"
import { useWinvit } from "@/context/WinvitContext"
import type { ThemeItem } from "@/types/winvit"
import { BrandLogo } from "@/components/BrandLogo"
import { Button } from "@/components/ui/button"
import { ThemeCategoryCarousel } from "./components/ThemeCategoryCarousel"
import {
  ThemePreviewModal,
  type PreviewDeviceMode,
} from "./components/ThemePreviewModal"
import {
  ArrowLeft,
  CheckCircle2,
  Crown,
  LayoutDashboard,
  LogIn,
  Search,
  Tag,
  UserCheck,
  Users,
  X,
} from "lucide-react"
import { getAuthUser, type AuthUser } from "@/lib/api"

type TierTab = "premium" | "basic"

const CATEGORY_ROWS = [
  { id: "editorial", label: "Editorial & Paper" },
  { id: "adat", label: "Adat Nusantara" },
  { id: "luxury", label: "Dark & Luxury" },
  { id: "nature", label: "Tropical & Boho" },
] as const

function isBasicTheme(t: ThemeItem): boolean {
  if (t.photoMode === "without_photo") return true
  if (typeof t.priceNumber === "number" && t.priceNumber <= 45000) return true
  const numericPromo = Number((t.pricePromo || "").replace(/[^0-9]/g, ""))
  if (numericPromo > 0 && numericPromo <= 45000) return true
  if ((t.categoryName || "").toLowerCase().includes("tanpa foto")) return true
  const lowerTag = (t.tag || "").toLowerCase()
  if (lowerTag.includes("tanpa foto") || lowerTag.includes("basic")) return true
  return false
}

export default function ThemesCatalogPage() {
  const { themes } = useWinvit()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const [authUser] = useState<AuthUser | null>(() => getAuthUser())
  const [scrolled, setScrolled] = useState(false)

  const [tierTab, setTierTab] = useState<TierTab>(() =>
    searchParams.get("tier") === "basic" ? "basic" : "premium"
  )
  const [themeSearch, setThemeSearch] = useState(
    () => searchParams.get("q") || ""
  )
  const [guestInput, setGuestInput] = useState("Bapak Reza & Partner")
  const [appliedGuest, setAppliedGuest] = useState("Bapak Reza & Partner")

  const [previewTheme, setPreviewTheme] = useState<ThemeItem | null>(null)
  const [previewDevice, setPreviewDevice] = useState<PreviewDeviceMode>("mobile")
  const [toastMsg, setToastMsg] = useState<string | null>(null)

  const triggerToast = (msg: string) => {
    setToastMsg(msg)
    window.setTimeout(() => setToastMsg(null), 2600)
  }

  useEffect(() => {
    AOS.init({
      duration: 550,
      easing: "ease-out-cubic",
      once: true,
      offset: 30,
    })
    const onScroll = () => setScrolled(window.scrollY > 14)
    window.addEventListener("scroll", onScroll, { passive: true })

    const targetCat = searchParams.get("category")
    if (targetCat && targetCat !== "all") {
      window.setTimeout(() => {
        const el = document.getElementById(`cat-${targetCat}`)
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" })
      }, 150)
    } else {
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior })
    }

    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const matchesSearch = (t: ThemeItem, query: string) => {
    if (!query) return true
    return (
      t.title.toLowerCase().includes(query) ||
      t.tagline.toLowerCase().includes(query) ||
      t.categoryName.toLowerCase().includes(query) ||
      (t.tag || "").toLowerCase().includes(query) ||
      (t.tags || []).some((tag) => tag.toLowerCase().includes(query))
    )
  }

  const { premiumThemes, basicThemes } = useMemo(() => {
    const q = themeSearch.trim().toLowerCase()
    const premium: ThemeItem[] = []
    const basic: ThemeItem[] = []
    for (const t of themes) {
      if (!matchesSearch(t, q)) continue
      if (isBasicTheme(t)) basic.push(t)
      else premium.push(t)
    }
    return { premiumThemes: premium, basicThemes: basic }
  }, [themes, themeSearch])

  const activeList = tierTab === "premium" ? premiumThemes : basicThemes
  const otherTabCount =
    tierTab === "premium" ? basicThemes.length : premiumThemes.length

  const groupedPremiumRows = useMemo(() => {
    return CATEGORY_ROWS.map((row) => ({
      ...row,
      items: premiumThemes.filter((t) => t.category === row.id),
    })).filter((row) => row.items.length > 0)
  }, [premiumThemes])

  useEffect(() => {
    const timer = window.setTimeout(() => AOS.refresh(), 60)
    return () => window.clearTimeout(timer)
  }, [tierTab, activeList.length, themeSearch])

  const handleSelectTier = (nextTier: TierTab) => {
    setTierTab(nextTier)
    const next = new URLSearchParams(searchParams)
    if (nextTier === "premium") next.delete("tier")
    else next.set("tier", "basic")
    setSearchParams(next, { replace: true })
  }

  const handleOpenOrder = (theme?: ThemeItem) => {
    const targetId =
      theme?.backendId || theme?.id || themes[0]?.backendId || themes[0]?.id
    navigate("/daftar", { state: { themeId: targetId } })
  }

  const handleOpenPreview = (
    theme: ThemeItem,
    preferred: PreviewDeviceMode = "mobile"
  ) => {
    setPreviewDevice(preferred)
    setPreviewTheme(theme)
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F1] text-[#2C2018]">
      {/* Sticky Minimal Brand Header */}
      <header
        className={`sticky top-0 z-40 w-full transition-all duration-300 ${
          scrolled
            ? "bg-[#FAF6F1]/95 backdrop-blur-xl border-b border-[#E5DDD5] shadow-[0_6px_24px_rgba(44,32,24,0.05)]"
            : "bg-[#FAF6F1]/85 backdrop-blur-md border-b border-[#E5DDD5]/60"
        }`}
      >
        <div className="max-w-[1320px] mx-auto px-5 sm:px-6 h-[68px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              aria-label="Invitaa.id Beranda"
              className="inline-flex shrink-0 transition-opacity hover:opacity-85"
            >
              <BrandLogo variant="light" className="h-8 sm:h-9 w-auto" />
            </Link>
            <span className="hidden sm:inline-block h-5 w-px bg-[#E5DDD5]" />
            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B5B4E] hover:text-[#2C2018] transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Beranda
            </Link>
          </div>

          <div className="flex items-center gap-2">
            {authUser ? (
              <Button
                variant="outline"
                size="sm"
                className="border-[#E5DDD5] bg-white text-[#2C2018] hover:border-[#C89B57] hover:bg-[#FAF6F1] hidden sm:inline-flex"
                asChild
              >
                <Link to={authUser.role === "admin" ? "/admin" : "/customer"}>
                  <LayoutDashboard className="w-3.5 h-3.5 text-[#A8763E]" />
                  Dashboard
                </Link>
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="border-[#E5DDD5] bg-white text-[#2C2018] hover:border-[#2C2018] hidden sm:inline-flex"
                asChild
              >
                <Link to="/login">
                  <LogIn className="w-3.5 h-3.5 text-[#A8763E]" />
                  Masuk
                </Link>
              </Button>
            )}
            <Button
              variant="gold"
              size="sm"
              className="px-4"
              onClick={() => handleOpenOrder(activeList[0] || themes[0])}
            >
              <UserCheck className="w-3.5 h-3.5" />
              Pesan
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-[1320px] mx-auto px-5 sm:px-6 w-full flex-1 py-8 sm:py-10">
        {/* Mobile Back Link */}
        <Link
          to="/"
          className="sm:hidden mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B5B4E] hover:text-[#2C2018]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Beranda
        </Link>

        {/* Clean Title + Inline 2-Tab Switcher */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <h1 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#2C2018] leading-tight">
            Katalog{" "}
            <em className="text-[#A8763E] italic font-semibold">Tema</em>
          </h1>

          {/* Sleek 2-Tab Segmented Switcher */}
          <div
            role="tablist"
            aria-label="Pilih paket tema"
            className="inline-grid grid-cols-2 p-1 rounded-full bg-white border border-[#E5DDD5] shadow-2xs w-full sm:w-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tierTab === "premium"}
              onClick={() => handleSelectTier("premium")}
              className={`px-5 sm:px-6 py-2 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer ${
                tierTab === "premium"
                  ? "bg-[#2C2018] text-white shadow-xs"
                  : "text-[#6B5B4E] hover:text-[#2C2018]"
              }`}
            >
              <Crown
                className={`w-3.5 h-3.5 ${
                  tierTab === "premium" ? "text-[#E5C27A]" : "text-[#A8763E]"
                }`}
              />
              <span>Eksklusif</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tierTab === "basic"}
              onClick={() => handleSelectTier("basic")}
              className={`px-5 sm:px-6 py-2 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer ${
                tierTab === "basic"
                  ? "bg-[#2C2018] text-white shadow-xs"
                  : "text-[#6B5B4E] hover:text-[#2C2018]"
              }`}
            >
              <Tag
                className={`w-3.5 h-3.5 ${
                  tierTab === "basic" ? "text-[#E5C27A]" : "text-[#A8763E]"
                }`}
              />
              <span>Basic</span>
            </button>
          </div>
        </div>

        {/* Compact Search + Guest Name Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 mb-8">
          <div className="lg:col-span-5 relative flex items-center">
            <Search className="w-4 h-4 text-[#8C7868] absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={themeSearch}
              onChange={(e) => setThemeSearch(e.target.value)}
              placeholder="Cari nama tema..."
              className="w-full h-10 pl-10 pr-9 rounded-xl bg-white border border-[#E5DDD5] text-xs sm:text-sm text-[#2C2018] placeholder:text-[#9A8A7B] outline-none focus:border-[#C89B57]"
            />
            {themeSearch && (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => setThemeSearch("")}
                className="absolute right-2.5 p-1 rounded-full text-[#8C7868] hover:text-[#2C2018] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              const v = guestInput.trim() || "Bapak / Ibu / Saudara/i"
              setAppliedGuest(v)
              triggerToast(`Nama tamu: "${v}"`)
            }}
            className="lg:col-span-7 flex items-center gap-2"
          >
            <div className="flex-1 flex items-center gap-2 h-10 px-3.5 rounded-xl bg-white border border-[#E5DDD5]">
              <Users className="w-4 h-4 text-[#A8763E] shrink-0" />
              <input
                type="text"
                value={guestInput}
                onChange={(e) => setGuestInput(e.target.value)}
                placeholder="Simulasi nama tamu..."
                className="w-full text-xs sm:text-sm font-medium text-[#2C2018] outline-none bg-transparent"
              />
            </div>
            <Button
              type="submit"
              variant="outline"
              size="sm"
              className="h-10 px-4 rounded-xl border-[#DDD2C6] bg-white text-[#2C2018] hover:border-[#2C2018] hover:bg-[#2C2018] hover:text-white shrink-0"
            >
              Terapkan
            </Button>
          </form>
        </div>

        {/* Empty State */}
        {activeList.length === 0 ? (
          <div className="py-14 px-4 text-center rounded-2xl bg-white border border-dashed border-[#E5DDD5] space-y-3">
            <p className="text-sm font-bold text-[#2C2018]">
              Tema tidak ditemukan
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {otherTabCount > 0 && (
                <Button
                  type="button"
                  variant="gold"
                  size="sm"
                  className="rounded-xl"
                  onClick={() =>
                    handleSelectTier(tierTab === "premium" ? "basic" : "premium")
                  }
                >
                  Lihat di {tierTab === "premium" ? "Basic" : "Eksklusif"}
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-xl border-[#E5DDD5]"
                onClick={() => setThemeSearch("")}
              >
                Reset
              </Button>
            </div>
          </div>
        ) : tierTab === "premium" ? (
          /* PREMIUM TAB: Clean Horizontal Rows by Category */
          <div className="space-y-9">
            {groupedPremiumRows.map((row) => (
              <ThemeCategoryCarousel
                key={row.id}
                id={row.id}
                title={row.label}
                themes={row.items}
                appliedGuest={appliedGuest}
                onPreview={handleOpenPreview}
                onOrder={handleOpenOrder}
              />
            ))}
          </div>
        ) : (
          /* BASIC TAB (Rp 40.000 · Tanpa Foto): Straight to the Cards */
          <div className="space-y-9">
            <ThemeCategoryCarousel
              id="basic-tanpa-foto"
              title="Basic · Tanpa Foto"
              badge="Rp 40.000"
              themes={basicThemes}
              appliedGuest={appliedGuest}
              onPreview={handleOpenPreview}
              onOrder={handleOpenOrder}
            />
          </div>
        )}
      </main>

      {/* Live Preview Modal */}
      <ThemePreviewModal
        theme={previewTheme}
        appliedGuest={appliedGuest}
        initialDevice={previewDevice}
        onClose={() => setPreviewTheme(null)}
        onOrder={handleOpenOrder}
      />

      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#2C2018] text-white text-xs font-medium shadow-xl border border-[#C89B57]/40">
          <CheckCircle2 className="w-4 h-4 text-[#E5C27A]" />
          {toastMsg}
        </div>
      )}
    </div>
  )
}
