import { useState, useEffect, useMemo, useRef } from "react"
import { Link, useNavigate } from "react-router-dom"
import AOS from "aos"
import "aos/dist/aos.css"
import { useWinvit } from "@/context/WinvitContext"
import type { ThemeItem } from "@/types/winvit"
import { DEFAULT_INVITATION } from "@/data/themes"
import { LogoutConfirmDialog } from "@/components/LogoutConfirmDialog"
import { InvitationLoader } from "@/components/InvitationLoader"
import { Button } from "@/components/ui/button"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import {
  ArrowRight,
  BookHeart,
  CalendarHeart,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  ExternalLink,
  Eye,
  Gem,
  Gift,
  Heart,
  Images,
  Landmark,
  Laptop,
  LayoutDashboard,
  Leaf,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  MessageSquareHeart,
  Music,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tablet,
  UserCheck,
  Users,
  Wallet,
  X,
} from "lucide-react"
import { getAuthUser, clearTokens, type AuthUser } from "@/lib/api"

type ModalDevice = "mobile" | "tablet" | "desktop"

const MODAL_FRAME_SPECS: Record<
  ModalDevice,
  { width: number; height: number; label: string; screenLabel: string }
> = {
  mobile: {
    width: 416,
    height: 866,
    label: "iPhone 17 Pro",
    screenLabel: "390 × 840",
  },
  tablet: {
    width: 802,
    height: 1060,
    label: "iPad Pro M3",
    screenLabel: "768 × 1024",
  },
  desktop: {
    width: 1320,
    height: 830,
    label: "MacBook Pro",
    screenLabel: "1206 × 756",
  },
}

const ALL_INCLUSIVE_PERKS = [
  "Masa aktif undangan selamanya (tanpa biaya bulanan)",
  "Unlimited sebar undangan & custom nama tamu personal",
  "Amplop digital transfer bank 0% potongan komisi",
  "Ucapan doa & konfirmasi kehadiran (RSVP + jumlah pax)",
  "Multi-acara fleksibel (Akad, Resepsi, dll.) + Google Maps",
  "Galeri foto HD & kisah perjalanan cinta (Love Story)",
  "Musik latar MP3 autoplay yang bisa diunggah sendiri",
  "Custom link cantik /u/nama-pasangan sesuai keinginan",
  "Preview real-time iPhone 17 Pro, iPad Pro M3 & MacBook Pro",
  "Edit data, publish, atau unpublish kapan saja di Dashboard",
]

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Pilih Tema & Pesan",
    desc: "Jelajahi katalog tema adat Nusantara hingga modern luxury, lalu kirim pesanan tema favoritmu dalam 1 menit.",
    Icon: Palette,
  },
  {
    step: "02",
    title: "Lengkapi di Dashboard",
    desc: "Isi profil mempelai, jadwal acara, galeri foto, kisah cinta, musik, dan rekening dengan editor tab yang praktis.",
    Icon: Sparkles,
  },
  {
    step: "03",
    title: "Preview & Sebar ke Tamu",
    desc: "Cek hasil di berbagai perangkat, klik Publish, lalu bagikan link personal ke ribuan tamu langsung via WhatsApp.",
    Icon: Send,
  },
]

