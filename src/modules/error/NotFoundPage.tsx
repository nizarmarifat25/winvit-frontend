import React, { useState, useRef } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { ArrowLeft, ArrowRight, Home, Sparkles } from "lucide-react"
import { BrandLogo } from "@/components/BrandLogo"
import { Button } from "@/components/ui/button"

const SPARKLE_PARTICLES = [
  { tx: "-92px", ty: "-86px", delay: "0ms", size: 10 },
  { tx: "96px", ty: "-78px", delay: "40ms", size: 9 },
  { tx: "-116px", ty: "-22px", delay: "70ms", size: 7 },
  { tx: "118px", ty: "-18px", delay: "30ms", size: 8 },
  { tx: "-58px", ty: "-118px", delay: "90ms", size: 8 },
  { tx: "62px", ty: "-114px", delay: "55ms", size: 10 },
  { tx: "-24px", ty: "-132px", delay: "110ms", size: 6 },
  { tx: "28px", ty: "-128px", delay: "80ms", size: 7 },
]

export default function NotFoundPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const stageRef = useRef<HTMLDivElement>(null)

  const [isEnvelopeOpen, setIsEnvelopeOpen] = useState(false)
  const [burstKey, setBurstKey] = useState(0)
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, px: 0, py: 0 })
  const [slugInput, setSlugInput] = useState("")

  const handleToggleEnvelope = () => {
    setIsEnvelopeOpen((prev) => {
      const next = !prev
      if (next) setBurstKey((k) => k + 1)
      return next
    })
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !stageRef.current) return
    const rect = stageRef.current.getBoundingClientRect()
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2
    setTilt({
      rx: Number((-ny * 7).toFixed(2)),
      ry: Number((nx * 9).toFixed(2)),
      px: Number((-nx * 14).toFixed(1)),
      py: Number((-ny * 10).toFixed(1)),
    })
  }

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, px: 0, py: 0 })
  }

  const handleOpenSlug = (e: React.FormEvent) => {
    e.preventDefault()
    const cleaned = slugInput
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\/[^/]+/, "")
      .replace(/^\/?(u|preview)\//, "")
      .replace(/[^a-z0-9-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
    if (!cleaned) return
    navigate(`/u/${cleaned}`)
  }

  return (
    <main
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative min-h-screen overflow-hidden bg-[radial-gradient(ellipse_at_top,_#FFFDF9_0%,_#FAF6F1_50%,_#EFE4D5_100%)] text-[#2C2018] flex flex-col justify-between px-4 py-8 sm:px-6"
    >
      {/* Top Brand Bar */}
      <header className="relative z-20 flex justify-center">
        <Link
          to="/"
          aria-label="Invitaa.id Beranda"
          className="inline-flex transition-opacity hover:opacity-85"
        >
          <BrandLogo variant="light" className="h-9 sm:h-10 w-auto" />
        </Link>
      </header>

      {/* Main Interactive Stage */}
      <section className="relative z-10 mx-auto my-auto w-full max-w-xl py-8 flex flex-col items-center text-center">
        {/* Oversized Editorial 404 Backdrop with Inverse Parallax */}
        <div
          aria-hidden="true"
          style={{
            transform: `translate3d(${tilt.px}px, ${tilt.py}px, 0)`,
          }}
          className="pointer-events-none select-none absolute top-4 sm:top-0 left-1/2 -translate-x-1/2 font-serif-display text-[138px] sm:text-[210px] font-bold leading-none tracking-[-0.04em] text-[#2C2018]/[0.055] transition-transform duration-300 ease-out"
        >
          404
        </div>

        {/* Interactive 3D Wax-Sealed Invitation Envelope */}
        <div
          className="relative mt-10 mb-5 flex flex-col items-center"
          style={{ perspective: "1000px" }}
        >
          {/* Golden Sparkle Burst when envelope opens */}
          {burstKey > 0 && isEnvelopeOpen && (
            <div
              key={burstKey}
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 z-30"
            >
              {SPARKLE_PARTICLES.map((p, idx) => (
                <span
                  key={idx}
                  style={
                    {
                      "--tx": p.tx,
                      "--ty": p.ty,
                      animationDelay: p.delay,
                      width: `${p.size}px`,
                      height: `${p.size}px`,
                    } as React.CSSProperties
                  }
                  className="absolute -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[2px] bg-gradient-to-br from-[#F3D79B] to-[#C89B57] shadow-[0_0_8px_rgba(200,155,87,0.65)] animate-env-sparkle"
                />
              ))}
            </div>
          )}

          <div className={isEnvelopeOpen ? "" : "animate-env-float"}>
            <button
              type="button"
              onClick={handleToggleEnvelope}
              aria-expanded={isEnvelopeOpen}
              aria-label={
                isEnvelopeOpen
                  ? "Tutup amplop undangan"
                  : "Buka amplop undangan 404"
              }
              style={{
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                transformStyle: "preserve-3d",
              }}
              className="group relative w-[276px] sm:w-[316px] h-[184px] sm:h-[206px] cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C89B57] focus-visible:ring-offset-4 focus-visible:ring-offset-[#FAF6F1] rounded-2xl transition-transform duration-300 ease-out"
            >
              {/* Soft ground shadow */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute -bottom-6 left-1/2 -translate-x-1/2 h-6 rounded-full bg-[#2C2018]/20 blur-xl transition-all duration-500 ${
                  isEnvelopeOpen ? "w-[86%] opacity-85" : "w-[74%] opacity-60"
                }`}
              />

              {/* Back Interior Pocket */}
              <div className="absolute inset-0 rounded-2xl bg-[#1E150F] border border-[#C89B57]/30 shadow-[0_24px_48px_-16px_rgba(44,32,24,0.45)] overflow-hidden">
                <div className="absolute inset-2 rounded-xl border border-[#E5C27A]/15" />
              </div>

              {/* Sliding Ivory Invitation Card */}
              <div
                className={`absolute left-3.5 right-3.5 top-3 bottom-3 rounded-xl bg-[#FFFDF9] border border-[#E5DDD5] shadow-[0_14px_30px_-10px_rgba(44,32,24,0.28)] px-4 py-4 flex flex-col items-center justify-center text-center transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isEnvelopeOpen
                    ? "-translate-y-[84px] sm:-translate-y-[96px] rotate-[-1deg] z-20"
                    : "translate-y-0 rotate-0 z-10"
                }`}
              >
                <div className="pointer-events-none absolute inset-1.5 rounded-[9px] border border-[#C89B57]/30" />
                <span className="text-[9px] font-semibold uppercase tracking-[0.26em] text-[#A8763E]">
                  Error 404
                </span>
                <p className="font-serif-display italic text-lg sm:text-xl font-bold text-[#2C2018] leading-snug mt-1">
                  Alamat Tak Ditemukan
                </p>
                <span
                  title={location.pathname}
                  className="mt-2 inline-block max-w-full truncate rounded-full bg-[#FAF6F1] border border-[#E5DDD5] px-2.5 py-0.5 font-mono text-[10px] text-[#6B5B4E]"
                >
                  {location.pathname}
                </span>
              </div>

              {/* Front Envelope Side & Bottom Folds */}
              <svg
                viewBox="0 0 320 206"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 w-full h-full rounded-2xl overflow-hidden"
              >
                <defs>
                  <linearGradient id="envBodyGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#35261D" />
                    <stop offset="100%" stopColor="#231912" />
                  </linearGradient>
                  <linearGradient id="envPocketGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2E2118" />
                    <stop offset="100%" stopColor="#1D140E" />
                  </linearGradient>
                </defs>
                {/* Left & Right Fold Triangles */}
                <polygon points="0,0 160,112 0,206" fill="url(#envBodyGrad)" />
                <polygon points="320,0 160,112 320,206" fill="url(#envBodyGrad)" />
                {/* Bottom Fold Triangle */}
                <polygon
                  points="0,206 160,96 320,206"
                  fill="url(#envPocketGrad)"
                />
                {/* Crisp Champagne Gold Fold Hairlines */}
                <path
                  d="M0,206 L160,96 L320,206"
                  fill="none"
                  stroke="rgba(229,194,122,0.34)"
                  strokeWidth="1.2"
                />
                <path
                  d="M0,0 L160,112 L320,0"
                  fill="none"
                  stroke="rgba(229,194,122,0.18)"
                  strokeWidth="1"
                />
              </svg>

              {/* Top Flap (3D Hinged Open/Close) */}
              <div
                style={{
                  transformOrigin: "top center",
                  transform: isEnvelopeOpen ? "rotateX(-168deg)" : "rotateX(0deg)",
                  transformStyle: "preserve-3d",
                }}
                className={`pointer-events-none absolute inset-x-0 top-0 h-[116px] sm:h-[126px] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isEnvelopeOpen ? "z-10" : "z-30"
                }`}
              >
                <svg
                  viewBox="0 0 320 126"
                  preserveAspectRatio="none"
                  className="w-full h-full drop-shadow-[0_10px_14px_rgba(12,8,5,0.35)]"
                >
                  <defs>
                    <linearGradient id="envFlapGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3B2B20" />
                      <stop offset="100%" stopColor="#261B13" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M0,12 Q0,0 14,0 L306,0 Q320,0 320,12 L160,118 Z"
                    fill="url(#envFlapGrad)"
                  />
                  <path
                    d="M3,12 L160,115 L317,12"
                    fill="none"
                    stroke="rgba(229,194,122,0.42)"
                    strokeWidth="1.3"
                  />
                </svg>
              </div>

              {/* Embossed Antique Gold Wax Seal with Invitaa Mark */}
              <div
                className={`pointer-events-none absolute left-1/2 top-[54%] -translate-x-1/2 -translate-y-1/2 z-40 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isEnvelopeOpen
                    ? "opacity-0 scale-50 rotate-45"
                    : "opacity-100 scale-100 group-hover:scale-110"
                }`}
              >
                <span className="absolute inset-0 rounded-full border border-[#E5C27A]/60 animate-env-seal-ring" />
                <div className="relative w-14 h-14 sm:w-[60px] sm:h-[60px] rounded-full bg-[radial-gradient(circle_at_30%_25%,_#F1D596_0%,_#C89B57_55%,_#966A2B_100%)] shadow-[0_8px_20px_rgba(15,10,6,0.55),inset_0_2px_4px_rgba(255,248,225,0.65),inset_0_-3px_6px_rgba(78,48,14,0.55)] grid place-items-center p-2.5">
                  <div className="w-full h-full rounded-full border border-[#6E4919]/45 bg-[#2C2018]/90 grid place-items-center p-1.5">
                    <img
                      src="/brand/invitaa-mark-gold.png"
                      alt=""
                      draggable={false}
                      className="w-full h-full object-contain select-none"
                    />
                  </div>
                </div>
              </div>
            </button>
          </div>

          <button
            type="button"
            onClick={handleToggleEnvelope}
            className="mt-5 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#8C7868] hover:text-[#A8763E] transition cursor-pointer"
          >
            <Sparkles className="w-3 h-3 text-[#C89B57]" />
            <span>
              {isEnvelopeOpen
                ? "Klik amplop untuk menutup kembali"
                : "Klik amplop untuk membuka"}
            </span>
          </button>
        </div>

        {/* Heading & Description */}
        <div className="space-y-2 max-w-md">
          <h1 className="font-serif-display text-3xl sm:text-4xl font-bold tracking-tight text-[#2C2018]">
            Halaman Tidak Ditemukan
          </h1>
          <p className="text-xs sm:text-sm text-[#6B5B4E] leading-relaxed">
            Sepertinya tautan undangan atau halaman yang Anda tuju salah ketik,
            sudah dipindahkan, atau belum dipublikasikan.
          </p>
        </div>

        {/* Quick Invitation Slug Finder */}
        <form
          onSubmit={handleOpenSlug}
          className="mt-6 w-full max-w-md flex items-center rounded-2xl border border-[#E5DDD5] bg-white p-1.5 shadow-xs focus-within:border-[#C89B57] focus-within:ring-2 focus-within:ring-[#C89B57]/20 transition"
        >
          <span className="pl-3 pr-1 text-xs font-mono text-[#8C7868] select-none shrink-0">
            invitaa.id/u/
          </span>
          <input
            type="text"
            value={slugInput}
            onChange={(e) => setSlugInput(e.target.value)}
            placeholder="nama-pasangan"
            aria-label="Cek tautan undangan"
            className="min-w-0 flex-1 bg-transparent py-2 text-xs sm:text-sm font-medium text-[#2C2018] placeholder:text-[#B5A79B] focus:outline-none"
          />
          <Button
            type="submit"
            variant="gold"
            size="sm"
            disabled={!slugInput.trim()}
            className="h-9 rounded-xl px-3.5 text-xs gap-1 shrink-0"
          >
            Buka
            <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </form>

        {/* Primary & Secondary Navigation */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <Button variant="gold" className="h-10 rounded-xl px-5 gap-1.5" asChild>
            <Link to="/">
              <Home className="w-4 h-4" />
              Kembali ke Beranda
            </Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate(-1)}
            className="h-10 rounded-xl px-5 border-[#E5DDD5] bg-white text-[#2C2018] hover:bg-[#FAF6F1] gap-1.5"
          >
            <ArrowLeft className="w-4 h-4 text-[#8C7868]" />
            Halaman Sebelumnya
          </Button>
        </div>
      </section>

      {/* Subtle Footer */}
      <footer className="relative z-20 text-center text-[11px] text-[#8C7868]">
        &copy; 2026 <strong className="text-[#2C2018]">Invitaa.id</strong>
      </footer>
    </main>
  )
}
