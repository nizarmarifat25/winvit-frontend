import React, { useState, useEffect, useMemo, useRef } from "react"
import { Link, useLocation, useSearchParams } from "react-router-dom"
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  ExternalLink,
  Info,
  Loader2,
  QrCode,
  RotateCcw,
  Search,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input, Label } from "@/components/ui/input"
import { BrandLogo } from "@/components/BrandLogo"
import {
  getPublicThemesApi,
  placeOrderApi,
  type PlaceOrderResponse,
} from "@/lib/api"
import {
  clearPendingOrder,
  loadPendingOrder,
  normalizeIsoTimestamp,
  savePendingOrder,
} from "@/modules/payment/pendingOrderStorage"

interface PublicThemeItem {
  id: string
  name: string
  thumbnail_url: string
  is_active: boolean
  price: number
  tag: string
  photo_mode?: string | null
}

const ORDER_ADD_ONS = [
  {
    id: "terima_beres",
    label: "Terima Beres",
    description:
      "Tim kami bantu input seluruh data & setup undangan kamu sampai siap sebar.",
    price: 20000,
    requiresPhotoTheme: false,
  },
  {
    id: "extra_5_gallery",
    label: "Tambah 5 Foto Galeri",
    description:
      "Tambahan 5 slot foto ekstra untuk ditampilkan di galeri undangan.",
    price: 10000,
    requiresPhotoTheme: true,
  },
] as const

type OrderAddOnId = (typeof ORDER_ADD_ONS)[number]["id"]