export default function LandingPage() {
  const { themes, setInvitation } = useWinvit()
  const navigate = useNavigate()

  const [authUser, setAuthUserState] = useState<AuthUser | null>(() =>
    getAuthUser()
  )
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  // Hero interactive theme showcase
  const heroThemes = useMemo(() => themes.slice(0, 4), [themes])
  const [heroThemeIdx, setHeroThemeIdx] = useState(0)
  const [heroPaused, setHeroPaused] = useState(false)
  const [copiedDemoBank, setCopiedDemoBank] = useState(false)
  const activeHeroTheme = heroThemes[heroThemeIdx] || themes[0]
  const prevHeroIdx =
    heroThemes.length > 1
      ? (heroThemeIdx - 1 + heroThemes.length) % heroThemes.length
      : 0
  const nextHeroIdx =
    heroThemes.length > 1 ? (heroThemeIdx + 1) % heroThemes.length : 0
  const prevHeroTheme = heroThemes[prevHeroIdx]
  const nextHeroTheme = heroThemes[nextHeroIdx]

  // Theme catalog states
  const [themeCat, setThemeCat] = useState<string>("all")
  const [themeSearch, setThemeSearch] = useState("")
  const [guestInput, setGuestInput] = useState("Bapak / Ibu / Saudara/i")
  const [appliedGuest, setAppliedGuest] = useState("Bapak / Ibu / Saudara/i")
  const [activeDevices, setActiveDevices] = useState<
    Record<string, "trio" | "tablet" | "desktop">
  >({})

  // Device Preview Modal
  const [previewTheme, setPreviewTheme] = useState<ThemeItem | null>(null)
  const [modalDevice, setModalDevice] = useState<ModalDevice>("mobile")
  const [modalSidebarCollapsed, setModalSidebarCollapsed] = useState(false)
  const [modalZoomMode, setModalZoomMode] = useState<"fit" | "actual">("fit")
  const [modalIframeReady, setModalIframeReady] = useState(false)
  const modalStageRef = useRef<HTMLDivElement>(null)
  const [modalStageSize, setModalStageSize] = useState({ width: 1000, height: 800 })
  const [windowWidth, setWindowWidth] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth : 1280
  )

  useEffect(() => {
    setModalIframeReady(false)
  }, [previewTheme?.id, appliedGuest])

  useEffect(() => {
    const el = modalStageRef.current
    if (!el || !previewTheme || windowWidth < 768) return
    const update = () => {
      setModalStageSize({ width: el.clientWidth, height: el.clientHeight })
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [previewTheme, windowWidth, modalSidebarCollapsed])

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null)

  const triggerToast = (msg: string) => {
    setToastMsg(msg)
    window.setTimeout(() => setToastMsg(null), 2600)
  }

  useEffect(() => {
    AOS.init({
      duration: 750,
      easing: "ease-out-cubic",
      once: true,
      offset: 56,
    })

    const onScroll = () => setScrolled(window.scrollY > 18)
    const onResize = () => setWindowWidth(window.innerWidth)
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onResize)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onResize)
    }
  }, [])

  // Gentle auto-cycle for Hero iPhone showcase (pauses on hover)
  useEffect(() => {
    if (heroPaused || heroThemes.length <= 1) return
    const timer = window.setInterval(() => {
      setHeroThemeIdx((prev) => (prev + 1) % heroThemes.length)
    }, 4500)
    return () => window.clearInterval(timer)
  }, [heroPaused, heroThemes.length])

  // Keep modal device valid when resizing window
  const effectiveModalDevice: ModalDevice =
    windowWidth < 768
      ? "mobile"
      : windowWidth < 1024 && modalDevice === "desktop"
        ? "tablet"
        : modalDevice

  const filteredThemes = useMemo(() => {
    const q = themeSearch.trim().toLowerCase()
    return themes.filter((t) => {
      const matchCat = themeCat === "all" || t.category === themeCat
      const matchQuery =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.tagline.toLowerCase().includes(q) ||
        t.categoryName.toLowerCase().includes(q) ||
        (t.tag || "").toLowerCase().includes(q) ||
        (t.tags || []).some((tg) => tg.toLowerCase().includes(q))
      return matchCat && matchQuery
    })
  }, [themes, themeCat, themeSearch])

  useEffect(() => {
    const t = window.setTimeout(() => AOS.refresh(), 60)
    return () => window.clearTimeout(t)
  }, [filteredThemes.length, themeCat, themeSearch])

  const lowestPriceText = useMemo(() => {
    const prices = themes
      .map((t) => {
        if (typeof t.priceNumber === "number" && t.priceNumber > 0) {
          return t.priceNumber
        }
        const parsed = Number(t.pricePromo.replace(/[^0-9]/g, ""))
        return parsed > 0 ? parsed : 99000
      })
      .filter((n) => n > 0)
    const min = prices.length > 0 ? Math.min(...prices) : 99000
    return `Rp ${min.toLocaleString("id-ID")}`
  }, [themes])

  const handleOpenOrder = (theme?: ThemeItem | string) => {
    const targetId =
      typeof theme === "string"
        ? theme
        : theme?.backendId || theme?.id || themes[0]?.backendId || themes[0]?.id
    navigate("/daftar", { state: { themeId: targetId } })
  }

  const openThemePreview = (theme: ThemeItem, preferred: ModalDevice = "mobile") => {
    setPreviewTheme(theme)
    setModalDevice(windowWidth < 768 ? "mobile" : preferred)
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F1] text-[#2C2018] overflow-x-clip">
      {/* ==================== NAVBAR ==================== */}
      <header
        className={`sticky top-0 z-40 w-full transition-all duration-300 ${scrolled
            ? "bg-[#FAF6F1]/92 backdrop-blur-xl border-b border-[#E5DDD5] shadow-[0_6px_24px_rgba(44,32,24,0.05)]"
            : "bg-transparent border-b border-transparent"
          }`}
      >
        <div className="max-w-[1320px] mx-auto px-5 sm:px-6 h-[74px] flex items-center justify-between gap-4">
          <a href="#home" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-9 h-9 rounded-xl bg-[#2C2018] text-[#E5C27A] grid place-items-center shadow-xs group-hover:bg-[#A8763E] group-hover:text-white transition-colors">
              <Crown className="w-4 h-4" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-serif-display text-xl font-bold tracking-tight text-[#2C2018]">
                In<span className="text-[#C89B57]">vitaa</span>
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8C7868] mt-0.5">
                Wedding Invitation
              </span>
            </div>
          </a>

          <ul className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#6B5B4E]">
            <li>
              <a href="#cara-kerja" className="hover:text-[#2C2018] transition">
                Cara Kerja
              </a>
            </li>
            <li>
              <a href="#tema" className="hover:text-[#2C2018] transition">
                Katalog Tema ({themes.length})
              </a>
            </li>
            <li>
              <a href="#fitur" className="hover:text-[#2C2018] transition">
                Fitur
              </a>
            </li>
            <li>
              <a href="#harga" className="hover:text-[#2C2018] transition">
                Harga
              </a>
            </li>
            <li>
              <a href="#kontak" className="hover:text-[#2C2018] transition">
                FAQ
              </a>
            </li>
          </ul>

          <div className="hidden md:flex items-center gap-2">
            {authUser ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-[#E5DDD5] bg-white text-[#2C2018] hover:border-[#C89B57] hover:bg-[#FAF6F1]"
                  asChild
                >
                  <Link to={authUser.role === "admin" ? "/admin" : "/customer"}>
                    <LayoutDashboard className="w-3.5 h-3.5 text-[#A8763E]" />
                    Dashboard ({authUser.name})
                  </Link>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-red-600 hover:bg-red-50 hover:text-red-700"
                  onClick={() => setLogoutDialogOpen(true)}
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Logout
                </Button>
              </>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="border-[#E5DDD5] bg-white text-[#2C2018] hover:border-[#2C2018] hover:bg-white"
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
              onClick={() => handleOpenOrder(activeHeroTheme)}
            >
              <UserCheck className="w-3.5 h-3.5" />
              Pesan Sekarang
            </Button>
          </div>

          <button
            type="button"
            aria-label="Toggle menu"
            className="md:hidden p-2 rounded-xl text-[#2C2018] hover:bg-[#F2ECE4] transition"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <Menu className="w-6 h-6" />
            )}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-y border-[#E5DDD5] px-6 py-4 flex flex-col gap-3 shadow-lg text-sm">
            <a
              href="#cara-kerja"
              onClick={() => setMobileMenuOpen(false)}
              className="font-medium py-1.5 border-b border-[#F2ECE4] text-[#2C2018]"
            >
              Cara Kerja
            </a>
            <a
              href="#tema"
              onClick={() => setMobileMenuOpen(false)}
              className="font-medium py-1.5 border-b border-[#F2ECE4] text-[#2C2018]"
            >
              Katalog Tema ({themes.length})
            </a>
            <a
              href="#fitur"
              onClick={() => setMobileMenuOpen(false)}
              className="font-medium py-1.5 border-b border-[#F2ECE4] text-[#2C2018]"
            >
              Fitur
            </a>
            <a
              href="#harga"
              onClick={() => setMobileMenuOpen(false)}
              className="font-medium py-1.5 border-b border-[#F2ECE4] text-[#2C2018]"
            >
              Harga
            </a>
            {authUser ? (
              <>
                <Link
                  to={authUser.role === "admin" ? "/admin" : "/customer"}
                  onClick={() => setMobileMenuOpen(false)}
                  className="font-semibold py-1.5 text-[#A8763E]"
                >
                  Dashboard ({authUser.name})
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    setLogoutDialogOpen(true)
                  }}
                  className="text-left font-semibold py-1.5 text-red-600"
                >
                  Logout
                </button>
              </>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="font-semibold py-1.5 text-[#A8763E]"
              >
                Masuk / Login
              </Link>
            )}
            <Button
              variant="gold"
              className="mt-1"
              onClick={() => {
                setMobileMenuOpen(false)
                handleOpenOrder(activeHeroTheme)
              }}
            >
              Pesan Undangan Sekarang
            </Button>
          </div>
        )}
      </header>

      <main className="max-w-[1320px] mx-auto px-5 sm:px-6 w-full flex-1">
        {/* ==================== 1. FLAGSHIP EDITORIAL INTERACTIVE HERO ==================== */}
        <section
          className="pt-6 sm:pt-10 pb-16 lg:pb-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-9 items-center"
          id="home"
        >
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
            <h1
              data-aos="fade-up"
              data-aos-delay="50"
              className="font-serif-display text-4xl sm:text-5xl xl:text-[62px] font-bold leading-[1.09] tracking-tight text-[#2C2018]"
            >
              Undangan Digital <br className="hidden sm:inline" />
              yang <em className="text-[#A8763E] italic font-semibold">Elegan</em>{" "}
              &amp; Berkesan
            </h1>

            <p
              data-aos="fade-up"
              data-aos-delay="120"
              className="text-[#6B5B4E] text-sm sm:text-base lg:text-lg max-w-xl mx-auto lg:mx-0 leading-relaxed"
            >
              Dari ilustrasi storybook, beludru Eropa, hingga adat Nusantara.
              Kelola foto, acara, musik, dan amplop digital langsung dari
              dashboard Invitaa, lalu sebarkan tanpa batas tamu.
            </p>

            {/* Dual CTAs */}
            <div
              data-aos="fade-up"
              data-aos-delay="230"
              className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1"
            >
              <Button variant="gold" size="lg" className="px-7 group" asChild>
                <a href="#tema">
                  Lihat Katalog Tema
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </a>
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="border-[#D8CCC0] bg-white text-[#2C2018] hover:border-[#2C2018] hover:bg-[#2C2018] hover:text-white"
                onClick={() => handleOpenOrder(activeHeroTheme)}
              >
                Pesan Sekarang
              </Button>
            </div>

            {/* Refined Trust Stats */}
            <div
              data-aos="fade-up"
              data-aos-delay="290"
              className="pt-4 border-t border-[#E5DDD5] grid grid-cols-3 gap-4 max-w-md mx-auto lg:mx-0"
            >
              <div>
                <p className="font-serif-display text-2xl sm:text-3xl font-bold text-[#2C2018]">
                  {themes.length}+
                </p>
                <p className="text-[11px] sm:text-xs text-[#6B5B4E]">
                  Desain Kurasi
                </p>
              </div>
              <div className="border-x border-[#E5DDD5] px-3">
                <p className="font-serif-display text-2xl sm:text-3xl font-bold text-[#2C2018]">
                  0%
                </p>
                <p className="text-[11px] sm:text-xs text-[#6B5B4E]">
                  Potongan Amplop
                </p>
              </div>
              <div>
                <p className="font-serif-display text-2xl sm:text-3xl font-bold text-[#2C2018]">
                  &infin;
                </p>
                <p className="text-[11px] sm:text-xs text-[#6B5B4E]">
                  Tamu Undangan
                </p>
              </div>
            </div>
          </div>

          {/* Right High-Fashion Contrast Stage + 3-Device Depth Fan Showcase */}
          <div
            data-aos="zoom-in-up"
            data-aos-delay="140"
            onMouseEnter={() => setHeroPaused(true)}
            onMouseLeave={() => setHeroPaused(false)}
            className="lg:col-span-6"
          >
            <div className="relative rounded-[32px] border border-[#342720] bg-gradient-to-b from-[#231914] via-[#17100D] to-[#110C09] p-5 sm:p-6 shadow-[0_32px_70px_-18px_rgba(32,20,12,0.38)] overflow-hidden">
              {/* Architectural Gold Hairline Grid + Warm Champagne Spotlight */}
              <div className="pointer-events-none absolute inset-0 hero-stage-grid opacity-75 [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_78%)]" />
              <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 sm:w-[420px] sm:h-[420px] rounded-full bg-[radial-gradient(circle,_rgba(229,194,122,0.22)_0%,_rgba(168,118,62,0.08)_42%,_transparent_70%)] blur-2xl animate-aura-pulse" />

              {/* Top Editorial Stage Bar */}
              <div className="relative z-20 flex items-center justify-between gap-2 pb-4 text-white/80">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#E5C27A] shadow-[0_0_10px_#E5C27A]" />
                  <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#E5C27A]">
                    Showcase Tema Pilihan
                  </span>
                </div>
                <span className="font-mono text-[11px] text-white/50">
                  {String(heroThemeIdx + 1).padStart(2, "0")} /{" "}
                  {String(heroThemes.length || 1).padStart(2, "0")}
                </span>
              </div>

              {/* 3-Device Depth Fan Stage */}
              <div className="relative flex items-center justify-center py-2 sm:py-3 min-h-[420px] sm:min-h-[455px]">
                {/* Left Background Wing Phone (Click to Bring Forward) */}
                {prevHeroTheme && heroThemes.length > 2 && (
                  <button
                    type="button"
                    aria-label={`Lihat tema ${prevHeroTheme.title}`}
                    onClick={() => setHeroThemeIdx(prevHeroIdx)}
                    className="hidden sm:block group absolute left-2 xl:left-4 top-1/2 -translate-y-1/2 -rotate-[8deg] scale-[0.82] z-10 w-[195px] rounded-[34px] p-[2.5px] bg-gradient-to-b from-white/25 via-white/10 to-white/5 shadow-2xl opacity-55 hover:opacity-90 hover:scale-[0.87] hover:-rotate-[5deg] transition-all duration-500 cursor-pointer"
                  >
                    <div className="rounded-[31px] bg-[#0b0a0c] p-[6px]">
                      <div className="relative aspect-[9/19] rounded-[25px] overflow-hidden bg-[#181412]">
                        <img
                          src={
                            prevHeroTheme.thumbMobile ||
                            `/asset/img/thumbnails/${prevHeroTheme.id}/mobile-2.jpg`
                          }
                          onError={(e) => {
                            e.currentTarget.onerror = null
                            e.currentTarget.src =
                              prevHeroTheme.thumb || "/asset/img/pre3.jpeg"
                          }}
                          alt={prevHeroTheme.title}
                          className="w-full h-full object-cover object-top"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/25 group-hover:bg-black/15 transition" />
                        <span className="absolute bottom-3 inset-x-2 text-center text-[10px] font-semibold text-white/90 truncate">
                          {prevHeroTheme.title}
                        </span>
                      </div>
                    </div>
                  </button>
                )}

                {/* Right Background Wing Phone (Click to Bring Forward) */}
                {nextHeroTheme && heroThemes.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Lihat tema ${nextHeroTheme.title}`}
                    onClick={() => setHeroThemeIdx(nextHeroIdx)}
                    className="hidden sm:block group absolute right-2 xl:right-4 top-1/2 -translate-y-1/2 rotate-[8deg] scale-[0.82] z-10 w-[195px] rounded-[34px] p-[2.5px] bg-gradient-to-b from-white/25 via-white/10 to-white/5 shadow-2xl opacity-55 hover:opacity-90 hover:scale-[0.87] hover:rotate-[5deg] transition-all duration-500 cursor-pointer"
                  >
                    <div className="rounded-[31px] bg-[#0b0a0c] p-[6px]">
                      <div className="relative aspect-[9/19] rounded-[25px] overflow-hidden bg-[#181412]">
                        <img
                          src={
                            nextHeroTheme.thumbMobile ||
                            `/asset/img/thumbnails/${nextHeroTheme.id}/mobile-2.jpg`
                          }
                          onError={(e) => {
                            e.currentTarget.onerror = null
                            e.currentTarget.src =
                              nextHeroTheme.thumb || "/asset/img/pre3.jpeg"
                          }}
                          alt={nextHeroTheme.title}
                          className="w-full h-full object-cover object-top"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/25 group-hover:bg-black/15 transition" />
                        <span className="absolute bottom-3 inset-x-2 text-center text-[10px] font-semibold text-white/90 truncate">
                          {nextHeroTheme.title}
                        </span>
                      </div>
                    </div>
                  </button>
                )}

                {/* Floating Micro-Badge Top-Left (Custom Link Personal) */}
                <div className="hidden sm:flex items-center gap-2 absolute left-1 top-3 z-30 rounded-2xl border border-white/15 bg-[#1B1410]/85 backdrop-blur-md px-3 py-2 shadow-xl animate-float-left">
                  <div className="w-7 h-7 rounded-lg bg-[#E5C27A]/15 text-[#E5C27A] grid place-items-center shrink-0">
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-left">
                    <p className="text-[10px] font-bold text-white leading-tight">
                      Link Custom Personal
                    </p>
                    <p className="text-[10px] font-mono text-[#E5C27A]/90 truncate max-w-[138px]">
                      /u/nama-pasangan
                    </p>
                  </div>
                </div>

                {/* Center Primary iPhone 17 Pro Hardware Mockup */}
                <div className="relative z-20 w-[238px] sm:w-[254px] rounded-[44px] p-[3px] bg-gradient-to-b from-[#9c9186] via-[#342f2c] to-[#635b54] shadow-[0_28px_64px_rgba(0,0,0,0.68),0_0_0_1px_rgba(229,194,122,0.18)] transition-transform duration-500 hover:-translate-y-1">
                  {/* Titanium side buttons */}
                  <span className="pointer-events-none absolute -left-[3px] top-[72px] w-[3px] h-[16px] rounded-l-sm bg-[#7f766e]" />
                  <span className="pointer-events-none absolute -left-[3px] top-[98px] w-[3px] h-[30px] rounded-l-sm bg-[#7f766e]" />
                  <span className="pointer-events-none absolute -left-[3px] top-[136px] w-[3px] h-[30px] rounded-l-sm bg-[#7f766e]" />
                  <span className="pointer-events-none absolute -right-[3px] top-[114px] w-[3px] h-[46px] rounded-r-sm bg-[#7f766e]" />

                  <div className="rounded-[41px] bg-[#09090b] p-[8px]">
                    <div className="relative aspect-[9/19] rounded-[33px] overflow-hidden bg-[#141210]">
                      {/* Dynamic Island */}
                      <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 z-30 w-[78px] h-[20px] rounded-full bg-black flex items-center justify-end pr-2">
                        <span className="w-2 h-2 rounded-full bg-[#131826] ring-1 ring-white/15" />
                      </div>

                      {activeHeroTheme && (
                        <img
                          key={activeHeroTheme.id}
                          src={
                            activeHeroTheme.thumbMobile ||
                            `/asset/img/thumbnails/${activeHeroTheme.id}/mobile-2.jpg`
                          }
                          onError={(e) => {
                            e.currentTarget.onerror = null
                            e.currentTarget.src =
                              activeHeroTheme.thumb || "/asset/img/pre3.jpeg"
                          }}
                          alt={`Preview ${activeHeroTheme.title}`}
                          className="w-full h-full object-cover object-top animate-hero-swap"
                        />
                      )}

                      {/* Bottom overlay info inside phone */}
                      {activeHeroTheme && (
                        <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/92 via-black/55 to-transparent p-3.5 pt-14 text-white">
                          <div className="flex items-center justify-between gap-1.5">
                            <p className="text-[9px] uppercase tracking-[0.2em] text-[#E5C27A] font-semibold truncate">
                              {activeHeroTheme.categoryName}
                            </p>
                            <span className="text-[10px] font-bold text-white/90 shrink-0">
                              {activeHeroTheme.pricePromo}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 mt-1">
                            <p className="font-serif-display text-[15px] font-bold truncate">
                              {activeHeroTheme.title}
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                openThemePreview(activeHeroTheme, "mobile")
                              }
                              className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#C89B57] hover:bg-[#dfb253] text-[#17100D] px-2.5 py-1 text-[10px] font-bold transition cursor-pointer shadow-md"
                            >
                              <Eye className="w-3 h-3" />
                              Preview
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Home bar */}
                      <div className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 w-20 h-1 rounded-full bg-white/70 z-30" />
                    </div>
                  </div>
                </div>

                {/* Floating Micro-Badge Bottom-Right (0% Potongan) */}
                <div className="hidden sm:flex items-center gap-2 absolute right-1 bottom-4 z-30 rounded-2xl border border-white/15 bg-[#1B1410]/85 backdrop-blur-md px-3 py-2 shadow-xl animate-float-right">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-400 grid place-items-center shrink-0">
                    <Wallet className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-left">
                    <p className="text-[10px] font-bold text-white leading-tight">
                      Amplop Digital 0%
                    </p>
                    <p className="text-[10px] text-white/65">
                      Langsung ke rekeningmu
                    </p>
                  </div>
                </div>
              </div>

              {/* Interactive Theme Switcher Dock with Palette Dots & Auto-Cycle Progress */}
              {heroThemes.length > 1 && (
                <div className="relative z-20 mt-4 grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-2xl border border-white/10 bg-white/[0.05] p-1.5 backdrop-blur-md">
                  {heroThemes.map((t, idx) => {
                    const active = idx === heroThemeIdx
                    const swatch = t.palette?.[0] || "#C89B57"
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setHeroThemeIdx(idx)}
                        className={`relative overflow-hidden rounded-xl px-2.5 py-2 text-left transition cursor-pointer ${
                          active
                            ? "bg-white/14 text-white ring-1 ring-[#E5C27A]/45"
                            : "text-white/60 hover:text-white hover:bg-white/[0.06]"
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-white/30"
                            style={{ backgroundColor: swatch }}
                          />
                          <span className="truncate text-[11px] font-semibold">
                            {t.title}
                          </span>
                        </div>
                        {active && (
                          <span
                            key={`prog-${heroThemeIdx}`}
                            style={{
                              animationPlayState: heroPaused ? "paused" : "running",
                            }}
                            className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#C89B57] via-[#E5C27A] to-[#f8d794] animate-hero-progress"
                          />
                        )}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ==================== 2. CARA KERJA (3 LANGKAH) ==================== */}
        <section
          className="py-12 border-t border-[#E5DDD5] scroll-mt-20"
          id="cara-kerja"
        >
          <div
            data-aos="fade-up"
            className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A8763E]">
                Alur Praktis
              </p>
              <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#2C2018] mt-1">
                Siap Sebar dalam 3 Langkah Simpel
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#6B5B4E] max-w-md">
              Tanpa ribet coding atau tunggu lama. Begitu pesanan aktif, kamu
              bebas kelola seluruh isi undangan langsung dari dashboard.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {HOW_IT_WORKS.map(({ step, title, desc, Icon }, idx) => (
              <div
                key={step}
                data-aos="fade-up"
                data-aos-delay={idx * 110}
                className="group bg-white border border-[#E5DDD5] rounded-2xl p-6 space-y-3 hover:border-[#C89B57]/70 hover:-translate-y-1.5 hover:shadow-[0_14px_30px_rgba(44,32,24,0.07)] transition-all duration-300"
              >
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-[#FAF6F1] border border-[#E5DDD5] text-[#A8763E] group-hover:bg-[#2C2018] group-hover:text-[#E5C27A] group-hover:scale-105 transition-all duration-300 grid place-items-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="font-serif-display text-2xl font-bold text-[#E5DDD5] group-hover:text-[#C89B57]/60 transition-colors">
                    {step}
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#2C2018]">{title}</h3>
                <p className="text-xs sm:text-sm text-[#6B5B4E] leading-relaxed">
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* ==================== 3. KATALOG TEMA (#tema) ==================== */}
        <section
          className="py-14 border-t border-[#E5DDD5] scroll-mt-20"
          id="tema"
        >
          <div
            data-aos="fade-up"
            className="text-center max-w-2xl mx-auto mb-8 space-y-2"
          >
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A8763E]">
              Katalog Tema ({themes.length})
            </p>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#2C2018]">
              Pilih Desain Undangan{" "}
              <em className="text-[#A8763E] italic font-semibold">Impianmu</em>
            </h2>
            <p className="text-[#6B5B4E] text-sm sm:text-base">
              Coba simulasi nama tamu dan lihat tampilan setiap tema di HP,
              Tablet, maupun Laptop sebelum memesan.
            </p>
          </div>

          {/* Unified Search + Guest Simulation Toolbar */}
          <div
            data-aos="fade-up"
            data-aos-delay="80"
            className="bg-white border border-[#E5DDD5] rounded-2xl p-3 mb-6 shadow-2xs grid grid-cols-1 lg:grid-cols-12 gap-3 items-center"
          >
            <div className="lg:col-span-5 relative flex items-center">
              <Search className="w-4 h-4 text-[#8C7868] absolute left-3.5 pointer-events-none" />
              <input
                type="text"
                value={themeSearch}
                onChange={(e) => setThemeSearch(e.target.value)}
                placeholder="Cari tema (misal: Sunda, Diamond, Botanical...)"
                className="w-full h-10 pl-10 pr-4 rounded-xl bg-[#FAF6F1] border border-[#E5DDD5] text-xs sm:text-sm text-[#2C2018] placeholder:text-[#9A8A7B] outline-none focus:border-[#C89B57]"
              />
            </div>

            <div className="lg:col-span-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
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
                type="button"
                variant="outline"
                size="sm"
                className="h-10 rounded-xl border-[#D8CCC0] text-[#2C2018] hover:border-[#2C2018] hover:bg-[#2C2018] hover:text-white shrink-0"
                onClick={() => {
                  const v = guestInput.trim() || "Bapak / Ibu / Saudara/i"
                  setAppliedGuest(v)
                  triggerToast(`Simulasi nama tamu diatur ke "${v}"`)
                }}
              >
                Terapkan Nama
              </Button>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div
            data-aos="fade-up"
            data-aos-delay="120"
            className="flex flex-wrap items-center justify-center gap-2 mb-9"
          >
            {[
              { id: "all", label: "Semua Tema", Icon: Sparkles },
              { id: "adat", label: "Adat Nusantara", Icon: Landmark },
              { id: "luxury", label: "Dark & Luxury", Icon: Gem },
              { id: "editorial", label: "Editorial & Paper", Icon: BookHeart },
              { id: "nature", label: "Tropical & Boho", Icon: Leaf },
            ].map(({ id, label, Icon }) => {
              const active = themeCat === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setThemeCat(id)}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition cursor-pointer inline-flex items-center gap-1.5 ${active
                      ? "bg-[#2C2018] text-white border-[#2C2018] shadow-xs"
                      : "bg-white text-[#6B5B4E] border-[#E5DDD5] hover:border-[#C89B57] hover:text-[#2C2018]"
                    }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${active ? "text-[#E5C27A]" : "text-[#A8763E]"
                      }`}
                  />
                  <span>{label}</span>
                </button>
              )
            })}
          </div>

          {/* Cards Grid */}
          {filteredThemes.length === 0 ? (
            <div className="py-14 text-center rounded-3xl bg-white border border-dashed border-[#E5DDD5] space-y-2">
              <p className="text-sm font-semibold text-[#2C2018]">
                Tema tidak ditemukan
              </p>
              <p className="text-xs text-[#6B5B4E]">
                Coba kata kunci lain atau pilih kategori Semua Tema.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredThemes.map((theme, idx) => {
                const activeDev = activeDevices[theme.id] || "trio"
                const targetUrl = `${theme.path}?to=${encodeURIComponent(appliedGuest)}`
                const thumbMobile =
                  theme.thumbMobile ||
                  `/asset/img/thumbnails/${theme.id}/mobile.jpg`
                const thumbMobile2 =
                  theme.thumbMobile ||
                  `/asset/img/thumbnails/${theme.id}/mobile-2.jpg`
                const thumbMobile3 =
                  theme.thumbMobile ||
                  `/asset/img/thumbnails/${theme.id}/mobile-3.jpg`
                const thumbTablet =
                  theme.thumbTablet ||
                  `/asset/img/thumbnails/${theme.id}/tablet.jpg`
                const thumbDesktop =
                  theme.thumbDesktop ||
                  `/asset/img/thumbnails/${theme.id}/desktop.jpg`
                const cleanPromo = theme.pricePromo.replace(/[^0-9.]/g, "").trim()

                return (
                  <div
                    key={theme.id}
                    data-aos="fade-up"
                    data-aos-delay={(idx % 4) * 70}
                    className="theme-card bg-white border border-[#E5DDD5] rounded-2xl overflow-hidden shadow-2xs hover:border-[#C89B57]/70 hover:-translate-y-1.5 hover:shadow-[0_18px_36px_rgba(44,32,24,0.09)] transition-all duration-300 flex flex-col"
                  >
                    <div className="mockup-stage">
                      {/* Top Left Category Pill */}
                      <div className="absolute top-3 left-3 z-15 bg-white/92 backdrop-blur-md text-[#2C2018] text-[10px] font-semibold tracking-wide px-2.5 py-1 rounded-full border border-[#E5DDD5] shadow-2xs">
                        {theme.categoryName}
                      </div>

                      {/* Subtle Champagne Promo Pill (replaces harsh red diagonal ribbon) */}
                      {theme.discount && (
                        <div className="absolute top-3 right-3 z-15 bg-[#2C2018]/90 text-[#E5C27A] text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-xs">
                          {theme.discount}
                        </div>
                      )}

                      {/* 3-Device Switcher Pill */}
                      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-18 inline-flex gap-1 p-1 bg-white/92 backdrop-blur-md rounded-full border border-[#E5DDD5] shadow-sm">
                        <button
                          type="button"
                          title="Tampilan HP"
                          onClick={() =>
                            setActiveDevices((p) => ({
                              ...p,
                              [theme.id]: "trio",
                            }))
                          }
                          className={`w-8 h-7 rounded-full inline-flex items-center justify-center transition cursor-pointer ${activeDev === "trio"
                              ? "bg-[#2C2018] text-white"
                              : "text-[#8C7868] hover:text-[#2C2018]"
                            }`}
                        >
                          <Smartphone className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Tampilan Tablet"
                          onClick={() =>
                            setActiveDevices((p) => ({
                              ...p,
                              [theme.id]: "tablet",
                            }))
                          }
                          className={`w-8 h-7 rounded-full inline-flex items-center justify-center transition cursor-pointer ${activeDev === "tablet"
                              ? "bg-[#2C2018] text-white"
                              : "text-[#8C7868] hover:text-[#2C2018]"
                            }`}
                        >
                          <Tablet className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Tampilan Laptop"
                          onClick={() =>
                            setActiveDevices((p) => ({
                              ...p,
                              [theme.id]: "desktop",
                            }))
                          }
                          className={`w-8 h-7 rounded-full inline-flex items-center justify-center transition cursor-pointer ${activeDev === "desktop"
                              ? "bg-[#2C2018] text-white"
                              : "text-[#8C7868] hover:text-[#2C2018]"
                            }`}
                        >
                          <Laptop className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Mockup Viewport */}
                      <div className="w-full h-full relative flex items-center justify-center">
                        {activeDev === "trio" && (
                          <div className="w-full h-full flex items-center justify-center pb-3">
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
                                    e.currentTarget.src =
                                      theme.thumb2 || theme.thumb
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
                                    e.currentTarget.src =
                                      theme.thumb3 || theme.thumb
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
                          <div className="tablet-frame">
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
                          <div className="laptop-frame">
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

                      <a
                        href={targetUrl}
                        target="_blank"
                        rel="noreferrer"
                        title="Buka Demo di Tab Baru"
                        className="absolute bottom-3 right-3 w-8 h-8 rounded-full bg-white/92 border border-[#E5DDD5] text-[#2C2018] grid place-items-center shadow-sm hover:bg-[#2C2018] hover:text-white transition z-16"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>

                    {/* Clean Boutique Card Body */}
                    <div className="p-4 flex flex-col flex-1 justify-between gap-3.5">
                      <div className="text-center space-y-1">
                        <h3 className="font-serif-display text-lg font-bold text-[#2C2018] leading-snug">
                          {theme.title}
                        </h3>
                        <div className="flex items-baseline justify-center gap-2">
                          <span className="text-xs font-medium text-[#9A8A7B] line-through">
                            {theme.priceRegular}
                          </span>
                          <span className="text-lg font-extrabold text-[#2C2018]">
                            Rp {cleanPromo}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => openThemePreview(theme, "mobile")}
                          className="h-9 rounded-xl border border-[#D8CCC0] bg-white text-[#2C2018] hover:border-[#2C2018] hover:bg-[#FAF6F1] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#A8763E]" />
                          Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenOrder(theme)}
                          className="h-9 rounded-xl bg-[#2C2018] hover:bg-[#A8763E] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                        >
                          Pilih Tema
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        {/* ==================== 4. BENTO GRID FITUR UNGGULAN ==================== */}
        <section
          className="py-14 border-t border-[#E5DDD5] scroll-mt-20"
          id="fitur"
        >
          <div
            data-aos="fade-up"
            className="text-center max-w-2xl mx-auto mb-10 space-y-2"
          >
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A8763E]">
              Fitur Lengkap
            </p>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#2C2018]">
              Semua Kebutuhan Acara dalam{" "}
              <em className="text-[#A8763E] italic font-semibold">
                Satu Undangan
              </em>
            </h2>
            <p className="text-[#6B5B4E] text-sm sm:text-base">
              Dirancang detail agar pengalaman tamu undangan terasa personal,
              hangat, dan praktis di perangkat apa pun.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-6 gap-4 sm:gap-5">
            {/* Card 1: Wide - Sebar Undangan Personal */}
            <div
              data-aos="fade-up"
              data-aos-delay="0"
              className="md:col-span-4 bg-white border border-[#E5DDD5] rounded-3xl p-6 flex flex-col justify-between gap-5 hover:border-[#C89B57]/70 hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(44,32,24,0.07)] transition-all duration-300"
            >
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A8763E]">
                  <Send className="w-4 h-4" />
                  Unlimited Share &amp; Personalisasi Nama
                </div>
                <h3 className="font-serif-display text-xl sm:text-2xl font-bold text-[#2C2018]">
                  Sapa Setiap Tamu dengan Namanya Sendiri
                </h3>
                <p className="text-xs sm:text-sm text-[#6B5B4E] max-w-lg leading-relaxed">
                  Kelola daftar tamu langsung di Dashboard lalu kirim pesan
                  undangan WhatsApp otomatis dengan tautan unik tanpa batas
                  kuota.
                </p>
              </div>
              <div className="rounded-2xl bg-[#FAF6F1] border border-[#E5DDD5] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-[#8C7868] font-semibold">
                    Contoh Link Personal Tamu
                  </p>
                  <p className="text-xs sm:text-sm font-mono font-semibold text-[#2C2018] truncate mt-0.5">
                    invitaa.id/u/ani-budi?to={encodeURIComponent(appliedGuest)}
                  </p>
                </div>
                <a
                  href="#tema"
                  className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                >
                  <Send className="w-3 h-3" /> Coba di Katalog
                </a>
              </div>
            </div>

            {/* Card 2: Amplop Digital */}
            <div
              data-aos="fade-up"
              data-aos-delay="100"
              className="md:col-span-2 bg-[#2C2018] text-white rounded-3xl p-6 flex flex-col justify-between gap-5 hover:-translate-y-1 hover:shadow-[0_18px_36px_rgba(44,32,24,0.22)] transition-all duration-300"
            >
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5C27A]">
                  <Gift className="w-4 h-4" />
                  Amplop Digital 0% Potongan
                </div>
                <h3 className="font-serif-display text-xl font-bold">
                  Langsung ke Rekening Pribadi
                </h3>
                <p className="text-xs text-white/70 leading-relaxed">
                  Tamu cukup satu klik untuk menyalin nomor rekening bank atau
                  e-wallet tanpa potongan biaya platform.
                </p>
              </div>
              <div className="rounded-2xl bg-white/10 border border-white/10 p-3.5 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#E5C27A] font-semibold">
                    Bank BCA
                  </p>
                  <p className="text-sm font-mono font-bold tracking-wider">
                    1234 5678 90
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText("1234567890").catch(() => {})
                    setCopiedDemoBank(true)
                    triggerToast("Contoh nomor rekening berhasil disalin!")
                    window.setTimeout(() => setCopiedDemoBank(false), 1800)
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-[#C89B57] text-[11px] font-semibold transition cursor-pointer"
                >
                  {copiedDemoBank ? (
                    <>
                      <Check className="w-3 h-3" /> Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" /> Salin
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Card 3: RSVP & Ucapan Live */}
            <div
              data-aos="fade-up"
              data-aos-delay="120"
              className="md:col-span-2 bg-white border border-[#E5DDD5] rounded-3xl p-6 flex flex-col justify-between gap-4 hover:border-[#C89B57]/70 hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(44,32,24,0.07)] transition-all duration-300"
            >
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A8763E]">
                  <MessageSquareHeart className="w-4 h-4" />
                  Buku Tamu &amp; RSVP Live
                </div>
                <h3 className="font-serif-display text-xl font-bold text-[#2C2018]">
                  Ucapan Doa &amp; Jumlah Pax
                </h3>
                <p className="text-xs text-[#6B5B4E] leading-relaxed">
                  Tamu bisa menulis doa restu sekaligus mengonfirmasi kehadiran
                  serta jumlah orang yang datang secara real-time.
                </p>
              </div>
              <div className="rounded-2xl bg-[#FAF6F1] border border-[#E5DDD5] p-3 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#2C2018]">Raka Pratama</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                    Hadir · 2 Pax
                  </span>
                </div>
                <p className="text-[11px] text-[#6B5B4E]">
                  “Barakallah, semoga langgeng sampai akhir hayat!”
                </p>
              </div>
            </div>

            {/* Card 4: Multi-Acara & Google Maps */}
            <div
              data-aos="fade-up"
              data-aos-delay="200"
              className="md:col-span-2 bg-white border border-[#E5DDD5] rounded-3xl p-6 flex flex-col justify-between gap-4 hover:border-[#C89B57]/70 hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(44,32,24,0.07)] transition-all duration-300"
            >
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A8763E]">
                  <MapPin className="w-4 h-4" />
                  Jadwal &amp; Navigasi Presisi
                </div>
                <h3 className="font-serif-display text-xl font-bold text-[#2C2018]">
                  Multi-Acara + Google Maps
                </h3>
                <p className="text-xs text-[#6B5B4E] leading-relaxed">
                  Tambahkan jadwal Akad, Resepsi, atau Ngunduh Mantu lengkap
                  dengan countdown, tombol simpan kalender, dan rute Maps.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FAF6F1] border border-[#E5DDD5] text-[11px] font-semibold text-[#2C2018]">
                  <CalendarHeart className="w-3 h-3 text-[#A8763E]" /> Akad Nikah
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FAF6F1] border border-[#E5DDD5] text-[11px] font-semibold text-[#2C2018]">
                  <Clock className="w-3 h-3 text-[#A8763E]" /> Countdown
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FAF6F1] border border-[#E5DDD5] text-[11px] font-semibold text-[#2C2018]">
                  <MapPin className="w-3 h-3 text-[#A8763E]" /> Google Maps
                </span>
              </div>
            </div>

            {/* Card 5: Love Story, Galeri & Musik */}
            <div
              data-aos="fade-up"
              data-aos-delay="280"
              className="md:col-span-2 bg-white border border-[#E5DDD5] rounded-3xl p-6 flex flex-col justify-between gap-4 hover:border-[#C89B57]/70 hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(44,32,24,0.07)] transition-all duration-300"
            >
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A8763E]">
                  <Images className="w-4 h-4" />
                  Galeri, Cerita &amp; Musik
                </div>
                <h3 className="font-serif-display text-xl font-bold text-[#2C2018]">
                  Momen Lebih Hidup
                </h3>
                <p className="text-xs text-[#6B5B4E] leading-relaxed">
                  Upload galeri foto prewedding HD, tuliskan bab perjalanan
                  cinta kalian, dan iringi dengan lagu MP3 romantis favorit.
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#FAF6F1] border border-[#E5DDD5] px-3 py-2.5 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-full bg-[#2C2018] text-[#E5C27A] grid place-items-center shrink-0">
                    <Music className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-[#2C2018] truncate">
                      Autoplay Backsound MP3
                    </p>
                    <p className="text-[10px] text-[#6B5B4E]">
                      + Galeri Foto HD &amp; Love Story
                    </p>
                  </div>
                </div>
                <div className="flex items-end gap-0.5 h-4 shrink-0 px-1">
                  <span className="w-1 rounded-full bg-[#C89B57] animate-eq-1" />
                  <span className="w-1 rounded-full bg-[#A8763E] animate-eq-2" />
                  <span className="w-1 rounded-full bg-[#C89B57] animate-eq-3" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 5. TRANSPARANSI HARGA (ALL-INCLUSIVE) ==================== */}
        <section
          className="py-14 border-t border-[#E5DDD5] scroll-mt-20"
          id="harga"
        >
          <div
            data-aos="zoom-in-up"
            className="rounded-[32px] overflow-hidden border border-[#E5DDD5] bg-white shadow-xs grid grid-cols-1 lg:grid-cols-12"
          >
            {/* Left Espresso Summary */}
            <div
              data-aos="fade-right"
              data-aos-delay="100"
              className="lg:col-span-5 bg-[#2C2018] text-white p-7 sm:p-10 flex flex-col justify-between gap-6"
            >
              <div className="space-y-4">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-semibold text-[#E5C27A]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Transparan · Tanpa Biaya Tersembunyi
                </div>
                <h2 className="font-serif-display text-3xl sm:text-4xl font-bold leading-tight">
                  Bayar Sekali, Sesuai Tema Pilihan
                </h2>
                <p className="text-sm text-white/75 leading-relaxed">
                  Tidak perlu bingung pilih paket bertingkat. Setiap tema di
                  katalog Invitaa sudah langsung membuka seluruh fitur premium.
                </p>
              </div>

              <div className="space-y-4 pt-4 border-t border-white/15">
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-[#E5C27A] font-semibold">
                    Mulai Dari
                  </p>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="font-serif-display text-4xl font-bold">
                      {lowestPriceText}
                    </span>
                    <span className="text-xs text-white/65">
                      / aktif selamanya
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <Button
                    variant="gold"
                    className="flex-1 sm:flex-none px-6"
                    onClick={() => handleOpenOrder(activeHeroTheme)}
                  >
                    Pesan Sekarang
                  </Button>
                  <Button
                    variant="outline"
                    className="border-white/25 bg-transparent text-white hover:bg-white hover:text-[#2C2018]"
                    asChild
                  >
                    <a href="#tema">Pilih Tema</a>
                  </Button>
                </div>
              </div>
            </div>

            {/* Right All-Inclusive Checklist */}
            <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A8763E] mb-2">
                Semua Sudah Termasuk
              </p>
              <h3 className="font-serif-display text-2xl font-bold text-[#2C2018] mb-6">
                Fitur Lengkap Aktif di Semua Tema
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {ALL_INCLUSIVE_PERKS.map((perk, idx) => (
                  <div
                    key={perk}
                    data-aos="fade-up"
                    data-aos-delay={Math.min(idx * 45, 360)}
                    className="flex items-start gap-2.5 text-sm"
                  >
                    <span className="w-5 h-5 rounded-full bg-emerald-50 text-emerald-700 grid place-items-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-[#4A3B31] text-xs sm:text-sm leading-snug">
                      {perk}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 6. FAQ SECTION ==================== */}
        <section
          className="py-14 border-t border-[#E5DDD5] scroll-mt-20"
          id="kontak"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div data-aos="fade-right" className="lg:col-span-4 space-y-2">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A8763E]">
                Bantuan &amp; FAQ
              </p>
              <h2 className="font-serif-display text-3xl font-bold text-[#2C2018]">
                Pertanyaan yang Sering Diajukan
              </h2>
              <p className="text-sm text-[#6B5B4E] leading-relaxed">
                Masih ada hal yang ingin ditanyakan seputar pemesanan atau cara
                mengelola undangan digital di Invitaa?
              </p>
            </div>

            <div
              data-aos="fade-left"
              data-aos-delay="100"
              className="lg:col-span-8"
            >
              <Accordion
                type="single"
                collapsible
                defaultValue="item-1"
                className="space-y-3"
              >
                <AccordionItem
                  value="item-1"
                  className="border-[#E5DDD5] bg-white rounded-2xl px-1"
                >
                  <AccordionTrigger className="text-[#2C2018]">
                    Bagaimana alur pemesanan undangan di Invitaa?
                  </AccordionTrigger>
                  <AccordionContent className="text-[#6B5B4E]">
                    Pilih tema favoritmu di katalog, isi form pemesanan, lalu
                    tunggu verifikasi cepat dari Admin Invitaa. Setelah aktif,
                    kamu bisa langsung login ke Dashboard untuk mengisi data
                    mempelai, acara, galeri foto, musik, rekening, cek preview,
                    dan klik Publish.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem
                  value="item-2"
                  className="border-[#E5DDD5] bg-white rounded-2xl px-1"
                >
                  <AccordionTrigger className="text-[#2C2018]">
                    Apakah ada batasan jumlah tamu yang bisa diundang?
                  </AccordionTrigger>
                  <AccordionContent className="text-[#6B5B4E]">
                    Tidak ada batasan sama sekali. Kamu bisa menambahkan daftar
                    tamu dan membuat link personal dengan nama masing-masing
                    tamu sebanyak yang dibutuhkan tanpa biaya tambahan.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem
                  value="item-3"
                  className="border-[#E5DDD5] bg-white rounded-2xl px-1"
                >
                  <AccordionTrigger className="text-[#2C2018]">
                    Apakah amplop digital dikenakan potongan komisi?
                  </AccordionTrigger>
                  <AccordionContent className="text-[#6B5B4E]">
                    0% potongan! Tamu langsung menyalin nomor rekening pribadi
                    yang kamu cantumkan di Dashboard, sehingga seluruh dana
                    hadiah langsung masuk 100% ke rekeningmu.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem
                  value="item-4"
                  className="border-[#E5DDD5] bg-white rounded-2xl px-1"
                >
                  <AccordionTrigger className="text-[#2C2018]">
                    Bisakah data undangan diubah lagi setelah di-publish?
                  </AccordionTrigger>
                  <AccordionContent className="text-[#6B5B4E]">
                    Tentu bisa! Kamu bebas mengedit detail mempelai, jadwal
                    acara, love story, foto galeri, maupun rekening kapan saja
                    dari Dashboard, mengecek tampilannya lewat Preview
                    multi-device, bahkan melakukan Unpublish sementara jika
                    diperlukan.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>
          </div>
        </section>

        {/* ==================== 7. EDITORIAL CTA BANNER ==================== */}
        <section className="py-10">
          <div
            data-aos="zoom-in"
            className="relative overflow-hidden rounded-[32px] bg-[#2C2018] text-white p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-6"
          >
            <div className="pointer-events-none absolute -right-24 -top-24 w-80 h-80 rounded-full bg-[#C89B57]/25 blur-3xl animate-aura-pulse" />
            <div className="relative z-10 space-y-2 text-center md:text-left">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#E5C27A]">
                Mulai Hari Spesialmu
              </p>
              <h2 className="font-serif-display text-2xl sm:text-4xl font-bold leading-tight">
                Siap Membuat Undangan Pernikahan Impian?
              </h2>
              <p className="text-white/75 text-sm sm:text-base max-w-xl">
                Pilih dari {themes.length} tema eksklusif Invitaa dan mulai
                personalisasi undanganmu hari ini.
              </p>
            </div>
            <div className="relative z-10 flex flex-wrap gap-3 shrink-0">
              <Button
                variant="gold"
                size="lg"
                className="px-7"
                onClick={() => handleOpenOrder(activeHeroTheme)}
              >
                <Heart className="w-4 h-4" />
                Buat Undangan Sekarang
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* ==================== EDITORIAL FOOTER ==================== */}
      <footer
        data-aos="fade-up"
        className="mt-10 border-t border-[#E5DDD5] bg-white/70"
      >
        <div className="max-w-[1320px] mx-auto px-5 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5 space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#2C2018] text-[#E5C27A] grid place-items-center">
                <Crown className="w-4 h-4" />
              </div>
              <span className="font-serif-display text-xl font-bold text-[#2C2018]">
                In<span className="text-[#C89B57]">vitaa</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#6B5B4E] max-w-sm leading-relaxed">
              Platform undangan pernikahan digital dengan desain adat Nusantara
              hingga modern luxury. Praktis dikelola, elegan dibagikan.
            </p>
          </div>

          <div className="md:col-span-4 space-y-2 text-xs sm:text-sm">
            <p className="font-bold text-[#2C2018]">Navigasi</p>
            <div className="grid grid-cols-2 gap-1.5 text-[#6B5B4E]">
              <a href="#cara-kerja" className="hover:text-[#A8763E] transition">
                Cara Kerja
              </a>
              <a href="#tema" className="hover:text-[#A8763E] transition">
                Katalog Tema
              </a>
              <a href="#fitur" className="hover:text-[#A8763E] transition">
                Fitur Lengkap
              </a>
              <a href="#harga" className="hover:text-[#A8763E] transition">
                Harga
              </a>
              <a href="#kontak" className="hover:text-[#A8763E] transition">
                FAQ
              </a>
            </div>
          </div>

          <div className="md:col-span-3 space-y-2 text-xs sm:text-sm">
            <p className="font-bold text-[#2C2018]">Akses Cepat</p>
            <div className="flex flex-col gap-1.5 text-[#6B5B4E]">
              {authUser ? (
                <Link
                  to={authUser.role === "admin" ? "/admin" : "/customer"}
                  className="hover:text-[#A8763E] font-medium transition"
                >
                  Dashboard ({authUser.name})
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="hover:text-[#A8763E] font-medium transition"
                >
                  Masuk / Login Akun
                </Link>
              )}
              <Link
                to="/daftar"
                className="hover:text-[#A8763E] font-medium transition"
              >
                Pesan Undangan
              </Link>
            </div>
          </div>
        </div>

        <div className="border-t border-[#E5DDD5] py-4 text-center text-xs text-[#8C7868]">
          &copy; 2026 <strong className="text-[#2C2018]">Invitaa</strong>.
          Seluruh hak cipta dilindungi.
        </div>
      </footer>

      {/* ==================== MODAL APPLE DEVICE PREVIEW ==================== */}
      {previewTheme && (() => {
        const isModalPhone = windowWidth < 768
        const spec = MODAL_FRAME_SPECS[effectiveModalDevice]
        const modalAvailW = Math.max(240, modalStageSize.width - 48)
        const modalAvailH = Math.max(240, modalStageSize.height - 32)
        const modalFitScale = Math.min(
          1,
          modalAvailW / spec.width,
          modalAvailH / spec.height
        )
        const modalScale = modalZoomMode === "actual" ? 1 : modalFitScale
        const modalFitPct = Math.round(modalFitScale * 100)

        return (
          <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex">
            {/* Left Sidebar Controls (Tablet & Desktop — zero top navbar stealing height) */}
            {!isModalPhone && (
              <aside
                className={`relative z-40 h-full shrink-0 bg-slate-900/95 border-r border-white/10 text-white flex flex-col justify-between transition-all duration-300 ${modalSidebarCollapsed ? "w-16 px-2 py-4" : "w-60 px-4 py-5"
                  }`}
              >
                <div className="space-y-5 min-w-0">
                  <div
                    className={`flex items-center ${modalSidebarCollapsed
                        ? "justify-center"
                        : "justify-between gap-2"
                      }`}
                  >
                    {!modalSidebarCollapsed && (
                      <div className="min-w-0">
                        <h3 className="font-serif-display font-bold text-base truncate text-white">
                          {previewTheme.title}
                        </h3>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {previewTheme.categoryName}
                        </p>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => setModalSidebarCollapsed((p) => !p)}
                      title={
                        modalSidebarCollapsed ? "Buka sidebar" : "Lipat sidebar"
                      }
                      aria-label={
                        modalSidebarCollapsed ? "Buka sidebar" : "Lipat sidebar"
                      }
                      className="w-8 h-8 rounded-lg bg-white/8 hover:bg-white/15 text-slate-300 hover:text-white grid place-items-center transition shrink-0 cursor-pointer"
                    >
                      {modalSidebarCollapsed ? (
                        <PanelLeftOpen className="w-4 h-4" />
                      ) : (
                        <PanelLeftClose className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  {!modalSidebarCollapsed && (
                    <div className="rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-[11px] text-slate-300">
                      <span className="text-slate-400 block text-[10px] uppercase tracking-wider">
                        Simulasi Tamu
                      </span>
                      <span className="font-semibold text-[#E5C27A] truncate block mt-0.5">
                        {appliedGuest}
                      </span>
                    </div>
                  )}

                  {/* Vertical Device Switcher */}
                  <div className="space-y-1.5">
                    {!modalSidebarCollapsed && (
                      <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                        Perangkat
                      </p>
                    )}
                    <div className="space-y-1">
                      {(
                        [
                          { id: "mobile" as const, Icon: Smartphone },
                          { id: "tablet" as const, Icon: Tablet },
                          ...(windowWidth >= 1024
                            ? [{ id: "desktop" as const, Icon: Laptop }]
                            : []),
                        ] as const
                      ).map(({ id, Icon }) => {
                        const active = effectiveModalDevice === id
                        const itemSpec = MODAL_FRAME_SPECS[id]
                        return (
                          <button
                            key={id}
                            type="button"
                            title={`${itemSpec.label} (${itemSpec.screenLabel})`}
                            onClick={() => setModalDevice(id)}
                            className={`w-full flex items-center ${modalSidebarCollapsed
                                ? "justify-center h-10 rounded-xl"
                                : "justify-between px-3 py-2.5 rounded-xl"
                              } text-xs font-semibold transition cursor-pointer ${active
                                ? "bg-[#C89B57] text-slate-950 shadow-sm"
                                : "text-slate-300 hover:text-white hover:bg-white/10"
                              }`}
                          >
                            <span className="inline-flex items-center gap-2 min-w-0">
                              <Icon className="w-4 h-4 shrink-0" />
                              {!modalSidebarCollapsed && (
                                <span className="truncate">
                                  {itemSpec.label}
                                </span>
                              )}
                            </span>
                            {!modalSidebarCollapsed && (
                              <span
                                className={`text-[10px] font-mono ${active
                                    ? "text-slate-900/75"
                                    : "text-slate-500"
                                  }`}
                              >
                                {itemSpec.screenLabel}
                              </span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Scale Mode Toggle */}
                  {!modalSidebarCollapsed && (
                    <div className="space-y-1.5">
                      <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                        Skala Frame
                      </p>
                      <div className="grid grid-cols-2 gap-1 rounded-xl bg-white/8 p-1 border border-white/10">
                        <button
                          type="button"
                          onClick={() => setModalZoomMode("fit")}
                          className={`rounded-lg py-1.5 text-[11px] font-semibold transition cursor-pointer ${modalZoomMode === "fit"
                              ? "bg-white text-slate-950 shadow-xs"
                              : "text-slate-300 hover:text-white"
                            }`}
                        >
                          Fit ({modalFitPct}%)
                        </button>
                        <button
                          type="button"
                          onClick={() => setModalZoomMode("actual")}
                          className={`rounded-lg py-1.5 text-[11px] font-semibold transition cursor-pointer ${modalZoomMode === "actual"
                              ? "bg-white text-slate-950 shadow-xs"
                              : "text-slate-300 hover:text-white"
                            }`}
                        >
                          100% Asli
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2 pt-4 border-t border-white/10">
                  {!modalSidebarCollapsed ? (
                    <Button
                      variant="gold"
                      size="sm"
                      className="w-full rounded-xl"
                      onClick={() => {
                        const chosen = previewTheme
                        setPreviewTheme(null)
                        handleOpenOrder(chosen)
                      }}
                    >
                      Pesan Tema Ini
                    </Button>
                  ) : (
                    <button
                      type="button"
                      title="Pesan Tema Ini"
                      onClick={() => {
                        const chosen = previewTheme
                        setPreviewTheme(null)
                        handleOpenOrder(chosen)
                      }}
                      className="w-full h-10 rounded-xl bg-[#C89B57] text-slate-950 grid place-items-center cursor-pointer"
                    >
                      <Heart className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    aria-label="Tutup preview"
                    title="Tutup preview"
                    onClick={() => setPreviewTheme(null)}
                    className={`w-full flex items-center ${modalSidebarCollapsed
                        ? "justify-center h-10 rounded-xl"
                        : "justify-center gap-1.5 py-2 rounded-xl"
                      } bg-white/10 hover:bg-red-500 text-white text-xs font-semibold transition cursor-pointer`}
                  >
                    <X className="w-4 h-4" />
                    {!modalSidebarCollapsed && <span>Tutup Preview</span>}
                  </button>
                </div>
              </aside>
            )}

            {/* Mobile Screen Floating Close & CTA Pill (full 100dvh canvas) */}
            {isModalPhone && (
              <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-slate-900/90 backdrop-blur-md border border-white/15 p-1.5 shadow-xl text-white text-xs">
                <button
                  type="button"
                  onClick={() => {
                    const chosen = previewTheme
                    setPreviewTheme(null)
                    handleOpenOrder(chosen)
                  }}
                  className="rounded-full bg-[#C89B57] text-slate-950 px-3.5 py-1.5 font-semibold cursor-pointer"
                >
                  Pesan Tema Ini
                </button>
                <button
                  type="button"
                  aria-label="Tutup preview"
                  onClick={() => setPreviewTheme(null)}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-red-500 text-white grid place-items-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Hardware Stage (proportional scaling preserves real mobile 390x840 height) */}
            <div
              ref={modalStageRef}
              className={`flex-1 h-full min-w-0 flex ${isModalPhone
                  ? "p-0 overflow-hidden bg-black"
                  : `${modalZoomMode === "actual" ? "overflow-auto" : "overflow-hidden"} p-4 bg-[radial-gradient(ellipse_at_top,_#1e293b_0%,_#090d16_65%,_#03050a_100%)]`
                }`}
            >
              <div
                className={`relative shrink-0 animate-modal-pop ${isModalPhone ? "w-full h-full" : "m-auto"}`}
                style={
                  isModalPhone
                    ? undefined
                    : {
                        width: spec.width * modalScale,
                        height: spec.height * modalScale,
                      }
                }
              >
                <div
                  className="relative flex flex-col items-center"
                  style={
                    isModalPhone
                      ? { width: "100%", height: "100%" }
                      : {
                          width: spec.width,
                          height: spec.height,
                          transform: `scale(${modalScale})`,
                          transformOrigin: "top left",
                        }
                  }
                >
                  <div
                    className={`relative flex-1 min-h-0 flex flex-col transition-all duration-300 ${isModalPhone
                        ? "w-full h-full bg-black"
                        : effectiveModalDevice === "mobile"
                          ? "w-full rounded-[50px] p-[3px] bg-gradient-to-b from-[#635e59] via-[#2b2927] to-[#4b4743] shadow-2xl"
                          : effectiveModalDevice === "tablet"
                            ? "w-full rounded-[32px] p-[3px] bg-gradient-to-b from-[#51555e] via-[#22242a] to-[#3a3d45] shadow-2xl"
                            : "w-[93%] rounded-t-[20px] p-[2.5px] pb-0 bg-gradient-to-b from-[#626670] via-[#2c2f36] to-[#1c1e24] shadow-2xl"
                      }`}
                  >
                    <div
                      className={`relative w-full h-full flex flex-col ${isModalPhone
                          ? "bg-black"
                          : effectiveModalDevice === "mobile"
                            ? "rounded-[47px] bg-[#08080a] p-[10px]"
                            : effectiveModalDevice === "tablet"
                              ? "rounded-[29px] bg-[#08080a] p-[14px]"
                              : "rounded-t-[18px] bg-[#08080a] p-[10px] pb-[6px]"
                        }`}
                    >
                      <div
                        className={`relative w-full flex-1 min-h-0 overflow-hidden bg-black ${isModalPhone
                            ? ""
                            : effectiveModalDevice === "mobile"
                              ? "rounded-[38px]"
                              : effectiveModalDevice === "tablet"
                                ? "rounded-[18px]"
                                : "rounded-[8px]"
                          }`}
                      >
                        {!isModalPhone && effectiveModalDevice === "mobile" && (
                          <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 z-20 w-[100px] h-[25px] rounded-full bg-black" />
                        )}
                        {!isModalPhone && effectiveModalDevice === "desktop" && (
                          <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 z-20 w-[110px] h-[16px] rounded-b-[10px] bg-[#08080a]" />
                        )}
                        <iframe
                          key={`${previewTheme.id}-${appliedGuest}`}
                          src={`${previewTheme.path}?to=${encodeURIComponent(appliedGuest)}`}
                          title={previewTheme.title}
                          onLoad={(e) => {
                            const doc = e.currentTarget.contentDocument
                            if (doc && !doc.getElementById("wv-hide-scrollbar")) {
                              const styleEl = doc.createElement("style")
                              styleEl.id = "wv-hide-scrollbar"
                              styleEl.textContent =
                                "html,body,*{-ms-overflow-style:none!important;scrollbar-width:none!important;}html::-webkit-scrollbar,body::-webkit-scrollbar,*::-webkit-scrollbar{display:none!important;width:0!important;height:0!important;}"
                              doc.head?.appendChild(styleEl)
                            }
                            window.requestAnimationFrame(() => {
                              setModalIframeReady(true)
                            })
                          }}
                          className={`w-full h-full border-0 block transition-opacity duration-500 ${
                            modalIframeReady ? "opacity-100" : "opacity-0"
                          }`}
                        />
                        <InvitationLoader
                          visible={!modalIframeReady}
                          variant="dark"
                          eyebrow="Preview Tema"
                          title={previewTheme.title}
                          subtitle="Menyiapkan pratinjau undangan..."
                        />
                        {!isModalPhone &&
                          (effectiveModalDevice === "mobile" ||
                            effectiveModalDevice === "tablet") && (
                            <div
                              className={`pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 z-20 h-[4px] rounded-full bg-white/70 ${effectiveModalDevice === "mobile"
                                  ? "w-[120px]"
                                  : "w-[144px]"
                                }`}
                            />
                          )}
                      </div>
                      {!isModalPhone && effectiveModalDevice === "desktop" && (
                        <p className="text-[9px] font-medium uppercase tracking-[0.24em] text-white/30 text-center pt-1.5 pb-0.5 select-none">
                          MacBook Pro
                        </p>
                      )}
                    </div>
                  </div>

                  {!isModalPhone && effectiveModalDevice === "desktop" && (
                    <div className="w-full flex flex-col items-center shrink-0 pointer-events-none">
                      <div className="w-[84%] h-[5px] bg-gradient-to-r from-[#14151a] via-[#2c2f37] to-[#14151a]" />
                      <div className="relative w-full h-[16px] rounded-b-[14px] rounded-t-[2px] bg-gradient-to-b from-[#9498a1] via-[#5d616a] to-[#32353c] shadow-2xl flex justify-center">
                        <div className="w-[120px] h-[5px] rounded-b-full bg-gradient-to-b from-[#2b2d34] to-[#4a4e57]" />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )
      })()}

      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-7 left-1/2 z-50 bg-[#2C2018] text-white border border-[#C89B57]/40 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold shadow-xl flex items-center gap-2 animate-toast-up">
          <CheckCircle2 className="w-4 h-4 text-[#E5C27A]" />
          <span>{toastMsg}</span>
        </div>
      )}

      <LogoutConfirmDialog
        open={logoutDialogOpen}
        onOpenChange={setLogoutDialogOpen}
        onConfirm={() => {
          clearTokens()
          setInvitation(DEFAULT_INVITATION)
          setAuthUserState(null)
        }}
      />
    </div>
  )
}
