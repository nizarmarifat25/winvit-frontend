import React, { useState, useRef } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { ArrowLeft, ArrowUpRight } from "lucide-react"
import { BrandLogo } from "@/components/BrandLogo"
import { Button } from "@/components/ui/button"

const PLAYFUL_LINES = [
  "Tautan yang Anda tuju tidak ditemukan atau sudah dipindahkan.",
  "Halaman ini sepertinya tidak ada di daftar tamu kami.",
  "Alamat undangan mungkin salah ketik atau belum dipublikasikan.",
]

export default function NotFoundPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const containerRef = useRef<HTMLDivElement>(null)

  const [cursor, setCursor] = useState({ x: 50, y: 40, dx: 0, dy: 0, active: false })
  const [spinCount, setSpinCount] = useState(0)

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const xPct = ((e.clientX - rect.left) / rect.width) * 100
    const yPct = ((e.clientY - rect.top) / rect.height) * 100
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 2
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 2
    setCursor({
      x: Number(xPct.toFixed(1)),
      y: Number(yPct.toFixed(1)),
      dx: Number(dx.toFixed(3)),
      dy: Number(dy.toFixed(3)),
      active: true,
    })
  }

  const handlePointerLeave = () => {
    setCursor((prev) => ({ ...prev, dx: 0, dy: 0, active: false }))
  }

  const activeLine = PLAYFUL_LINES[spinCount % PLAYFUL_LINES.length]

  return (
    <main
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative min-h-screen overflow-hidden bg-[#FAF6F1] text-[#2C2018] flex flex-col justify-between px-5 py-8 sm:px-8"
    >
      {/* Subtle architectural hairline frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-4 sm:inset-6 rounded-3xl border border-[#E5DDD5]/70"
      />

      {/* Soft interactive champagne spotlight following cursor */}
      <div
        aria-hidden="true"
        style={{
          background: `radial-gradient(520px circle at ${cursor.x}% ${cursor.y}%, rgba(200, 155, 87, 0.13), transparent 70%)`,
          opacity: cursor.active ? 1 : 0.45,
        }}
        className="pointer-events-none fixed inset-0 transition-opacity duration-500"
      />

      {/* Top Brand Header */}
      <header className="relative z-10 flex justify-center pt-2">
        <Link
          to="/"
          aria-label="Invitaa.id"
          className="inline-flex transition-opacity hover:opacity-80"
        >
          <BrandLogo variant="light" className="h-8 sm:h-9 w-auto" />
        </Link>
      </header>

      {/* Center Editorial Kinetic Composition */}
      <section className="relative z-10 mx-auto my-auto w-full max-w-lg py-10 flex flex-col items-center text-center">
        {/* Kinetic 4 — [Interactive Monogram Dial] — 4 */}
        <div className="flex items-center justify-center gap-3 sm:gap-6 select-none">
          <span
            style={{
              transform: `translate3d(${cursor.dx * -10}px, ${cursor.dy * -7}px, 0)`,
            }}
            className="font-serif-display text-[92px] sm:text-[148px] font-bold leading-none tracking-tight text-[#2C2018] transition-transform duration-300 ease-out"
          >
            4
          </span>

          {/* Interactive Center "0" Monogram Medallion */}
          <button
            type="button"
            onClick={() => setSpinCount((c) => c + 1)}
            aria-label="Putar monogram 404"
            title="Klik untuk memutar"
            style={{
              transform: `translate3d(${cursor.dx * 7}px, ${cursor.dy * 7}px, 0)`,
            }}
            className="group relative w-[86px] h-[86px] sm:w-[126px] sm:h-[126px] rounded-full flex items-center justify-center cursor-pointer transition-transform duration-300 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C89B57] focus-visible:ring-offset-4 focus-visible:ring-offset-[#FAF6F1]"
          >
            {/* Click ripple wave */}
            {spinCount > 0 && (
              <span
                key={spinCount}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full border border-[#C89B57]/70 animate-nf-ripple"
              />
            )}

            {/* Outer slowly orbiting gold hairline + pearl */}
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full border border-[#C89B57]/45 group-hover:border-[#C89B57] transition-colors animate-inv-orbit"
            >
              <span className="absolute -top-[3.5px] left-1/2 -translate-x-1/2 w-[7px] h-[7px] rounded-full bg-[#C89B57] shadow-[0_0_10px_rgba(200,155,87,0.7)]" />
            </span>

            {/* Inner tactile Espresso & Gold medallion that rotates on click */}
            <span
              style={{
                transform: `rotate(${spinCount * 180}deg)`,
              }}
              className="relative w-[68px] h-[68px] sm:w-[98px] sm:h-[98px] rounded-full bg-[#2C2018] border border-[#E5C27A]/35 shadow-[0_18px_36px_-14px_rgba(44,32,24,0.55)] grid place-items-center p-4 sm:p-6 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 group-active:scale-95"
            >
              <img
                src="/brand/invitaa-mark-gold.png"
                alt="0"
                draggable={false}
                className="w-full h-full object-contain select-none"
              />
            </span>
          </button>

          <span
            style={{
              transform: `translate3d(${cursor.dx * 10}px, ${cursor.dy * 7}px, 0)`,
            }}
            className="font-serif-display text-[92px] sm:text-[148px] font-bold leading-none tracking-tight text-[#2C2018] transition-transform duration-300 ease-out"
          >
            4
          </span>
        </div>

        {/* Hairline + Requested Path */}
        <div className="mt-6 flex items-center gap-3 w-full max-w-xs">
          <span className="h-px flex-1 bg-[#E5DDD5]" />
          <span
            title={location.pathname}
            className="font-mono text-[11px] text-[#8C7868] truncate max-w-[200px]"
          >
            {location.pathname}
          </span>
          <span className="h-px flex-1 bg-[#E5DDD5]" />
        </div>

        {/* Title & Interactive Subtitle */}
        <div className="mt-5 space-y-2 max-w-sm">
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold tracking-tight text-[#2C2018]">
            Halaman Tidak Ditemukan
          </h1>
          <p
            key={spinCount}
            className="text-xs sm:text-sm text-[#6B5B4E] leading-relaxed animate-nf-fade-up"
          >
            {activeLine}
          </p>
        </div>

        {/* Clean Primary Actions */}
        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-2.5 w-full sm:w-auto">
          <Button
            variant="gold"
            className="w-full sm:w-auto h-10 rounded-xl px-6"
            asChild
          >
            <Link to="/">Kembali ke Beranda</Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate(-1)}
            className="w-full sm:w-auto h-10 rounded-xl px-5 border-[#E5DDD5] bg-white text-[#2C2018] hover:bg-[#F5EFE7] gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#8C7868]" />
            Kembali
          </Button>
        </div>

        {/* Minimal Quick Links */}
        <nav
          aria-label="Tautan cepat"
          className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-[#8C7868]"
        >
          <Link
            to="/#tema"
            className="inline-flex items-center gap-1 hover:text-[#A8763E] transition"
          >
            Katalog Tema
            <ArrowUpRight className="w-3 h-3" />
          </Link>
          <Link
            to="/daftar"
            className="inline-flex items-center gap-1 hover:text-[#A8763E] transition"
          >
            Pesan Undangan
            <ArrowUpRight className="w-3 h-3" />
          </Link>
          <Link
            to="/login"
            className="inline-flex items-center gap-1 hover:text-[#A8763E] transition"
          >
            Masuk Akun
            <ArrowUpRight className="w-3 h-3" />
          </Link>
        </nav>
      </section>

      {/* Subtle Footer */}
      <footer className="relative z-10 text-center pb-2 text-[11px] text-[#8C7868]">
        &copy; 2026 <strong className="text-[#2C2018]">Invitaa.id</strong>
      </footer>
    </main>
  )
}