export default function RegistrationPage() {
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const routeState = location.state as { themeId?: string } | null

  const [apiThemes, setApiThemes] = useState<PublicThemeItem[]>([])
  const [loadingThemes, setLoadingThemes] = useState(true)
  const [selectedThemeId, setSelectedThemeId] = useState("")
  const [themeDropdownOpen, setThemeDropdownOpen] = useState(false)
  const [themeQuery, setThemeQuery] = useState("")
  const [highlightedIndex, setHighlightedIndex] = useState(0)
  const themePickerRef = useRef<HTMLDivElement>(null)
  const themeSearchInputRef = useRef<HTMLInputElement>(null)
  const [customerName, setCustomerName] = useState("")
  const [email, setEmail] = useState("")
  const [whatsapp, setWhatsapp] = useState("")
  const [referralCode, setReferralCode] = useState(
    () => (searchParams.get("ref") || searchParams.get("referral_code") || "").trim().toUpperCase()
  )
  const [selectedAddOns, setSelectedAddOns] = useState<OrderAddOnId[]>([])
  const [openAddOnTooltip, setOpenAddOnTooltip] = useState<OrderAddOnId | null>(null)
  const initialPending = useMemo(() => loadPendingOrder(), [])
  const [submitting, setSubmitting] = useState(false)
  const [redirectingToPayment, setRedirectingToPayment] = useState(false)
  const [errorMsg, setErrorMsg] = useState("")
  const [orderSuccess, setOrderSuccess] = useState(() => Boolean(initialPending))
  const [orderResult, setOrderResult] = useState<PlaceOrderResponse | null>(
    () => initialPending?.order ?? null
  )
  const [savedThemeName, setSavedThemeName] = useState(
    () => initialPending?.themeName ?? ""
  )
  const [copiedOrderNumber, setCopiedOrderNumber] = useState(false)

  useEffect(() => {
    let isMounted = true
    setLoadingThemes(true)

    getPublicThemesApi({ page: 1, per_page: 100 })
      .then((res) => {
        if (!isMounted) return
        const list: PublicThemeItem[] = Array.isArray(res)
          ? res
          : res?.items || res?.themes || res?.data || []

        setApiThemes(list)

        if (list.length > 0) {
          const routeThemeId = routeState?.themeId
          const matched = routeThemeId
            ? list.find(
              (t) =>
                t.id === routeThemeId ||
                t.name.toLowerCase().includes(routeThemeId.toLowerCase())
            )
            : null
          setSelectedThemeId(matched ? matched.id : list[0].id)
        }
      })
      .catch((err: any) => {
        if (!isMounted) return
        setErrorMsg(err?.message || "")
      })
      .finally(() => {
        if (isMounted) setLoadingThemes(false)
      })

    return () => {
      isMounted = false
    }
  }, [routeState?.themeId])

  const filteredThemes = useMemo(() => {
    const q = themeQuery.trim().toLowerCase()
    if (!q) return apiThemes
    return apiThemes.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        (t.tag && t.tag.toLowerCase().includes(q))
    )
  }, [apiThemes, themeQuery])

  useEffect(() => {
    setHighlightedIndex(0)
  }, [themeQuery, themeDropdownOpen])

  useEffect(() => {
    if (!themeDropdownOpen) return
    const timer = window.setTimeout(() => {
      themeSearchInputRef.current?.focus()
    }, 10)

    const handleClickOutside = (event: MouseEvent) => {
      if (
        themePickerRef.current &&
        !themePickerRef.current.contains(event.target as Node)
      ) {
        setThemeDropdownOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [themeDropdownOpen])

  const selectTheme = (themeId: string) => {
    setSelectedThemeId(themeId)
    setThemeDropdownOpen(false)
    setThemeQuery("")
    if (errorMsg) setErrorMsg("")
  }

  const chosenTheme =
    apiThemes.find((theme) => theme.id === selectedThemeId) ?? apiThemes[0]

  const isWithoutPhotoTheme =
    chosenTheme?.photo_mode === "without_photo" ||
    chosenTheme?.tag?.toLowerCase() === "basic" ||
    (Number(chosenTheme?.price) > 0 && Number(chosenTheme?.price) <= 45000)

  const availableAddOns = useMemo(
    () =>
      ORDER_ADD_ONS.filter(
        (item) => !(isWithoutPhotoTheme && item.requiresPhotoTheme)
      ),
    [isWithoutPhotoTheme]
  )

  useEffect(() => {
    if (!isWithoutPhotoTheme) return
    setSelectedAddOns((prev) =>
      prev.filter((id) => {
        const meta = ORDER_ADD_ONS.find((a) => a.id === id)
        return !(meta?.requiresPhotoTheme)
      })
    )
  }, [isWithoutPhotoTheme])

  const toggleAddOn = (id: OrderAddOnId) => {
    setSelectedAddOns((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
    if (errorMsg) setErrorMsg("")
  }

  const activeAddOnItems = availableAddOns.filter((item) =>
    selectedAddOns.includes(item.id)
  )
  const amount = Number(chosenTheme?.price) || 0
  const addOnsAmount = activeAddOnItems.reduce((sum, item) => sum + item.price, 0)
  const totalAmount = amount + addOnsAmount

  const formatExpiry = (iso?: string | null) => {
    const normalized = normalizeIsoTimestamp(iso)
    if (!normalized) return null
    const d = new Date(normalized)
    if (Number.isNaN(d.getTime())) return null
    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(d)
  }

  const handleStartNewOrder = () => {
    clearPendingOrder()
    setOrderResult(null)
    setSavedThemeName("")
    setOrderSuccess(false)
    setRedirectingToPayment(false)
    setErrorMsg("")
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedThemeId) return

    setErrorMsg("")
    setSubmitting(true)

    try {
      const trimmedReferral = referralCode.trim().toUpperCase()
      const addOnsString =
        activeAddOnItems.length > 0
          ? activeAddOnItems
              .map(
                (item) =>
                  `${item.label} (+Rp ${item.price.toLocaleString("id-ID")})`
              )
              .join(", ")
          : null

      const result = await placeOrderApi({
        theme_id: selectedThemeId,
        customer_name: customerName.trim(),
        email: email.trim(),
        whatsapp: whatsapp.trim(),
        ...(trimmedReferral ? { referral_code: trimmedReferral } : {}),
        add_ons: addOnsString,
      })

      const resolvedThemeName = result?.theme_name || chosenTheme?.name || ""
      setOrderResult(result)
      setSavedThemeName(resolvedThemeName)
      setOrderSuccess(true)

      const nextPaymentUrl = result?.payment?.payment_link_url?.trim()
      if (nextPaymentUrl) {
        savePendingOrder(result, resolvedThemeName)
        setRedirectingToPayment(true)
        window.location.assign(nextPaymentUrl)
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "")
    } finally {
      setSubmitting(false)
    }
  }

  const paymentLinkUrl = orderResult?.payment?.payment_link_url?.trim() || ""
  const displayThemeName =
    orderResult?.theme_name || savedThemeName || chosenTheme?.name || "-"
  const finalPayAmount =
    Number(
      orderResult?.final_amount ?? orderResult?.payment?.amount ?? amount
    ) || 0
  const discountAmount = Number(orderResult?.discount_amount) || 0
  const paymentExpiresAt = formatExpiry(orderResult?.payment?.expires_at)

  const handleCopyOrderNumber = () => {
    if (!orderResult?.order_number) return
    navigator.clipboard?.writeText(orderResult.order_number).catch(() => { })
    setCopiedOrderNumber(true)
    window.setTimeout(() => setCopiedOrderNumber(false), 2200)
  }

  return (
    <main className="min-h-screen bg-[#FAF6F1] text-[#2C2018] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-xl">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 text-xs font-semibold text-[#6B5B4E] hover:text-[#2C2018]"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Beranda
        </Link>

        <section className="rounded-3xl border border-[#E5DDD5] bg-white p-6 shadow-xs sm:p-8">
          {orderSuccess ? (
            <div className="py-4 text-center space-y-5">
              <div className="mx-auto w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                {redirectingToPayment ? (
                  <Loader2 className="w-7 h-7 animate-spin text-[#A8763E]" />
                ) : (
                  <CheckCircle2 className="w-8 h-8" />
                )}
              </div>

              <div className="space-y-2">
                <h2 className="text-xl font-bold text-[#2C2018]">
                  {redirectingToPayment
                    ? "Mengarahkan ke Halaman Pembayaran..."
                    : paymentLinkUrl
                      ? "Pesanan Menunggu Pembayaran"
                      : "Pesanan Berhasil Dikirim!"}
                </h2>
                <p className="text-xs sm:text-sm text-[#6B5B4E] max-w-md mx-auto leading-relaxed">
                  {redirectingToPayment ? (
                    <>
                      Mohon tunggu sebentar, Anda sedang diarahkan otomatis ke
                      halaman pembayaran{" "}
                      <strong>
                        {orderResult?.payment?.payment_method || "QRIS"}
                      </strong>
                      .
                    </>
                  ) : paymentLinkUrl ? (
                    <>
                      Pesanan Anda sudah tersimpan aman. Klik tombol di bawah
                      untuk melanjutkan pembayaran{" "}
                      <strong>
                        {orderResult?.payment?.payment_method || "QRIS"}
                      </strong>{" "}
                      sebelum batas waktu berakhir.
                    </>
                  ) : (
                    <>
                      Terima kasih{" "}
                      <strong>
                        {orderResult?.customer_name || customerName}
                      </strong>
                      ! Pesanan tema <strong>{displayThemeName}</strong> telah
                      kami terima. Detail akses dashboard akan otomatis dikirim
                      ke WhatsApp{" "}
                      <strong>{orderResult?.whatsapp || whatsapp}</strong> &amp;
                      email Anda setelah pembayaran selesai.
                    </>
                  )}
                </p>
              </div>

              {orderResult && (
                <div className="text-left rounded-2xl border border-[#ECE3D8] bg-[#FAF6F1]/85 p-4 space-y-2 text-xs sm:text-sm">
                  <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8C7868] pb-1.5 border-b border-[#E5DDD5]">
                    <span>Ringkasan Pesanan</span>
                    <span className="inline-flex items-center gap-1 text-[#A8763E]">
                      <QrCode className="w-3.5 h-3.5" />
                      {orderResult.payment?.payment_method || "QRIS"}
                    </span>
                  </div>

                  {orderResult.order_number && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#6B5B4E]">Nomor Pesanan</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-semibold text-[#2C2018]">
                          {orderResult.order_number}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyOrderNumber}
                          title="Salin nomor pesanan"
                          className="p-1 rounded-lg border border-[#E5DDD5] bg-white text-[#6B5B4E] hover:text-[#2C2018] hover:border-[#C89B57] transition cursor-pointer"
                        >
                          {copiedOrderNumber ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#6B5B4E]">Tema</span>
                    <span className="font-semibold text-[#2C2018] text-right">
                      {displayThemeName}
                    </span>
                  </div>

                  {orderResult.add_ons && (
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[#6B5B4E] shrink-0">Add-ons</span>
                      <span className="font-medium text-[#2C2018] text-right">
                        {orderResult.add_ons}
                      </span>
                    </div>
                  )}

                  {discountAmount > 0 && (
                    <div className="flex items-center justify-between gap-2 text-emerald-700">
                      <span>Diskon Referral</span>
                      <span className="font-semibold">
                        -Rp {discountAmount.toLocaleString("id-ID")}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-dashed border-[#E5DDD5]">
                    <span className="text-[#6B5B4E]">Total Pembayaran</span>
                    <span className="font-bold text-base text-[#2C2018]">
                      Rp {finalPayAmount.toLocaleString("id-ID")}
                    </span>
                  </div>

                  {paymentExpiresAt && (
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#8C7868]">
                      <span>Batas Waktu Bayar</span>
                      <span>{paymentExpiresAt}</span>
                    </div>
                  )}
                </div>
              )}

              <div className="pt-1 flex flex-col gap-2.5">
                {paymentLinkUrl && (
                  <Button
                    variant="gold"
                    className="h-11 w-full rounded-xl gap-2"
                    asChild
                  >
                    <a href={paymentLinkUrl}>
                      Lanjutkan Pembayaran{" "}
                      {orderResult?.payment?.payment_method || "QRIS"}
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </Button>
                )}

                <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
                  {paymentLinkUrl && (
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1 rounded-xl gap-1.5"
                      onClick={handleStartNewOrder}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Buat Pesanan Baru
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    className="flex-1 rounded-xl"
                    asChild
                  >
                    <Link to="/">Kembali ke Katalog</Link>
                  </Button>
                  {!paymentLinkUrl && (
                    <Button
                      variant="gold"
                      className="flex-1 rounded-xl"
                      asChild
                    >
                      <Link to="/login">Masuk ke Akun (Login)</Link>
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <>
              <header className="mb-6">
                <Link to="/" className="inline-block mb-3" aria-label="Invitaa.id">
                  <BrandLogo variant="light" className="h-8 w-auto" />
                </Link>
                <h1 className="mt-1 text-xl sm:text-2xl font-bold text-[#2C2018]">
                  Buat Pesanan Undangan
                </h1>
              </header>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div ref={themePickerRef} className="relative">
                  <Label htmlFor="theme-trigger" className="text-xs text-[#6B5B4E]">
                    Tema Undangan
                  </Label>
                  <button
                    id="theme-trigger"
                    type="button"
                    role="combobox"
                    aria-expanded={themeDropdownOpen}
                    aria-controls="theme-listbox"
                    disabled={loadingThemes || apiThemes.length === 0}
                    onClick={() => setThemeDropdownOpen((open) => !open)}
                    className="mt-1 flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-[#E5DDD5] bg-[#FAF6F1] px-3.5 py-2 text-left text-sm font-semibold text-[#2C2018] transition-colors hover:border-[#C9B7A6] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A8763E]/40 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span className="truncate">
                      {loadingThemes ? (
                        <span className="inline-flex items-center gap-2 font-normal text-[#6B5B4E]">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Memuat daftar tema
                        </span>
                      ) : apiThemes.length === 0 ? (
                        "Tidak ada tema aktif"
                      ) : chosenTheme ? (
                        <>
                          {chosenTheme.name}{" "}
                          <span className="font-normal text-[#6B5B4E]">
                            — Rp {Number(chosenTheme.price).toLocaleString("id-ID")}
                          </span>
                        </>
                      ) : (
                        "Pilih tema undangan..."
                      )}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#6B5B4E] transition-transform duration-200 ${themeDropdownOpen ? "rotate-180" : ""
                        }`}
                    />
                  </button>

                  {themeDropdownOpen && !loadingThemes && apiThemes.length > 0 && (
                    <div
                      id="theme-listbox"
                      role="listbox"
                      className="absolute left-0 right-0 z-40 mt-1.5 overflow-hidden rounded-2xl border border-[#E5DDD5] bg-white shadow-xl"
                    >
                      <div className="border-b border-[#EFE7DF] p-2.5">
                        <div className="relative">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A796B]" />
                          <input
                            ref={themeSearchInputRef}
                            type="text"
                            value={themeQuery}
                            onChange={(e) => setThemeQuery(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Escape") {
                                e.preventDefault()
                                setThemeDropdownOpen(false)
                              } else if (e.key === "ArrowDown") {
                                e.preventDefault()
                                setHighlightedIndex((prev) =>
                                  filteredThemes.length
                                    ? (prev + 1) % filteredThemes.length
                                    : 0
                                )
                              } else if (e.key === "ArrowUp") {
                                e.preventDefault()
                                setHighlightedIndex((prev) =>
                                  filteredThemes.length
                                    ? (prev - 1 + filteredThemes.length) %
                                    filteredThemes.length
                                    : 0
                                )
                              } else if (e.key === "Enter" && filteredThemes.length > 0) {
                                e.preventDefault()
                                const picked =
                                  filteredThemes[highlightedIndex] || filteredThemes[0]
                                if (picked) selectTheme(picked.id)
                              }
                            }}
                            placeholder="Cari nama tema undangan..."
                            className="h-9 w-full rounded-xl border border-[#E5DDD5] bg-[#FAF6F1] pl-9 pr-8 text-xs sm:text-sm text-[#2C2018] placeholder:text-[#8A796B] focus:border-[#A8763E] focus:outline-none"
                          />
                          {themeQuery && (
                            <button
                              type="button"
                              aria-label="Hapus pencarian"
                              onClick={() => {
                                setThemeQuery("")
                                themeSearchInputRef.current?.focus()
                              }}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#8A796B] hover:bg-[#EFE7DF] hover:text-[#2C2018]"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="max-h-60 overflow-y-auto p-1.5">
                        {filteredThemes.length === 0 ? (
                          <div className="px-3 py-6 text-center text-xs text-[#8A796B]">
                            Tema &ldquo;{themeQuery}&rdquo; tidak ditemukan.
                          </div>
                        ) : (
                          filteredThemes.map((theme, idx) => {
                            const isSelected = theme.id === selectedThemeId
                            const isHighlighted = idx === highlightedIndex
                            return (
                              <button
                                key={theme.id}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onMouseEnter={() => setHighlightedIndex(idx)}
                                onClick={() => selectTheme(theme.id)}
                                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition-colors ${isSelected
                                  ? "bg-[#F5ECE2] text-[#2C2018]"
                                  : isHighlighted
                                    ? "bg-[#FAF6F1] text-[#2C2018]"
                                    : "text-[#2C2018] hover:bg-[#FAF6F1]"
                                  }`}
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2">
                                    <span className="truncate text-sm font-semibold">
                                      {theme.name}
                                    </span>
                                    {theme.tag && (
                                      <span className="shrink-0 rounded-full bg-[#EFE5D8] px-2 py-0.5 text-[10px] font-semibold text-[#8A5A2B]">
                                        {theme.tag}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-[#6B5B4E]">
                                    Rp {Number(theme.price).toLocaleString("id-ID")}
                                  </p>
                                </div>
                                {isSelected && (
                                  <Check className="h-4 w-4 shrink-0 text-[#A8763E]" />
                                )}
                              </button>
                            )
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <Label htmlFor="customerName" className="text-xs text-[#6B5B4E]">
                    Nama Pemesan
                  </Label>
                  <Input
                    id="customerName"
                    required
                    autoComplete="name"
                    placeholder="Contoh: Budi Santoso"
                    value={customerName}
                    onChange={(event) => {
                      setCustomerName(event.target.value)
                      if (errorMsg) setErrorMsg("")
                    }}
                    className="mt-1 h-11 rounded-xl"
                  />
                </div>

                <div>
                  <Label htmlFor="email" className="text-xs text-[#6B5B4E]">
                    Email Aktif
                  </Label>
                  <Input
                    id="email"
                    required
                    type="email"
                    autoComplete="email"
                    placeholder="budi.santoso@example.com"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value)
                      if (errorMsg) setErrorMsg("")
                    }}
                    className="mt-1 h-11 rounded-xl"
                  />
                </div>

                <div>
                  <Label htmlFor="whatsapp" className="text-xs text-[#6B5B4E]">
                    Nomor WhatsApp Aktif
                  </Label>
                  <Input
                    id="whatsapp"
                    required
                    type="tel"
                    autoComplete="tel"
                    placeholder="Contoh: 628123456789"
                    value={whatsapp}
                    onChange={(event) => {
                      setWhatsapp(event.target.value)
                      if (errorMsg) setErrorMsg("")
                    }}
                    className={`mt-1 h-11 rounded-xl ${errorMsg ? "border-red-400 focus-visible:ring-red-400" : ""
                      }`}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-[#6B5B4E]">
                    Add-ons{" "}
                    <span className="text-[#8A796B] font-normal">(Opsional)</span>
                  </Label>
                  <div className="space-y-1">
                    {availableAddOns.map((addon) => {
                      const checked = selectedAddOns.includes(addon.id)
                      const isTooltipOpen = openAddOnTooltip === addon.id
                      return (
                        <div
                          key={addon.id}
                          className="relative flex items-center justify-between gap-3 rounded-lg px-1.5 py-1.5 transition-colors hover:bg-[#FAF6F1]"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <label className="flex items-center gap-2.5 cursor-pointer min-w-0">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleAddOn(addon.id)}
                                className="h-4 w-4 rounded border-[#C9B7A6] accent-[#A8763E] shrink-0 cursor-pointer"
                              />
                              <span className="text-xs sm:text-sm font-medium text-[#2C2018] truncate">
                                {addon.label}
                              </span>
                            </label>
                            <div
                              className="relative inline-flex items-center shrink-0"
                              onMouseEnter={() => setOpenAddOnTooltip(addon.id)}
                              onMouseLeave={() =>
                                setOpenAddOnTooltip((prev) =>
                                  prev === addon.id ? null : prev
                                )
                              }
                            >
                              <button
                                type="button"
                                aria-label={`Info ${addon.label}`}
                                onClick={(e) => {
                                  e.preventDefault()
                                  e.stopPropagation()
                                  setOpenAddOnTooltip((prev) =>
                                    prev === addon.id ? null : addon.id
                                  )
                                }}
                                onBlur={() =>
                                  setOpenAddOnTooltip((prev) =>
                                    prev === addon.id ? null : prev
                                  )
                                }
                                className="p-0.5 rounded-full text-[#8A796B] hover:text-[#2C2018] hover:bg-[#EFE5D8] transition cursor-pointer"
                              >
                                <Info className="w-3.5 h-3.5" />
                              </button>
                              {isTooltipOpen && (
                                <div
                                  role="tooltip"
                                  className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 z-30 w-56 rounded-xl bg-[#2C2018] px-3 py-2 text-[11px] leading-relaxed text-white shadow-lg pointer-events-none"
                                >
                                  {addon.description}
                                </div>
                              )}
                            </div>
                          </div>
                          <span className="shrink-0 text-xs font-semibold text-[#A8763E]">
                            +Rp {addon.price.toLocaleString("id-ID")}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <Label htmlFor="referralCode" className="text-xs text-[#6B5B4E]">
                    Kode Referral <span className="text-[#8A796B] font-normal">(Opsional)</span>
                  </Label>
                  <Input
                    id="referralCode"
                    type="text"
                    placeholder="Contoh: WDNGDN"
                    value={referralCode}
                    onChange={(event) => {
                      setReferralCode(event.target.value.toUpperCase())
                      if (errorMsg) setErrorMsg("")
                    }}
                    className="mt-1 h-11 rounded-xl uppercase tracking-wider font-mono placeholder:normal-case placeholder:tracking-normal placeholder:font-sans"
                  />
                  {errorMsg && (
                    <p className="mt-1.5 text-xs font-medium text-red-600">
                      {errorMsg}
                    </p>
                  )}
                </div>

                <div className="border-t border-[#E5DDD5] pt-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="text-[#6B5B4E]">Harga Tema</span>
                    <span className="font-semibold text-[#2C2018]">
                      Rp {amount.toLocaleString("id-ID")}
                    </span>
                  </div>
                  {activeAddOnItems.map((addon) => (
                    <div
                      key={addon.id}
                      className="flex items-center justify-between text-xs sm:text-sm"
                    >
                      <span className="text-[#6B5B4E]">{addon.label}</span>
                      <span className="font-semibold text-[#A8763E]">
                        +Rp {addon.price.toLocaleString("id-ID")}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between pt-2.5 border-t border-dashed border-[#E5DDD5]">
                    <span className="text-xs sm:text-sm font-semibold text-[#2C2018]">
                      Total Harga
                    </span>
                    <span className="text-lg font-extrabold text-[#2C2018]">
                      Rp {totalAmount.toLocaleString("id-ID")}
                    </span>
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="gold"
                  disabled={submitting || loadingThemes || !selectedThemeId}
                  className="h-11 w-full rounded-xl"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Mengirim Pesanan...
                    </>
                  ) : (
                    <>
                      Kirim Pesanan Sekarang
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>

                <p className="text-center text-xs text-[#6B5B4E] pt-1">
                  Sudah punya akun aktif?{" "}
                  <Link
                    to="/login"
                    className="font-semibold text-[#A8763E] underline"
                  >
                    Masuk di sini
                  </Link>
                </p>
              </form>
            </>
          )}
        </section>
      </div>
    </main>
  )
}
