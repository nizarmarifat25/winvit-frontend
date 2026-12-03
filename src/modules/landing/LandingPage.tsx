import { useState, useEffect, useMemo } from "react"
import { Link, useNavigate } from "react-router-dom"
import AOS from "aos"
import "aos/dist/aos.css"
import { useWinvit } from "@/context/WinvitContext"
import type { ThemeItem } from "@/types/winvit"
import { DEFAULT_INVITATION } from "@/data/themes"
import { LogoutConfirmDialog } from "@/components/LogoutConfirmDialog"
import { BrandLogo } from "@/components/BrandLogo"
import { Button } from "@/components/ui/button"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { FeaturesShowcase } from "./components/FeaturesShowcase"
import { ThemeCatalogCard } from "./components/ThemeCatalogCard"
import {
  ThemePreviewModal,
  type PreviewDeviceMode,
} from "./components/ThemePreviewModal"
import {
  ArrowRight,
  CalendarHeart,
  Check,
  CheckCircle2,
  Eye,
  Gift,
  Heart,
  Images,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Music,
  QrCode,
  Send,
  ShieldCheck,
  UserCheck,
  X,
} from "lucide-react"
import { getAuthUser, clearTokens, type AuthUser } from "@/lib/api"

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
    title: "Pilih Tema & Bayar QRIS",
    desc: "Jelajahi katalog tema adat Nusantara hingga modern luxury, isi data singkat, lalu selesaikan pembayaran QRIS dengan cepat.",
  },
  {
    step: "02",
    title: "Lengkapi di Dashboard",
    desc: "Atur profil mempelai, jadwal acara, galeri foto HD, kisah cinta, musik latar, amplop digital, hingga FAQ langsung dari HP atau laptop.",
  },
  {
    step: "03",
    title: "Preview & Sebar ke Tamu",
    desc: "Cek tampilan di iPhone, iPad, dan laptop, klik Publish, lalu kirim link nama tamu personal tanpa batas langsung lewat WhatsApp.",
  },
]

const FAQ_ITEMS = [
  {
    id: "item-1",
    num: "01",
    q: "Bagaimana alur pemesanan di Invitaa?",
    a: "Pilih tema di katalog, isi data singkat, lalu selesaikan pembayaran QRIS. Setelah aktif, langsung login ke Dashboard untuk melengkapi data undangan dan klik Publish.",
  },
  {
    id: "item-2",
    num: "02",
    q: "Apakah ada batas jumlah tamu yang bisa diundang?",
    a: "Tidak ada batasan. Kamu bebas membuat link personal dengan nama masing-masing tamu tanpa batas kuota dan tanpa biaya tambahan.",
  },
  {
    id: "item-3",
    num: "03",
    q: "Apakah amplop digital dikenakan potongan komisi?",
    a: "0% potongan. Tamu langsung menyalin nomor rekening bank atau e-wallet pribadimu sehingga 100% dana hadiah masuk langsung ke rekeningmu.",
  },
  {
    id: "item-4",
    num: "04",
    q: "Bisakah data undangan diubah setelah di-publish?",
    a: "Bisa kapan saja. Detail mempelai, jadwal acara, galeri foto, musik, rekening, hingga FAQ bisa diedit bebas dari Dashboard, termasuk Unpublish sementara.",
  },
  {
    id: "item-5",
    num: "05",
    q: "Berapa lama masa aktif undangan digitalnya?",
    a: "Aktif selamanya dengan sekali bayar sesuai tema pilihan—tanpa biaya bulanan atau perpanjangan.",
  },
]

const MARQUEE_ITEMS = [
  "Adat Nusantara & Modern Luxury",
  "Unlimited Nama Tamu Personal",
  "Amplop Digital 0% Potongan",
  "Aktif Selamanya · Sekali Bayar",
  "Preview iPhone, iPad & MacBook",
  "RSVP & Buku Tamu Real-Time",
  "Backsound MP3 & Galeri HD",
]

function SectionCurve({
  top,
  bottom,
  variant = "arch",
  goldLine = "rgba(200, 155, 87, 0.34)",
}: {
  top: string
  bottom: string
  variant?: "arch" | "dip"
  goldLine?: string
}) {
  const fillPath =
    variant === "arch"
      ? "M0,54 L0,34 Q720,-18 1440,34 L1440,54 Z"
      : "M0,54 L0,8 Q720,60 1440,8 L1440,54 Z"
  const strokePath =
    variant === "arch"
      ? "M0,34 Q720,-18 1440,34"
      : "M0,8 Q720,60 1440,8"

  return (
    <div
      aria-hidden="true"
      style={{ backgroundColor: top }}
      className="w-full overflow-hidden leading-none select-none -my-px"
    >
      <svg
        viewBox="0 0 1440 54"
        preserveAspectRatio="none"
        className="block w-full h-8 sm:h-12"
      >
        <path d={fillPath} fill={bottom} />
        <path
          d={strokePath}
          fill="none"
          stroke={goldLine}
          strokeWidth="1.25"
        />
      </svg>
    </div>
  )
}

