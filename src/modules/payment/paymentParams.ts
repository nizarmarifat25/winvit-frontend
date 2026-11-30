export interface PaymentRedirectInfo {
  orderId: string | null
  amountFormatted: string | null
  customerName: string | null
  themeName: string | null
  paymentMethod: string | null
  status: string | null
  reason: string | null
}

function pickParam(params: URLSearchParams, keys: string[]): string | null {
  for (const key of keys) {
    const val = params.get(key)?.trim()
    if (val) return val
  }
  return null
}

function formatRupiah(raw: string | null): string | null {
  if (!raw) return null
  const cleaned = raw.replace(/[^\d.,]/g, "")
  if (!cleaned) return null
  const num = Number(cleaned.replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."))
  if (!Number.isFinite(num) || num <= 0) return null
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Math.round(num))
}

export function parsePaymentRedirectParams(
  params: URLSearchParams
): PaymentRedirectInfo {
  const rawAmount = pickParam(params, [
    "amount",
    "total",
    "gross_amount",
    "price",
  ])
  return {
    orderId: pickParam(params, [
      "order_id",
      "order_number",
      "invoice_id",
      "external_id",
      "reference",
      "merchantOrderId",
      "id",
    ]),
    amountFormatted: formatRupiah(rawAmount),
    customerName: pickParam(params, ["customer_name", "name"]),
    themeName: pickParam(params, ["theme_name", "theme"]),
    paymentMethod: pickParam(params, [
      "payment_method",
      "method",
      "payment_type",
      "channel",
    ]),
    status: pickParam(params, [
      "status",
      "transaction_status",
      "result",
    ]),
    reason: pickParam(params, ["reason", "message", "error_message"]),
  }
}
