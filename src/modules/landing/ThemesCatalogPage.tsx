import { useState, useEffect, useMemo } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import AOS from "aos"
import "aos/dist/aos.css"
import { useWinvit } from "@/context/WinvitContext"
import type { ThemeItem } from "@/types/winvit"
import { BrandLogo } from "@/components/BrandLogo"
import { Button } from "@/components/ui/button"
import { ThemeCatalogCard } from "./components/ThemeCatalogCard"
import {
  ThemePreviewModal,
  type PreviewDeviceMode,
} from "./components/ThemePreviewModal"
import {
  ArrowLeft,
  BookHeart,
  CheckCircle2,
  Gem,
  Landmark,
  LayoutDashboard,
  Leaf,
  LogIn,
  Search,
  Sparkles,
  UserCheck,
  Users,
  X,
} from "lucide-react"
import { getAuthUser, type AuthUser } from "@/lib/api"

const CATEGORY_TABS = [
  { id: "all", label: "Semua Tema", Icon: Sparkles },
  { id: "adat", label: "Adat Nusantara", Icon: Landmark },
  { id: "luxury", label: "Dark & Luxury", Icon: Gem },
  { id: "editorial", label: "Editorial & Paper", Icon: BookHeart },
  { id: "nature", label: "Tropical & Boho", Icon: Leaf },
] as const

