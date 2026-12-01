import { useEffect, useState, useMemo } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { Check, Clock, Copy, XCircle } from "lucide-react"
import { BrandLogo } from "@/components/BrandLogo"
import { Button } from "@/components/ui/button"
import { parsePaymentRedirectParams } from "./paymentParams"
import { clearPendingOrder, loadPendingOrder } from "./pendingOrderStorage"

function resolveFailureCopy(status: string | null) {
  const normalized = (status || "").toLowerCase()
  if (normalized.includes("expire") || normalized.includes("timeout")) {
    return {
      title: "Pembayaran Kedaluwarsa",
      subtitle:
        "Batas waktu pembayaran QRIS telah berakhir sebelum transaksi selesai. Silakan buat pesanan baru untuk mendapatkan kode QRIS yang baru.",
      isExpired: true,
    }
  }
  if (normalized.includes("cancel")) {
    return {
      title: "Pembayaran Dibatalkan",
      subtitle:
        "Transaksi dibatalkan sebelum selesai dan tidak ada biaya yang dikenakan. Anda dapat membuat pesanan kembali kapan saja.",
      isExpired: false,
    }
  }
  return {
    title: "Pembayaran Gagal",
    subtitle:
      "Transaksi belum berhasil diproses. Silakan coba bayar ulang atau buat pesanan baru. Jika saldo sudah terpotong, simpan nomor pesanan dan hubungi tim Invitaa.",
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
  const copy = useMemo(
    () => resolveFailureCopy(rawParams.status),
    [rawParams.status]
  )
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
      themeName:
        rawParams.themeName ||
        saved?.theme_name ||
        storedOrder?.themeName ||
        null,
    }
  }, [rawParams, storedOrder])

  const retryPaymentUrl = !isFinalFailure
    ? storedOrder?.order?.payment?.payment_link_url?.trim() || ""
    : ""

  const hasSummary = Boolean(
    info.orderId || info.themeName || info.amountFormatted
  )

  const handleCopyOrderId = () => {
    if (!info.orderId) return
    navigator.clipboard?.writeText(info.orderId).catch(() => {})
    setCopiedId(true)
    window.setTimeout(() => setCopiedId(false), 2000)
  }

  const handleStartFreshOrder = () => {
    clearPendingOrder()
    navigate("/daftar")
  }

  return (
    <main className="min-h-screen bg-[#FAF6F1] text-[#2C2018] flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <Link to="/" aria-label="Invitaa.id">
            <BrandLogo variant="light" className="h-8 w-auto" />
          </Link>
        </div>

        <section className="rounded-2xl border border-[#E5DDD5] bg-white p-6 sm:p-8 shadow-xs space-y-6 text-center">
          <div className="space-y-3">
            <div className="mx-auto w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center">
              {copy.isExpired ? (
                <Clock className="w-6 h-6" />
              ) : (
                <XCircle className="w-6 h-6" />
              )}
            </div>

            <div className="space-y-1.5">
              <h1 className="text-xl font-bold text-[#2C2018]">{copy.title}</h1>
              <p className="text-xs sm:text-sm text-[#6B5B4E] leading-relaxed">
                {info.reason || copy.subtitle}
              </p>
            </div>
          </div>

          {hasSummary && (
            <div className="rounded-xl bg-[#FAF6F1] border border-[#ECE3D8] px-4 py-3 text-xs space-y-2 text-left">
              {info.orderId && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6B5B4E]">No. Pesanan</span>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-mono font-semibold text-[#2C2018] truncate max-w-[180px]">
                      {info.orderId}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyOrderId}
                      aria-label="Salin nomor pesanan"
                      className="text-[#6B5B4E] hover:text-[#2C2018] transition cursor-pointer"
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
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6B5B4E]">Tema</span>
                  <span className="font-semibold text-[#2C2018] text-right">
                    {info.themeName}
                  </span>
                </div>
              )}

              {info.amountFormatted && (
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E5DDD5]">
                  <span className="text-[#6B5B4E]">Total</span>
                  <span className="font-bold text-sm text-[#2C2018]">
                    {info.amountFormatted}
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col gap-2.5">
            {retryPaymentUrl && (
              <Button variant="gold" className="w-full h-10 rounded-xl" asChild>
                <a href={retryPaymentUrl}>Bayar Ulang</a>
              </Button>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              <Button
                type="button"
                variant={retryPaymentUrl ? "outline" : "gold"}
                className={`flex-1 h-10 rounded-xl ${
                  retryPaymentUrl ? "border-[#E5DDD5]" : ""
                }`}
                onClick={handleStartFreshOrder}
              >
                {retryPaymentUrl ? "Pesan Baru" : "Coba Pesan Lagi"}
              </Button>
              <Button
                variant="outline"
                className="flex-1 h-10 rounded-xl border-[#E5DDD5]"
                asChild
              >
                <Link to="/">Beranda</Link>
              </Button>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
