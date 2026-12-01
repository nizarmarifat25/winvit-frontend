import { useEffect, useState, useMemo } from "react"
import { Link, useSearchParams } from "react-router-dom"
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Home,
  QrCode,
  ShieldCheck,
  Sparkles,
} from "lucide-react"
import { BrandLogo } from "@/components/BrandLogo"
import { Button } from "@/components/ui/button"
import { parsePaymentRedirectParams } from "./paymentParams"
import { clearPendingOrder, loadPendingOrder } from "./pendingOrderStorage"

const NEXT_STEPS = [
  "Detail akses akun dikirim ke WhatsApp atau email yang Anda daftarkan.",
  "Masuk ke Dashboard Invitaa untuk mengisi data mempelai, jadwal acara, galeri, & amplop digital.",
  "Cek preview undangan di berbagai perangkat, klik Publish, lalu sebarkan ke tamu.",
]

export default function PaymentSuccessPage() {
  const [searchParams] = useSearchParams()
  const [copiedId, setCopiedId] = useState(false)
  const [storedOrder] = useState(() => loadPendingOrder())

  useEffect(() => {
    clearPendingOrder()
  }, [])

  const info = useMemo(() => {
    const fromParams = parsePaymentRedirectParams(searchParams)
    const saved = storedOrder?.order
    const savedAmount = Number(saved?.final_amount ?? saved?.payment?.amount) || 0
    const savedAmountFormatted =
      savedAmount > 0
        ? new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
            maximumFractionDigits: 0,
          }).format(savedAmount)
        : null

    return {
      ...fromParams,
      orderId: fromParams.orderId || saved?.order_number || saved?.id || null,
      amountFormatted: fromParams.amountFormatted || savedAmountFormatted,
      customerName: fromParams.customerName || saved?.customer_name || null,
      themeName:
        fromParams.themeName ||
        saved?.theme_name ||
        storedOrder?.themeName ||
        null,
      paymentMethod:
        fromParams.paymentMethod || saved?.payment?.payment_method || null,
    }
  }, [searchParams, storedOrder])

  const hasSummaryRows = Boolean(
    info.orderId ||
      info.amountFormatted ||
      info.themeName ||
      info.customerName ||
      info.paymentMethod
  )

  const handleCopyOrderId = () => {
    if (!info.orderId) return
    navigator.clipboard?.writeText(info.orderId).catch(() => {})
    setCopiedId(true)
    window.setTimeout(() => setCopiedId(false), 2200)
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#FAF6F1] text-[#2C2018] flex flex-col justify-center px-4 py-10 sm:px-6">
      {/* Subtle luxury radial backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 h-80 w-[640px] rounded-full bg-emerald-500/8 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-0 h-72 w-72 rounded-full bg-[#C89B57]/12 blur-3xl"
      />

      <div className="relative mx-auto w-full max-w-lg space-y-6">
        <div className="flex justify-center">
          <Link
            to="/"
            aria-label="Invitaa.id Beranda"
            className="inline-flex transition-opacity hover:opacity-85"
          >
            <BrandLogo variant="light" className="h-9 sm:h-10 w-auto" />
          </Link>
        </div>

        <section className="overflow-hidden rounded-3xl border border-[#E5DDD5] bg-white shadow-[0_24px_60px_-28px_rgba(44,32,24,0.18)]">
          {/* Top celebratory hairline bar */}
          <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-[#C89B57] to-emerald-600" />

          <div className="p-6 sm:p-8 space-y-6">
            {/* Hero Status Header */}
            <div className="text-center space-y-3">
              <div className="relative mx-auto w-20 h-20 flex items-center justify-center">
                <span className="absolute inset-0 rounded-full bg-emerald-500/12 animate-ping [animation-duration:2.6s]" />
                <div className="relative w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-600 flex items-center justify-center shadow-xs">
                  <CheckCircle2 className="w-9 h-9 stroke-[2.2]" />
                </div>
                <span className="absolute -right-0.5 -top-0.5 w-6 h-6 rounded-full bg-[#FAF6F1] border border-[#E5DDD5] text-[#C89B57] grid place-items-center shadow-2xs">
                  <Sparkles className="w-3.5 h-3.5" />
                </span>
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-700">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Pembayaran Diterima
              </div>

              <h1 className="font-serif-display text-2xl sm:text-3xl font-bold tracking-tight text-[#2C2018]">
                Pembayaran Berhasil!
              </h1>

              <p className="text-xs sm:text-sm text-[#6B5B4E] max-w-md mx-auto leading-relaxed">
                {info.customerName ? (
                  <>
                    Terima kasih,{" "}
                    <strong className="text-[#2C2018]">
                      {info.customerName}
                    </strong>
                    . Pembayaran Anda telah kami terima dan pesanan undangan
                    digital Invitaa Anda sedang diproses secara otomatis.
                  </>
                ) : (
                  <>
                    Terima kasih! Pembayaran Anda telah berhasil dikonfirmasi
                    dan pesanan undangan digital Invitaa Anda sedang diproses
                    secara otomatis.
                  </>
                )}
              </p>
            </div>

            {/* Optional Transaction Summary from gateway query params */}
            {hasSummaryRows && (
              <div className="rounded-2xl border border-[#ECE3D8] bg-[#FAF6F1]/80 p-4 space-y-2.5 text-xs sm:text-sm">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8C7868] pb-1.5 border-b border-[#E5DDD5]">
                  <span>Ringkasan Transaksi</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <QrCode className="w-3.5 h-3.5" />
                    {info.paymentMethod || "QRIS"}
                  </span>
                </div>

                {info.orderId && (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[#6B5B4E]">Nomor Pesanan</span>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono text-xs font-semibold text-[#2C2018] truncate max-w-[180px] sm:max-w-[230px]">
                        {info.orderId}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyOrderId}
                        title="Salin nomor pesanan"
                        className="shrink-0 p-1 rounded-lg border border-[#E5DDD5] bg-white text-[#6B5B4E] hover:text-[#2C2018] hover:border-[#C89B57] transition cursor-pointer"
                      >
                        {copiedId ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {info.themeName && (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[#6B5B4E]">Tema Undangan</span>
                    <span className="font-semibold text-[#2C2018] text-right">
                      {info.themeName}
                    </span>
                  </div>
                )}

                {info.amountFormatted && (
                  <div className="flex items-center justify-between gap-3 pt-1.5 border-t border-dashed border-[#E5DDD5]">
                    <span className="text-[#6B5B4E]">Total Dibayar</span>
                    <span className="font-bold text-base text-emerald-700">
                      {info.amountFormatted}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Next Steps Micro-Checklist */}
            <div className="rounded-2xl border border-[#E5DDD5]/80 bg-white p-4 space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A8763E]">
                Langkah Selanjutnya
              </p>
              <ol className="space-y-2">
                {NEXT_STEPS.map((step, index) => (
                  <li
                    key={step}
                    className="flex items-start gap-2.5 text-xs sm:text-[13px] text-[#5B4D42] leading-relaxed"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FAF6F1] border border-[#E5DDD5] text-[10px] font-bold text-[#A8763E]">
                      {index + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <Button
                variant="gold"
                className="flex-1 h-11 rounded-xl gap-1.5"
                asChild
              >
                <Link to="/login">
                  Masuk ke Dashboard
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
              <Button
                variant="outline"
                className="flex-1 h-11 rounded-xl border-[#E5DDD5] bg-white text-[#2C2018] hover:bg-[#FAF6F1] gap-1.5"
                asChild
              >
                <Link to="/">
                  <Home className="w-4 h-4 text-[#8C7868]" />
                  Kembali ke Beranda
                </Link>
              </Button>
            </div>

            <div className="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-[#8C7868]">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Transaksi tercatat aman oleh sistem pembayaran Invitaa</span>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
