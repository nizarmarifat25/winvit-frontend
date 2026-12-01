import { useEffect, useState, useMemo } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { Check, CheckCircle2, Copy } from "lucide-react"
import { BrandLogo } from "@/components/BrandLogo"
import { Button } from "@/components/ui/button"
import { parsePaymentRedirectParams } from "./paymentParams"
import { clearPendingOrder, loadPendingOrder } from "./pendingOrderStorage"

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
    }
  }, [searchParams, storedOrder])

  const hasSummary = Boolean(
    info.orderId || info.themeName || info.amountFormatted
  )

  const handleCopyOrderId = () => {
    if (!info.orderId) return
    navigator.clipboard?.writeText(info.orderId).catch(() => {})
    setCopiedId(true)
    window.setTimeout(() => setCopiedId(false), 2000)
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
            <div className="mx-auto w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <div className="space-y-1.5">
              <h1 className="text-xl font-bold text-[#2C2018]">
                Pembayaran Berhasil
              </h1>
              <p className="text-xs sm:text-sm text-[#6B5B4E] leading-relaxed">
                Pembayaran Anda sudah kami terima dan pesanan sedang diproses.
                Detail login dashboard akan dikirim ke WhatsApp &amp; email
                Anda untuk mulai melengkapi undangan.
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

          <div className="flex flex-col sm:flex-row gap-2.5">
            <Button variant="gold" className="flex-1 h-10 rounded-xl" asChild>
              <Link to="/login">Masuk ke Dashboard</Link>
            </Button>
            <Button
              variant="outline"
              className="flex-1 h-10 rounded-xl border-[#E5DDD5]"
              asChild
            >
              <Link to="/">Beranda</Link>
            </Button>
          </div>
        </section>
      </div>
    </main>
  )
}