export default function LandingPage() {
  const { themes, setInvitation } = useWinvit()
  const navigate = useNavigate()

  const [authUser, setAuthUserState] = useState<AuthUser | null>(() =>
    getAuthUser()
  )
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activeHowStep, setActiveHowStep] = useState(0)

  // Hero interactive theme showcase
  const heroThemes = useMemo(() => themes.slice(0, 4), [themes])
  const [heroThemeIdx, setHeroThemeIdx] = useState(0)
  const [heroPaused, setHeroPaused] = useState(false)
  const activeHeroTheme = heroThemes[heroThemeIdx] || themes[0]
  const prevHeroIdx =
    heroThemes.length > 1
      ? (heroThemeIdx - 1 + heroThemes.length) % heroThemes.length
      : 0
  const nextHeroIdx =
    heroThemes.length > 1 ? (heroThemeIdx + 1) % heroThemes.length : 0
  const prevHeroTheme = heroThemes[prevHeroIdx]
  const nextHeroTheme = heroThemes[nextHeroIdx]

  // Curated featured themes for Landing Page (8 themes = 2 full rows of 4 across categories)
  const appliedGuest = "Bapak / Ibu / Saudara/i"
  const featuredThemes = useMemo(() => {
    const priorityIds = [
      "velvet-bordeaux",
      "garden-picnic",
      "sunda-siger",
      "aurora",
      "sketchbook-doodle",
      "melati-prada",
      "emerald",
      "kraton",
    ]
    const picked: ThemeItem[] = []
    for (const id of priorityIds) {
      const found = themes.find((t) => t.id === id)
      if (found) picked.push(found)
    }
    for (const t of themes) {
      if (picked.length >= 8) break
      if (!picked.some((p) => p.id === t.id)) picked.push(t)
    }
    return picked.slice(0, 8)
  }, [themes])

  // Device Preview Modal
  const [previewTheme, setPreviewTheme] = useState<ThemeItem | null>(null)
  const [modalDevice, setModalDevice] = useState<PreviewDeviceMode>("mobile")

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
    const onResize = () => {
      if (window.innerWidth >= 768) setMobileMenuOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false)
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onResize)
    window.addEventListener("keydown", onKeyDown)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onResize)
      window.removeEventListener("keydown", onKeyDown)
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

  const openThemePreview = (
    theme: ThemeItem,
    preferred: PreviewDeviceMode = "mobile"
  ) => {
    setModalDevice(preferred)
    setPreviewTheme(theme)
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F1] text-[#2C2018] overflow-x-clip">
      {/* ==================== NAVBAR ==================== */}
      <header
        className={`sticky top-0 z-40 w-full transition-all duration-300 ${scrolled || mobileMenuOpen
            ? "bg-[#FAF6F1]/95 backdrop-blur-xl border-b border-[#E5DDD5] shadow-[0_6px_24px_rgba(44,32,24,0.06)]"
            : "bg-transparent border-b border-transparent"
          }`}
      >
        <div className="max-w-[1320px] mx-auto px-5 sm:px-6 h-[74px] flex items-center justify-between gap-4">
          <a
            href="#home"
            className="flex items-center group shrink-0 transition-opacity hover:opacity-90"
            aria-label="Invitaa.id Beranda"
          >
            <BrandLogo variant="light" className="h-9 sm:h-10 w-auto" />
          </a>

          <ul className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#6B5B4E]">
            <li>
              <a href="#cara-kerja" className="hover:text-[#2C2018] transition">
                Cara Kerja
              </a>
            </li>
            <li>
              <Link to="/tema" className="hover:text-[#2C2018] transition">
                Katalog Tema
              </Link>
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
            aria-label={mobileMenuOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            className="md:hidden relative w-10 h-10 rounded-xl text-[#2C2018] hover:bg-[#F2ECE4] active:scale-90 transition-all duration-200 grid place-items-center cursor-pointer"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            <Menu
              className={`w-6 h-6 absolute transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${mobileMenuOpen
                  ? "opacity-0 rotate-90 scale-75"
                  : "opacity-100 rotate-0 scale-100"
                }`}
            />
            <X
              className={`w-6 h-6 absolute transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${mobileMenuOpen
                  ? "opacity-100 rotate-0 scale-100"
                  : "opacity-0 -rotate-90 scale-75"
                }`}
            />
          </button>
        </div>

        {/* Animated Mobile Dropdown Drawer (zero layout shift + smooth show & hide) */}
        <div
          id="mobile-nav-drawer"
          aria-hidden={!mobileMenuOpen}
          className={`md:hidden absolute inset-x-0 top-full grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${mobileMenuOpen
              ? "grid-rows-[1fr] opacity-100 pointer-events-auto"
              : "grid-rows-[0fr] opacity-0 pointer-events-none"
            }`}
        >
          <div className="overflow-hidden">
            <div
              className={`bg-[#FAF6F1]/98 backdrop-blur-xl border-b border-[#E5DDD5] px-6 pt-3 pb-5 flex flex-col gap-1 shadow-[0_24px_48px_-12px_rgba(44,32,24,0.18)] text-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${mobileMenuOpen ? "translate-y-0" : "-translate-y-3"
                }`}
            >
              {[
                { href: "#cara-kerja", label: "Cara Kerja", isRoute: false },
                { href: "/tema", label: `Katalog Tema (${themes.length})`, isRoute: true },
                { href: "#fitur", label: "Fitur", isRoute: false },
                { href: "#harga", label: "Harga", isRoute: false },
                { href: "#kontak", label: "FAQ", isRoute: false },
              ].map((item, idx) => {
                const navClasses = `font-medium py-2.5 px-2 -mx-2 rounded-xl border-b border-[#ECE3D8]/80 text-[#2C2018] hover:bg-white/70 hover:text-[#A8763E] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${mobileMenuOpen
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 -translate-y-2"
                  }`
                const navStyle = {
                  transitionDelay: mobileMenuOpen ? `${idx * 35}ms` : "0ms",
                }
                return item.isRoute ? (
                  <Link
                    key={item.href}
                    to={item.href}
                    tabIndex={mobileMenuOpen ? 0 : -1}
                    onClick={() => setMobileMenuOpen(false)}
                    style={navStyle}
                    className={navClasses}
                  >
                    {item.label}
                  </Link>
                ) : (
                  <a
                    key={item.href}
                    href={item.href}
                    tabIndex={mobileMenuOpen ? 0 : -1}
                    onClick={() => setMobileMenuOpen(false)}
                    style={navStyle}
                    className={navClasses}
                  >
                    {item.label}
                  </a>
                )
              })}

              <div
                style={{
                  transitionDelay: mobileMenuOpen ? "185ms" : "0ms",
                }}
                className={`pt-2 flex flex-col gap-2 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${mobileMenuOpen
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 -translate-y-2"
                  }`}
              >
                {authUser ? (
                  <div className="flex items-center justify-between gap-2 py-1">
                    <Link
                      to={authUser.role === "admin" ? "/admin" : "/customer"}
                      tabIndex={mobileMenuOpen ? 0 : -1}
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#A8763E] hover:underline"
                    >
                      <LayoutDashboard className="w-4 h-4" />
                      Dashboard ({authUser.name})
                    </Link>
                    <button
                      type="button"
                      tabIndex={mobileMenuOpen ? 0 : -1}
                      onClick={() => {
                        setMobileMenuOpen(false)
                        setLogoutDialogOpen(true)
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-red-600 hover:underline cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Logout
                    </button>
                  </div>
                ) : (
                  <Link
                    to="/login"
                    tabIndex={mobileMenuOpen ? 0 : -1}
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center gap-1.5 font-semibold py-1.5 text-[#A8763E] hover:underline"
                  >
                    <LogIn className="w-4 h-4" />
                    Masuk / Login
                  </Link>
                )}

                <Button
                  variant="gold"
                  tabIndex={mobileMenuOpen ? 0 : -1}
                  className="mt-1 h-11 rounded-xl"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    handleOpenOrder(activeHeroTheme)
                  }}
                >
                  <UserCheck className="w-4 h-4" />
                  Pesan Undangan Sekarang
                </Button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Menu Backdrop Scrim (tap outside to dismiss smoothly) */}
      <div
        aria-hidden="true"
        onClick={() => setMobileMenuOpen(false)}
        className={`md:hidden fixed inset-0 z-30 bg-[#2C2018]/28 backdrop-blur-[2px] transition-opacity duration-300 ease-out ${mobileMenuOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
          }`}
      />

      <main className="w-full flex-1">
        {/* ==================== 1. FLAGSHIP EDITORIAL INTERACTIVE HERO ==================== */}
        <section
          className="relative w-full bg-[#FAF6F1] overflow-hidden"
          id="home"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-0 w-[560px] h-[560px] rounded-full bg-[radial-gradient(circle,_rgba(200,155,87,0.11)_0%,_transparent_70%)]"
          />
          <div className="relative z-10 max-w-[1320px] mx-auto px-5 sm:px-6 pt-6 sm:pt-10 pb-16 lg:pb-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-9 items-center">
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
                <Link to="/tema">
                  Lihat Katalog Tema
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>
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
                        className={`relative overflow-hidden rounded-xl px-2.5 py-2 text-left transition cursor-pointer ${active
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
          </div>
        </section>

        {/* ==================== EDITORIAL MARQUEE RIBBON ==================== */}
        <div
          aria-label="Keunggulan Invitaa"
          className="marquee-wrap relative w-full overflow-hidden bg-[#1D1510] border-y border-[#C89B57]/30 py-3.5 select-none"
        >
          <div className="animate-marquee-scroll items-center">
            {[0, 1].map((dupIdx) => (
              <div
                key={dupIdx}
                aria-hidden={dupIdx === 1}
                className="flex items-center shrink-0"
              >
                {MARQUEE_ITEMS.map((item) => (
                  <div
                    key={`${dupIdx}-${item}`}
                    className="flex items-center gap-6 px-6 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-[#FAF6F1]/85"
                  >
                    <span>{item}</span>
                    <span className="text-[#E5C27A] text-[9px]">◆</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* ==================== 2. CARA KERJA (INTERACTIVE EDITORIAL STEPPER) ==================== */}
        <section
          className="w-full bg-[#FFFDF9] py-16 sm:py-20 scroll-mt-20"
          id="cara-kerja"
        >
          <div className="max-w-[1320px] mx-auto px-5 sm:px-6">
          <div data-aos="fade-up" className="mb-9">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#A8763E]">
              Alur Praktis
            </p>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#2C2018] mt-1.5">
              Siap Sebar dalam{" "}
              <em className="text-[#A8763E] italic font-semibold">
                3 Langkah Simpel
              </em>
            </h2>
          </div>

          <div
            data-aos="fade-up"
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch"
          >
            {/* Left: Interactive 3-Step Timeline Rail */}
            <div className="lg:col-span-6 relative flex flex-col justify-between gap-3">
              {/* Vertical hairline rail connecting steps on desktop */}
              <div
                aria-hidden="true"
                className="hidden sm:block pointer-events-none absolute left-[35px] top-10 bottom-10 w-px bg-gradient-to-b from-[#E5DDD5] via-[#C89B57]/45 to-[#E5DDD5]"
              />

              {HOW_IT_WORKS.map(({ step, title, desc }, idx) => {
                const isActive = activeHowStep === idx
                return (
                  <button
                    key={step}
                    type="button"
                    onClick={() => setActiveHowStep(idx)}
                    aria-pressed={isActive}
                    className={`group relative w-full text-left rounded-2xl p-4 sm:p-5 border transition-all duration-300 cursor-pointer ${
                      isActive
                        ? "bg-white border-[#C89B57]/70 shadow-[0_18px_40px_-20px_rgba(44,32,24,0.22)]"
                        : "bg-white/45 border-[#E5DDD5]/70 hover:bg-white/85 hover:border-[#D5C7B8]"
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      {/* Step Number Badge */}
                      <div
                        className={`relative z-10 w-10 h-10 rounded-xl shrink-0 grid place-items-center font-serif-display text-sm font-bold transition-all duration-300 ${
                          isActive
                            ? "bg-[#2C2018] text-[#E5C27A] shadow-sm scale-105"
                            : "bg-[#FAF6F1] border border-[#E5DDD5] text-[#8C7868] group-hover:text-[#2C2018]"
                        }`}
                      >
                        {step}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <h3
                          className={`text-base font-bold transition-colors ${
                            isActive ? "text-[#2C2018]" : "text-[#4A3B31]"
                          }`}
                        >
                          {title}
                        </h3>

                        <p className="text-xs sm:text-sm text-[#6B5B4E] leading-relaxed">
                          {desc}
                        </p>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Right: Deep Espresso Live Product Preview Stage */}
            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[340px] sm:min-h-[370px] rounded-3xl overflow-hidden bg-[#211711] bg-gradient-to-br from-[#2C2018] via-[#211711] to-[#17100C] border border-[#C89B57]/25 p-5 sm:p-7 text-[#FAF6F1] shadow-[0_28px_64px_-24px_rgba(44,32,24,0.45)] flex flex-col justify-between">
                {/* Subtle golden architectural grid overlay (kept separate so it never overrides dark bg gradient) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 hero-stage-grid"
                />
                {/* Ambient warm spotlight */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-24 -right-20 w-72 h-72 rounded-full bg-[#C89B57]/16 blur-3xl"
                />

                {/* Stage Header */}
                <div className="relative z-10 flex items-center justify-between gap-2 pb-4 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 px-2.5 items-center rounded-full bg-[#C89B57]/18 border border-[#E5C27A]/35 text-[10px] font-bold tracking-[0.18em] uppercase text-[#E5C27A]">
                      Langkah {HOW_IT_WORKS[activeHowStep].step}
                    </span>
                    <span className="text-xs font-medium text-white/75 truncate">
                      {HOW_IT_WORKS[activeHowStep].title}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {HOW_IT_WORKS.map((item, idx) => (
                      <button
                        key={item.step}
                        type="button"
                        aria-label={`Lihat langkah ${item.step}`}
                        onClick={() => setActiveHowStep(idx)}
                        className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                          activeHowStep === idx
                            ? "w-6 bg-[#E5C27A]"
                            : "w-1.5 bg-white/25 hover:bg-white/45"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Dynamic Step Preview Canvas */}
                <div
                  key={activeHowStep}
                  className="relative z-10 my-auto py-5 animate-nf-fade-up"
                >
                  {activeHowStep === 0 && (
                    <div className="space-y-4">
                      {/* Mini Theme Strip using actual Invitaa thumbnails */}
                      <div className="grid grid-cols-3 gap-2.5">
                        {themes.slice(0, 3).map((t, i) => {
                          const selected = i === 0
                          return (
                            <div
                              key={t.id}
                              className={`relative rounded-2xl overflow-hidden border transition ${
                                selected
                                  ? "border-[#E5C27A] ring-2 ring-[#E5C27A]/30 scale-[1.02]"
                                  : "border-white/12 opacity-75"
                              }`}
                            >
                              <img
                                src={t.thumb}
                                alt={t.title}
                                className="w-full h-28 sm:h-32 object-cover"
                              />
                              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-2">
                                <p className="text-[10px] font-semibold text-white truncate">
                                  {t.title}
                                </p>
                              </div>
                              {selected && (
                                <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#C89B57] text-[#17100C] grid place-items-center shadow">
                                  <Check className="w-3 h-3 stroke-[3]" />
                                </span>
                              )}
                            </div>
                          )
                        })}
                      </div>

                      {/* Mini QRIS Checkout Slip */}
                      <div className="rounded-2xl bg-white/[0.07] border border-white/12 backdrop-blur-md p-3.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-[#FAF6F1] text-[#2C2018] grid place-items-center shrink-0">
                            <QrCode className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-white truncate">
                              Checkout QRIS Instan
                            </p>
                            <p className="text-[11px] text-white/60 truncate">
                              {themes[0]?.title || "Tema Pilihan"} · Aktif Selamanya
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-xs font-bold text-[#E5C27A]">
                          {themes[0]?.pricePromo || "Rp 99.000"}
                        </span>
                      </div>
                    </div>
                  )}

                  {activeHowStep === 1 && (
                    <div className="rounded-2xl bg-[#FAF6F1] text-[#2C2018] border border-white/15 p-4 sm:p-5 shadow-xl space-y-3.5">
                      {/* Mini Dashboard Tabs */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {[
                          { label: "Mempelai", Icon: Heart, active: true },
                          { label: "Acara", Icon: CalendarHeart, active: false },
                          { label: "Galeri", Icon: Images, active: false },
                          { label: "Rekening", Icon: Gift, active: false },
                        ].map(({ label, Icon: TabIcon, active }) => (
                          <span
                            key={label}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-semibold shrink-0 ${
                              active
                                ? "bg-[#2C2018] text-[#E5C27A]"
                                : "bg-white text-[#6B5B4E] border border-[#E5DDD5]"
                            }`}
                          >
                            <TabIcon className="w-3 h-3" />
                            {label}
                          </span>
                        ))}
                      </div>

                      {/* Mini Editor Fields */}
                      <div className="grid grid-cols-2 gap-2.5 text-left">
                        <div className="rounded-xl bg-white border border-[#E5DDD5] px-3 py-2">
                          <span className="block text-[9px] uppercase tracking-wider text-[#8C7868]">
                            Mempelai Pria
                          </span>
                          <span className="text-xs font-bold text-[#2C2018]">
                            Raka Pratama
                          </span>
                        </div>
                        <div className="rounded-xl bg-white border border-[#E5DDD5] px-3 py-2">
                          <span className="block text-[9px] uppercase tracking-wider text-[#8C7868]">
                            Mempelai Wanita
                          </span>
                          <span className="text-xs font-bold text-[#2C2018]">
                            Nadia Azzahra
                          </span>
                        </div>
                      </div>

                      {/* Mini Audio + Save Bar */}
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#6B5B4E]">
                          <Music className="w-3.5 h-3.5 text-[#A8763E]" />
                          Backsound MP3 &amp; Galeri siap
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3 h-3" />
                          Tersimpan
                        </span>
                      </div>
                    </div>
                  )}

                  {activeHowStep === 2 && (
                    <div className="space-y-3.5">
                      {/* Mini Live URL Bar */}
                      <div className="rounded-2xl bg-white/[0.07] border border-white/12 px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-[#E5C27A] truncate">
                          invitaa.id/u/raka-nadia?to=Bapak+Reza
                        </span>
                        <span className="inline-flex items-center gap-1 shrink-0 rounded-full bg-emerald-500/20 border border-emerald-400/30 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          Live
                        </span>
                      </div>

                      {/* Mini WhatsApp Personal Invitation Bubble */}
                      <div className="rounded-2xl bg-[#FAF6F1] text-[#2C2018] p-4 shadow-xl space-y-2.5 text-left">
                        <div className="flex items-center justify-between text-[10px] text-[#8C7868]">
                          <span className="font-semibold text-[#A8763E] uppercase tracking-wider">
                            Pesan Undangan Personal
                          </span>
                          <span>WhatsApp</span>
                        </div>
                        <p className="text-xs text-[#4A3B31] leading-relaxed">
                          Kepada Yth. <strong>Bapak Reza</strong>, tanpa
                          mengurangi rasa hormat kami mengundang Bapak/Ibu untuk
                          hadir di hari bahagia <strong>Raka &amp; Nadia</strong>.
                        </p>
                        <div className="flex items-center justify-between pt-1 border-t border-[#E5DDD5]">
                          <span className="text-[11px] text-[#6B5B4E]">
                            Unlimited custom nama tamu
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-lg bg-[#2C2018] text-[#E5C27A] px-2.5 py-1 text-[10px] font-semibold">
                            <Send className="w-3 h-3" />
                            Kirim WA
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Stage Footer CTA */}
                <div className="relative z-10 pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                  <span className="text-[11px] text-white/60">
                    {activeHowStep === 0 && "Pilih tema favoritmu di katalog"}
                    {activeHowStep === 1 && "Bisa diedit kapan saja sampai hari H"}
                    {activeHowStep === 2 && "Preview iPhone, iPad & MacBook Pro"}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenOrder(activeHeroTheme)}
                    className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[#C89B57] hover:bg-[#dfb253] text-[#17100C] px-3.5 py-1.5 text-xs font-bold transition cursor-pointer"
                  >
                    Mulai Sekarang
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
          </div>
        </section>

        <SectionCurve top="#FFFDF9" bottom="#F3ECE0" variant="arch" />

        {/* ==================== 3. KATALOG TEMA PILIHAN (#tema) ==================== */}
        <section
          className="relative w-full bg-[#F3ECE0] py-14 sm:py-18 scroll-mt-20"
          id="tema"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 section-dot-paper opacity-55"
          />
          <div className="relative z-10 max-w-[1320px] mx-auto px-5 sm:px-6">
          {/* Editorial Section Header */}
          <div
            data-aos="fade-up"
            className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#A8763E]">
                Koleksi Pilihan
              </p>
              <h2 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#2C2018] mt-1.5">
                Desain Undangan{" "}
                <em className="text-[#A8763E] italic font-semibold">
                  Terfavorit
                </em>
              </h2>
            </div>

            <Link
              to="/tema"
              className="group inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2.5 rounded-full bg-white border border-[#D8CCC0] text-xs sm:text-sm font-semibold text-[#2C2018] hover:border-[#2C2018] hover:bg-[#2C2018] hover:text-white transition"
            >
              <span>Lihat Semua {themes.length} Tema</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          {/* Curated 8-Theme 4-Column Boutique Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredThemes.map((theme, idx) => (
              <ThemeCatalogCard
                key={theme.id}
                theme={theme}
                index={idx}
                appliedGuest={appliedGuest}
                onPreview={openThemePreview}
                onOrder={handleOpenOrder}
              />
            ))}
          </div>

          {/* Editorial Full-Catalog Exploration Bar */}
          <div
            data-aos="fade-up"
            className="mt-9 relative overflow-hidden rounded-3xl bg-[#211711] bg-gradient-to-br from-[#2C2018] via-[#211711] to-[#17100C] border border-[#C89B57]/25 px-6 py-7 sm:px-9 sm:py-8 text-[#FAF6F1] shadow-[0_24px_54px_-24px_rgba(44,32,24,0.45)] flex flex-col lg:flex-row lg:items-center justify-between gap-6"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 hero-stage-grid"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 w-72 h-72 rounded-full bg-[#C89B57]/16 blur-3xl"
            />

            <div className="relative z-10 space-y-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#E5C27A]">
                  {Math.max(0, themes.length - featuredThemes.length)}+ Tema
                  Eksklusif Lainnya
                </p>
                <h3 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#FAF6F1] mt-1">
                  Jelajahi Semua Koleksi Tema Invitaa
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: "adat", label: "Adat Nusantara" },
                  { id: "luxury", label: "Dark & Luxury" },
                  { id: "editorial", label: "Editorial & Paper" },
                  { id: "nature", label: "Tropical & Boho" },
                ].map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/tema?category=${cat.id}`}
                    className="px-3 py-1 rounded-full bg-white/[0.08] hover:bg-white/[0.16] border border-white/15 text-[11px] font-medium text-white/85 hover:text-[#E5C27A] transition"
                  >
                    {cat.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="relative z-10 shrink-0">
              <Button
                variant="gold"
                size="lg"
                className="w-full sm:w-auto px-7 rounded-2xl group"
                asChild
              >
                <Link to="/tema">
                  Buka Katalog Lengkap ({themes.length})
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
            </div>
          </div>
          </div>
        </section>

        <SectionCurve top="#F3ECE0" bottom="#FFFDF9" variant="dip" />

        {/* ==================== 4. INTERACTIVE FEATURES SHOWCASE (#fitur) ==================== */}
        <FeaturesShowcase onToast={triggerToast} />

        <SectionCurve top="#FFFDF9" bottom="#F4ECE2" variant="arch" />

        {/* ==================== 5. TRANSPARANSI HARGA (ALL-INCLUSIVE) ==================== */}
        <section
          className="relative w-full bg-[#F4ECE2] py-16 sm:py-20 scroll-mt-20"
          id="harga"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 section-dot-paper opacity-45"
          />
          <div className="relative z-10 max-w-[1320px] mx-auto px-5 sm:px-6">
          <div
            data-aos="zoom-in-up"
            className="rounded-[32px] overflow-hidden border border-[#E5DDD5] bg-white shadow-[0_28px_64px_-28px_rgba(44,32,24,0.18)] grid grid-cols-1 lg:grid-cols-12"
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
                    <Link to="/tema">Pilih Tema</Link>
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
          </div>
        </section>

        <SectionCurve top="#F4ECE2" bottom="#FAF6F1" variant="dip" />

        {/* ==================== 6. FAQ SECTION ==================== */}
        <section
          className="w-full bg-[#FAF6F1] py-16 sm:py-20 scroll-mt-20"
          id="kontak"
        >
          <div className="max-w-[1320px] mx-auto px-5 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left Editorial Intro + Quick Highlights */}
            <div
              data-aos="fade-right"
              className="lg:col-span-4 lg:sticky lg:top-24 space-y-6"
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#A8763E]">
                  Bantuan &amp; FAQ
                </p>
                <h2 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#2C2018] leading-tight mt-1.5">
                  Pertanyaan yang{" "}
                  <em className="text-[#A8763E] italic font-semibold">
                    Sering Ditanyakan
                  </em>
                </h2>
              </div>

              <div className="space-y-2.5 pt-5 border-t border-[#E5DDD5]">
                {[
                  "Sekali bayar · Aktif selamanya",
                  "Bebas revisi kapan saja di Dashboard",
                  "Checkout QRIS cepat & praktis",
                ].map((point) => (
                  <div
                    key={point}
                    className="flex items-center gap-2.5 text-xs sm:text-sm text-[#4A3B31]"
                  >
                    <span className="w-4 h-4 rounded-full bg-[#FAF6F1] border border-[#C89B57]/60 text-[#A8763E] grid place-items-center shrink-0">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                    <span>{point}</span>
                  </div>
                ))}
              </div>

              <div className="pt-1">
                <Link
                  to="/tema"
                  className="group inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-[#D8CCC0] text-xs font-semibold text-[#2C2018] hover:border-[#2C2018] hover:bg-[#2C2018] hover:text-white transition"
                >
                  <span>Jelajahi Katalog Tema</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            </div>

            {/* Right Editorial Numbered Accordion */}
            <div
              data-aos="fade-left"
              data-aos-delay="80"
              className="lg:col-span-8"
            >
              <Accordion
                type="single"
                collapsible
                defaultValue="item-1"
                className="space-y-3"
              >
                {FAQ_ITEMS.map((item) => (
                  <AccordionItem key={item.id} value={item.id}>
                    <AccordionTrigger>
                      <span className="font-serif-display text-xs sm:text-sm font-bold text-[#A8763E] shrink-0 w-6">
                        {item.num}
                      </span>
                      <span className="leading-snug">{item.q}</span>
                    </AccordionTrigger>
                    <AccordionContent className="pl-9">
                      {item.a}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>
          </div>
        </section>
      </main>

      <SectionCurve
        top="#FAF6F1"
        bottom="#1B130E"
        variant="arch"
        goldLine="rgba(229, 194, 122, 0.48)"
      />

      {/* ==================== CLOSING CTA + EDITORIAL ATELIER FOOTER ==================== */}
      <footer className="relative overflow-hidden bg-[#1B130E] bg-gradient-to-b from-[#1B130E] via-[#17100C] to-[#120C09] text-[#FAF6F1]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hero-stage-grid opacity-80"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-[260px] rounded-full bg-[#C89B57]/14 blur-3xl"
        />

        {/* Integrated Closing CTA */}
        <div className="relative z-10 max-w-[1320px] mx-auto px-5 sm:px-6 pt-12 sm:pt-16 pb-12">
          <div
            data-aos="fade-up"
            className="flex flex-col md:flex-row items-center justify-between gap-7 text-center md:text-left"
          >
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#E5C27A]">
                Mulai Hari Spesialmu
              </p>
              <h2 className="font-serif-display text-3xl sm:text-4xl font-bold leading-tight text-[#FAF6F1]">
                Siap Membuat Undangan Pernikahan{" "}
                <em className="text-[#E5C27A] italic font-semibold">Impian?</em>
              </h2>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
              <Button
                variant="gold"
                size="lg"
                className="px-7 rounded-2xl"
                onClick={() => handleOpenOrder(activeHeroTheme)}
              >
                <Heart className="w-4 h-4" />
                Buat Undangan Sekarang
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="rounded-2xl border-white/20 bg-white/[0.04] text-[#FAF6F1] hover:bg-white hover:text-[#1B130E]"
                asChild
              >
                <Link to="/tema">Lihat Semua Tema</Link>
              </Button>
            </div>
          </div>

          {/* Signature Gold Diamond Hairline Divider */}
          <div
            aria-hidden="true"
            className="mt-12 flex items-center gap-4"
          >
            <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#C89B57]/40 to-[#C89B57]/40" />
            <span className="text-[#E5C27A] text-[10px]">◆</span>
            <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#C89B57]/40 to-[#C89B57]/40" />
          </div>
        </div>

        {/* Footer Links Grid */}
        <div className="relative z-10 max-w-[1320px] mx-auto px-5 sm:px-6 pb-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5 space-y-3">
            <a href="#home" className="inline-flex items-center" aria-label="Invitaa.id">
              <BrandLogo variant="dark" className="h-9 w-auto" />
            </a>
            <p className="text-xs sm:text-sm text-white/60 max-w-sm leading-relaxed">
              Platform undangan pernikahan digital dengan desain adat Nusantara
              hingga modern luxury. Praktis dikelola, elegan dibagikan.
            </p>
          </div>

          <div className="md:col-span-4 space-y-2.5 text-xs sm:text-sm">
            <p className="font-bold text-[#E5C27A] text-xs uppercase tracking-[0.18em]">
              Navigasi
            </p>
            <div className="grid grid-cols-2 gap-2 text-white/70">
              <a href="#cara-kerja" className="hover:text-[#E5C27A] transition">
                Cara Kerja
              </a>
              <Link to="/tema" className="hover:text-[#E5C27A] transition">
                Katalog Tema
              </Link>
              <a href="#fitur" className="hover:text-[#E5C27A] transition">
                Fitur Lengkap
              </a>
              <a href="#harga" className="hover:text-[#E5C27A] transition">
                Harga
              </a>
              <a href="#kontak" className="hover:text-[#E5C27A] transition">
                FAQ
              </a>
            </div>
          </div>

          <div className="md:col-span-3 space-y-2.5 text-xs sm:text-sm">
            <p className="font-bold text-[#E5C27A] text-xs uppercase tracking-[0.18em]">
              Akses Cepat
            </p>
            <div className="flex flex-col gap-2 text-white/70">
              {authUser ? (
                <Link
                  to={authUser.role === "admin" ? "/admin" : "/customer"}
                  className="hover:text-[#E5C27A] font-medium transition"
                >
                  Dashboard ({authUser.name})
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="hover:text-[#E5C27A] font-medium transition"
                >
                  Masuk / Login Akun
                </Link>
              )}
              <Link
                to="/daftar"
                className="hover:text-[#E5C27A] font-medium transition"
              >
                Pesan Undangan
              </Link>
            </div>
          </div>
        </div>

        <div className="relative z-10 border-t border-white/10 py-4 text-center text-xs text-white/45">
          &copy; 2026 <strong className="text-[#E5C27A]">Invitaa.id</strong>.
          Seluruh hak cipta dilindungi.
        </div>
      </footer>

      {/* ==================== MODAL APPLE DEVICE PREVIEW ==================== */}
      <ThemePreviewModal
        theme={previewTheme}
        initialDevice={modalDevice}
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
