import { useEffect, useState, useMemo } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Home,
  QrCode,
  RefreshCw,
  XCircle,
} from "lucide-react"
import { BrandLogo } from "@/components/BrandLogo"
import { Button } from "@/components/ui/button"
import { parsePaymentRedirectParams } from "./paymentParams"
import { clearPendingOrder, loadPendingOrder } from "./pendingOrderStorage"

function resolveFailureCopy(status: string | null) {
  const normalized = (status || "").toLowerCase()
  if (normalized.includes("expire") || normalized.includes("timeout")) {
    return {
      badge: "Waktu Pembayaran Habis",
      title: "Pembayaran Kedaluwarsa",
      desc: "Batas waktu pembayaran QRIS telah berakhir sebelum transaksi diselesaikan. Anda dapat membuat pesanan baru untuk mendapatkan kode QRIS yang baru.",
      isExpired: true,
    }
  }
  if (normalized.includes("cancel")) {
    return {
      badge: "Transaksi Dibatalkan",
      title: "Pembayaran Dibatalkan",
      desc: "Proses pembayaran telah dibatalkan. Jangan khawatir, tidak ada biaya yang dikenakan—Anda bisa mencoba memesan kembali kapan saja.",
      isExpired: false,
    }
  }
  return {
    badge: "Pembayaran Belum Berhasil",
    title: "Pembayaran Gagal",
    desc: "Maaf, transaksi pembayaran Anda belum dapat kami proses. Hal ini bisa terjadi karena pembayaran dibatalkan, waktu QRIS habis, atau kendala jaringan.",
    isExpired: false,
  }
}

export default function PaymentFailedPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [copiedId, setCopiedId] = useState(false)
  const [storedOrder] = useState(() => loadPendingOrder())

  const rawParams = useMemo(
    () => parsePaymentRedirectParams(searchParams),
    [searchParams]
  )
  const copy = useMemo(() => resolveFailureCopy(rawParams.status), [rawParams.status])
  const isFinalFailure =
    copy.isExpired || (rawParams.status || "").toLowerCase().includes("cancel")

  useEffect(() => {
    if (isFinalFailure) {
      clearPendingOrder()
    }
  }, [isFinalFailure])

  const info = useMemo(() => {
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
      ...rawParams,
      orderId: rawParams.orderId || saved?.order_number || saved?.id || null,
      amountFormatted: rawParams.amountFormatted || savedAmountFormatted,
      customerName: rawParams.customerName || saved?.customer_name || null,
      themeName:
        rawParams.themeName ||
        saved?.theme_name ||
        storedOrder?.themeName ||
        null,
      paymentMethod:
        rawParams.paymentMethod || saved?.payment?.payment_method || null,
    }
  }, [rawParams, storedOrder])

  const retryPaymentUrl = !isFinalFailure
    ? storedOrder?.order?.payment?.payment_link_url?.trim() || ""
    : ""

  const handleStartFreshOrder = () => {
    clearPendingOrder()
    navigate("/daftar")
  }

  const hasDetailRows = Boolean(
    info.orderId ||
      info.amountFormatted ||
      info.themeName ||
      info.paymentMethod ||
      info.reason
  )

  const handleCopyOrderId = () => {
    if (!info.orderId) return
    navigator.clipboard?.writeText(info.orderId).catch(() => {})
    setCopiedId(true)
    window.setTimeout(() => setCopiedId(false), 2200)
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#FAF6F1] text-[#2C2018] flex flex-col justify-center px-4 py-10 sm:px-6">
      {/* Soft calm radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 h-80 w-[640px] rounded-full bg-rose-500/7 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-0 h-72 w-72 rounded-full bg-[#C89B57]/10 blur-3xl"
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
          {/* Top rose-amber hairline accent */}
          <div className="h-1.5 w-full bg-gradient-to-r from-rose-400 via-amber-400 to-rose-500" />

          <div className="p-6 sm:p-8 space-y-6">
            {/* Hero Status Header */}
            <div className="text-center space-y-3">
              <div className="mx-auto w-16 h-16 rounded-full bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center shadow-xs">
                {copy.isExpired ? (
                  <Clock className="w-8 h-8 stroke-[2.1]" />
                ) : (
                  <XCircle className="w-9 h-9 stroke-[2.1]" />
                )}
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-rose-700">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                {copy.badge}
              </div>

              <h1 className="font-serif-display text-2xl sm:text-3xl font-bold tracking-tight text-[#2C2018]">
                {copy.title}
              </h1>

              <p className="text-xs sm:text-sm text-[#6B5B4E] max-w-md mx-auto leading-relaxed">
                {copy.desc}
              </p>
            </div>

            {/* Optional Transaction Details from gateway query params */}
            {hasDetailRows && (
              <div className="rounded-2xl border border-[#ECE3D8] bg-[#FAF6F1]/80 p-4 space-y-2.5 text-xs sm:text-sm">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8C7868] pb-1.5 border-b border-[#E5DDD5]">
                  <span>Detail Transaksi</span>
                  <span className="inline-flex items-center gap-1 text-rose-700">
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
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[#6B5B4E]">Nominal</span>
                    <span className="font-semibold text-[#2C2018]">
                      {info.amountFormatted}
                    </span>
                  </div>
                )}

                {info.reason && (
                  <div className="pt-2 border-t border-dashed border-[#E5DDD5] flex items-start gap-2 text-xs text-rose-700">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{info.reason}</span>
                  </div>
                )}
              </div>
            )}

            {/* Reassurance Info Note */}
            <div className="rounded-2xl border border-amber-200/70 bg-amber-50/60 px-4 py-3 text-xs text-[#6B5335] leading-relaxed">
              <strong className="text-[#2C2018]">Saldo terpotong tapi status gagal?</strong>{" "}
              Jangan panik—jika dana sudah terdebit dari e-wallet/bank Anda,
              simpan bukti transfer beserta nomor pesanan dan hubungi tim Admin
              Invitaa agar kami bantu verifikasi segera.
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-2.5 pt-1">
              {retryPaymentUrl && (
                <Button
                  variant="gold"
                  className="h-11 w-full rounded-xl gap-2"
                  asChild
                >
                  <a href={retryPaymentUrl}>
                    Coba Bayar Lagi via {info.paymentMethod || "QRIS"}
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </Button>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5">
                <Button
                  type="button"
                  variant={retryPaymentUrl ? "outline" : "gold"}
                  className="flex-1 h-11 rounded-xl gap-1.5"
                  onClick={handleStartFreshOrder}
                >
                  <RefreshCw className="w-4 h-4" />
                  {retryPaymentUrl ? "Buat Pesanan Baru" : "Coba Pesan Lagi"}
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
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