export default function ThemesCatalogPage() {
  const { themes } = useWinvit()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const [authUser] = useState<AuthUser | null>(() => getAuthUser())
  const [scrolled, setScrolled] = useState(false)

  const [themeSearch, setThemeSearch] = useState(
    () => searchParams.get("q") || ""
  )
  const [themeCat, setThemeCat] = useState<string>(
    () => searchParams.get("category") || "all"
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
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior })
    AOS.init({
      duration: 650,
      easing: "ease-out-cubic",
      once: true,
      offset: 40,
    })
    const onScroll = () => setScrolled(window.scrollY > 14)
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: themes.length }
    for (const t of themes) {
      counts[t.category] = (counts[t.category] || 0) + 1
    }
    return counts
  }, [themes])

  const filteredThemes = useMemo(() => {
    const q = themeSearch.trim().toLowerCase()
    return themes.filter((t) => {
      if (themeCat !== "all" && t.category !== themeCat) return false
      if (!q) return true
      return (
        t.title.toLowerCase().includes(q) ||
        t.tagline.toLowerCase().includes(q) ||
        t.categoryName.toLowerCase().includes(q) ||
        (t.tag || "").toLowerCase().includes(q) ||
        (t.tags || []).some((tag) => tag.toLowerCase().includes(q))
      )
    })
  }, [themes, themeCat, themeSearch])

  useEffect(() => {
    const timer = window.setTimeout(() => AOS.refresh(), 60)
    return () => window.clearTimeout(timer)
  }, [filteredThemes.length, themeCat, themeSearch])

  const handleSelectCategory = (catId: string) => {
    setThemeCat(catId)
    const next = new URLSearchParams(searchParams)
    if (catId === "all") next.delete("category")
    else next.set("category", catId)
    setSearchParams(next, { replace: true })
  }

  const handleOpenOrder = (theme?: ThemeItem) => {
    const targetId = theme?.backendId || theme?.id || themes[0]?.backendId || themes[0]?.id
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
        <div className="max-w-[1320px] mx-auto px-5 sm:px-6 h-[72px] flex items-center justify-between gap-4">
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
              onClick={() => handleOpenOrder(themes[0])}
            >
              <UserCheck className="w-3.5 h-3.5" />
              Pesan Sekarang
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-[1320px] mx-auto px-5 sm:px-6 w-full flex-1 py-10 sm:py-12">
        {/* Mobile Back Link */}
        <Link
          to="/"
          className="sm:hidden mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B5B4E] hover:text-[#2C2018]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Kembali ke Beranda
        </Link>

        {/* Editorial Catalog Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#A8763E]">
              Katalog Lengkap
            </p>
            <h1 className="font-serif-display text-3xl sm:text-5xl font-bold text-[#2C2018] mt-1.5">
              Koleksi Tema{" "}
              <em className="text-[#A8763E] italic font-semibold">Undangan</em>
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-[#6B5B4E]">
            Menampilkan{" "}
            <strong className="text-[#2C2018]">{filteredThemes.length}</strong>{" "}
            dari <strong className="text-[#2C2018]">{themes.length}</strong>{" "}
            desain eksklusif
          </p>
        </div>

        {/* Search + Guest Simulation Toolbar */}
        <div className="bg-white border border-[#E5DDD5] rounded-2xl p-3 mb-5 shadow-2xs grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
          <div className="lg:col-span-5 relative flex items-center">
            <Search className="w-4 h-4 text-[#8C7868] absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={themeSearch}
              onChange={(e) => setThemeSearch(e.target.value)}
              placeholder="Cari tema (misal: Velvet, Siger, Garden, Botanical...)"
              className="w-full h-10 pl-10 pr-9 rounded-xl bg-[#FAF6F1] border border-[#E5DDD5] text-xs sm:text-sm text-[#2C2018] placeholder:text-[#9A8A7B] outline-none focus:border-[#C89B57]"
            />
            {themeSearch && (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => setThemeSearch("")}
                className="absolute right-2.5 p-1 rounded-full text-[#8C7868] hover:text-[#2C2018] hover:bg-white cursor-pointer"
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
              triggerToast(`Simulasi nama tamu diatur ke "${v}"`)
            }}
            className="lg:col-span-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
          >
            <div className="flex-1 flex items-center gap-2.5 h-10 px-3.5 rounded-xl bg-[#FAF6F1] border border-[#E5DDD5]">
              <Users className="w-4 h-4 text-[#A8763E] shrink-0" />
              <span className="text-[11px] font-semibold text-[#8C7868] shrink-0 hidden sm:inline">
                Nama Tamu:
              </span>
              <input
                type="text"
                value={guestInput}
                onChange={(e) => setGuestInput(e.target.value)}
                placeholder="Cth: Bapak Budi & Keluarga"
                className="w-full text-xs sm:text-sm font-medium text-[#2C2018] outline-none bg-transparent"
              />
            </div>
            <Button
              type="submit"
              variant="outline"
              size="sm"
              className="h-10 rounded-xl border-[#D8CCC0] text-[#2C2018] hover:border-[#2C2018] hover:bg-[#2C2018] hover:text-white shrink-0"
            >
              Terapkan Nama
            </Button>
          </form>
        </div>

        {/* Category Filter Pills with Live Counts */}
        <div className="flex flex-wrap items-center gap-2 mb-8">
          {CATEGORY_TABS.map(({ id, label, Icon }) => {
            const active = themeCat === id
            const count = categoryCounts[id] || 0
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectCategory(id)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? "bg-[#2C2018] text-white border-[#2C2018] shadow-xs"
                    : "bg-white text-[#6B5B4E] border-[#E5DDD5] hover:border-[#C89B57] hover:text-[#2C2018]"
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 ${
                    active ? "text-[#E5C27A]" : "text-[#A8763E]"
                  }`}
                />
                <span>{label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full leading-none ${
                    active
                      ? "bg-white/15 text-[#E5C27A]"
                      : "bg-[#FAF6F1] text-[#8C7868]"
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        {/* Full 3-Column Boutique Grid */}
        {filteredThemes.length === 0 ? (
          <div className="py-16 px-4 text-center rounded-3xl bg-white border border-dashed border-[#E5DDD5] space-y-3">
            <p className="text-base font-bold text-[#2C2018]">
              Tema tidak ditemukan
            </p>
            <p className="text-xs sm:text-sm text-[#6B5B4E]">
              Coba kata kunci lain atau reset filter kategori.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-xl border-[#E5DDD5]"
              onClick={() => {
                setThemeSearch("")
                handleSelectCategory("all")
              }}
            >
              Reset Filter
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredThemes.map((theme, idx) => (
              <ThemeCatalogCard
                key={theme.id}
                theme={theme}
                index={idx}
                appliedGuest={appliedGuest}
                onPreview={handleOpenPreview}
                onOrder={handleOpenOrder}
              />
            ))}
          </div>
        )}
      </main>

      {/* Subtle Footer */}
      <footer className="mt-14 border-t border-[#E5DDD5] bg-white/70 py-6 text-center text-xs text-[#8C7868]">
        &copy; 2026 <strong className="text-[#2C2018]">Invitaa.id</strong>.
        Seluruh hak cipta dilindungi.
      </footer>

      {/* Shared Apple Device Preview Modal */}
      <ThemePreviewModal
        theme={previewTheme}
        initialDevice={previewDevice}
        appliedGuest={appliedGuest}
        onClose={() => setPreviewTheme(null)}
        onOrder={handleOpenOrder}
      />

      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-7 left-1/2 z-50 bg-[#2C2018] text-white border border-[#C89B57]/40 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold shadow-xl flex items-center gap-2 animate-toast-up">
          <CheckCircle2 className="w-4 h-4 text-[#E5C27A]" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  )
}
