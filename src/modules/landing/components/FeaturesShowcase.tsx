import { useState, useEffect } from "react"
import { Link } from "react-router-dom"
import {
  ArrowRight,
  CalendarHeart,
  Check,
  Clock,
  Copy,
  Gift,
  Images,
  MapPin,
  MessageSquareHeart,
  Music,
  Pause,
  Play,
  Send,
} from "lucide-react"

type FeatureTabId = "guest" | "gift" | "rsvp" | "event" | "media"

interface FeaturesShowcaseProps {
  onToast: (msg: string) => void
}

const FEATURE_TABS: {
  id: FeatureTabId
  label: string
  Icon: typeof Send
}[] = [
    { id: "guest", label: "Nama Tamu", Icon: Send },
    { id: "gift", label: "Amplop Digital", Icon: Gift },
    { id: "rsvp", label: "RSVP & Ucapan", Icon: MessageSquareHeart },
    { id: "event", label: "Acara & Maps", Icon: MapPin },
    { id: "media", label: "Galeri & Musik", Icon: Music },
  ]

const GUEST_PRESETS = [
  "Bapak Reza",
  "Ibu Sari & Keluarga",
  "Kak Dimas & Partner",
]

const DEMO_ACCOUNTS = [
  {
    id: "bca",
    bank: "Bank BCA",
    number: "1234 5678 90",
    raw: "1234567890",
    holder: "Raka Pratama",
    accent: "from-[#2E2118] via-[#211711] to-[#140E0A]",
  },
  {
    id: "mandiri",
    bank: "Bank Mandiri",
    number: "1300 0987 6543",
    raw: "130009876543",
    holder: "Nadia Azzahra",
    accent: "from-[#251E19] via-[#1C1713] to-[#110D0B]",
  },
  {
    id: "gopay",
    bank: "GoPay / E-Wallet",
    number: "0812 3456 7890",
    raw: "081234567890",
    holder: "Raka & Nadia",
    accent: "from-[#1F241F] via-[#171C17] to-[#101410]",
  },
] as const

const DEMO_EVENTS = [
  {
    id: "akad",
    title: "Akad Nikah",
    date: "Sabtu, 24 Okt 2026",
    time: "08:00 – 10:00 WIB",
    venue: "Masjid Al-Irsyad Satya",
    city: "Kota Baru Parahyangan, Bandung",
    coords: { top: "42%", left: "54%" },
  },
  {
    id: "resepsi",
    title: "Resepsi Pernikahan",
    date: "Sabtu, 24 Okt 2026",
    time: "11:00 – 14:00 WIB",
    venue: "Grand Ballroom Pullman",
    city: "Jl. Diponegoro No. 27, Bandung",
    coords: { top: "58%", left: "38%" },
  },
] as const

const GALLERY_PHOTOS = [
  { src: "/asset/img/pre3.jpeg", label: "Prewedding I" },
  { src: "/asset/img/pre9.jpeg", label: "Prewedding II" },
  { src: "/asset/img/pre1.jpeg", label: "Prewedding III" },
  { src: "/asset/img/pre6.jpeg", label: "Prewedding IV" },
]

interface DemoWish {
  id: string
  name: string
  status: "Hadir" | "Berhalangan"
  pax: number
  message: string
}

const INITIAL_WISHES: DemoWish[] = [
  {
    id: "w1",
    name: "Dimas Anggara",
    status: "Hadir",
    pax: 2,
    message: "Barakallah, semoga sakinah mawaddah warahmah!",
  },
  {
    id: "w2",
    name: "Nabila Putri",
    status: "Hadir",
    pax: 1,
    message: "Selamat menempuh hidup baru Raka & Nadia!",
  },
]

export function FeaturesShowcase({ onToast }: FeaturesShowcaseProps) {
  const [activeTab, setActiveTab] = useState<FeatureTabId>("guest")

  // Tab 1: Guest personalizer
  const [demoGuest, setDemoGuest] = useState("Bapak Reza")
  const [copiedGuestLink, setCopiedGuestLink] = useState(false)

  // Tab 2: Amplop Digital
  const [activeAccountIdx, setActiveAccountIdx] = useState(0)
  const [copiedAcc, setCopiedAcc] = useState(false)

  // Tab 3: Interactive RSVP & Ucapan
  const [wishes, setWishes] = useState<DemoWish[]>(INITIAL_WISHES)
  const [wishName, setWishName] = useState("")
  const [wishStatus, setWishStatus] = useState<"Hadir" | "Berhalangan">("Hadir")
  const [wishPax, setWishPax] = useState(2)
  const [wishText, setWishText] = useState("")

  // Tab 4: Live Countdown & Multi-Acara
  const [activeEventIdx, setActiveEventIdx] = useState(0)
  const [tick, setTick] = useState(() => Math.floor(Date.now() / 1000))

  // Tab 5: Vinyl Music & Interactive Photo Stack
  const [isPlaying, setIsPlaying] = useState(true)
  const [activePhotoIdx, setActivePhotoIdx] = useState(0)

  useEffect(() => {
    if (activeTab !== "event") return
    const interval = window.setInterval(() => {
      setTick(Math.floor(Date.now() / 1000))
    }, 1000)
    return () => window.clearInterval(interval)
  }, [activeTab])

  const cleanGuest = demoGuest.trim() || "Bapak / Ibu / Saudara/i"
  const personalUrl = `invitaa.id/u/raka-nadia?to=${encodeURIComponent(cleanGuest)}`
  const currentAccount = DEMO_ACCOUNTS[activeAccountIdx]
  const currentEvent = DEMO_EVENTS[activeEventIdx]

  // Dynamic countdown anchored 42 days ahead so it always ticks cleanly
  const countdown = (() => {
    const secsInDay = 86400
    const rem = (42 * secsInDay + 19532 - (tick % secsInDay) + secsInDay) % (90 * secsInDay)
    const days = Math.floor(rem / secsInDay)
    const hours = Math.floor((rem % secsInDay) / 3600)
    const mins = Math.floor((rem % 3600) / 60)
    const secs = rem % 60
    return [
      { value: String(days).padStart(2, "0"), label: "Hari" },
      { value: String(hours).padStart(2, "0"), label: "Jam" },
      { value: String(mins).padStart(2, "0"), label: "Menit" },
      { value: String(secs).padStart(2, "0"), label: "Detik" },
    ]
  })()

  const totalHadir = wishes.filter((w) => w.status === "Hadir").length + 40
  const totalPax =
    wishes
      .filter((w) => w.status === "Hadir")
      .reduce((acc, w) => acc + w.pax, 0) + 83

  const handleSubmitDemoWish = (e: React.FormEvent) => {
    e.preventDefault()
    const nextWish: DemoWish = {
      id: `w-${Date.now()}`,
      name: wishName.trim() || "Tamu Undangan",
      status: wishStatus,
      pax: wishStatus === "Hadir" ? wishPax : 0,
      message:
        wishText.trim() || "Selamat berbahagia, semoga langgeng selalu!",
    }
    setWishes((prev) => [nextWish, ...prev].slice(0, 4))
    setWishName("")
    setWishText("")
    onToast("Ucapan demo masuk ke buku tamu!")
  }

  return (
    <section
      className="w-full bg-[#FFFDF9] py-16 sm:py-20 scroll-mt-20"
      id="fitur"
    >
      <div className="max-w-[1320px] mx-auto px-5 sm:px-6">
        {/* Header + Interactive Pill Selector */}
        <div
          data-aos="fade-up"
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8"
        >
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#A8763E]">
              Fitur Lengkap
            </p>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#2C2018] mt-1.5">
              Coba Fitur{" "}
              <em className="text-[#A8763E] italic font-semibold">
                Secara Langsung
              </em>
            </h2>
          </div>

          {/* Interactive Feature Tab Dock */}
          <div
            role="tablist"
            aria-label="Fitur Undangan"
            className="flex flex-wrap items-center gap-1.5 sm:gap-2"
          >
            {FEATURE_TABS.map(({ id, label, Icon }) => {
              const active = activeTab === id
              return (
                <button
                  key={id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-full text-xs sm:text-[13px] font-semibold border transition-all duration-300 cursor-pointer ${active
                    ? "bg-[#2C2018] text-white border-[#2C2018] shadow-[0_10px_24px_-10px_rgba(44,32,24,0.45)]"
                    : "bg-white text-[#6B5B4E] border-[#E5DDD5] hover:border-[#C89B57] hover:text-[#2C2018]"
                    }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 transition-colors ${active ? "text-[#E5C27A]" : "text-[#A8763E]"
                      }`}
                  />
                  <span>{label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Interactive Split Playground Stage */}
        <div
          data-aos="fade-up"
          className="rounded-[28px] overflow-hidden border border-[#E5DDD5] bg-white shadow-[0_24px_60px_-28px_rgba(44,32,24,0.16)] grid grid-cols-1 lg:grid-cols-12 min-h-[370px]"
        >
          {/* ==================== TAB 1: NAMA TAMU ==================== */}
          {activeTab === "guest" && (
            <>
              <div
                key="guest-left"
                className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6 animate-nf-fade-up"
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-xl bg-[#FAF6F1] border border-[#E5DDD5] text-[#A8763E] grid place-items-center">
                      <Send className="w-4 h-4" />
                    </span>
                    <h3 className="font-serif-display text-2xl font-bold text-[#2C2018]">
                      Nama Tamu Unlimited
                    </h3>
                  </div>

                  {/* Live Guest Input */}
                  <div className="space-y-2">
                    <label
                      htmlFor="demo-guest-input"
                      className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8C7868]"
                    >
                      Ketik Nama Tamu
                    </label>
                    <input
                      id="demo-guest-input"
                      type="text"
                      value={demoGuest}
                      onChange={(e) => setDemoGuest(e.target.value)}
                      placeholder="Cth: Bapak Reza & Keluarga"
                      className="w-full h-11 px-4 rounded-xl bg-[#FAF6F1] border border-[#E5DDD5] text-sm font-semibold text-[#2C2018] outline-none focus:border-[#C89B57] transition"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {GUEST_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setDemoGuest(preset)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${demoGuest === preset
                            ? "bg-[#2C2018] text-[#E5C27A] border-[#2C2018]"
                            : "bg-[#FAF6F1] text-[#6B5B4E] border-[#E5DDD5] hover:border-[#C89B57]"
                            }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#F0E8DE]">
                  <span className="text-xs font-medium text-[#8C7868]">
                    Tanpa batas kuota · Siap kirim WA
                  </span>
                  <Link
                    to="/tema"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#A8763E] hover:text-[#2C2018] transition"
                  >
                    Coba di Tema
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* Right Espresso Live Envelope Preview */}
              <div
                key="guest-right"
                className="lg:col-span-7 relative overflow-hidden bg-[#211711] bg-gradient-to-br from-[#2C2018] via-[#211711] to-[#17100C] p-6 sm:p-8 text-[#FAF6F1] flex flex-col justify-between gap-5"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 hero-stage-grid"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full bg-[#C89B57]/16 blur-3xl"
                />

                {/* Live Invitation Cover Card */}
                <div className="relative z-10 my-auto mx-auto w-full max-w-md rounded-2xl bg-[#FAF6F1] text-[#2C2018] border border-[#E5C27A]/40 p-6 text-center shadow-2xl space-y-3 animate-nf-fade-up">
                  <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#A8763E]">
                    The Wedding Of
                  </p>
                  <p className="font-serif-display text-2xl sm:text-3xl font-bold text-[#2C2018]">
                    Raka &amp; Nadia
                  </p>
                  <div className="mx-auto w-14 h-px bg-[#C89B57]/60" />
                  <div className="pt-1 space-y-0.5">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-[#8C7868]">
                      Kepada Yth.
                    </p>
                    <p
                      key={cleanGuest}
                      className="font-serif-display text-lg sm:text-xl font-bold text-[#A8763E] truncate animate-nf-fade-up"
                    >
                      {cleanGuest}
                    </p>
                  </div>
                </div>

                {/* Live Generated URL + Copy */}
                <div className="relative z-10 rounded-2xl bg-white/[0.08] border border-white/12 px-4 py-3 flex items-center justify-between gap-3">
                  <span className="font-mono text-xs text-[#E5C27A] truncate">
                    {personalUrl}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(`https://${personalUrl}`).catch(() => { })
                      setCopiedGuestLink(true)
                      onToast(`Link untuk "${cleanGuest}" disalin!`)
                      window.setTimeout(() => setCopiedGuestLink(false), 1800)
                    }}
                    className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-[#C89B57] hover:bg-[#dfb253] text-[#17100C] px-3 py-1.5 text-xs font-bold transition cursor-pointer"
                  >
                    {copiedGuestLink ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Tersalin
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Salin
                      </>
                    )}
                  </button>
                </div>
              </div>
            </>
          )}

          {/* ==================== TAB 2: AMPLOP DIGITAL ==================== */}
          {activeTab === "gift" && (
            <>
              <div
                key="gift-left"
                className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6 animate-nf-fade-up"
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-xl bg-[#FAF6F1] border border-[#E5DDD5] text-[#A8763E] grid place-items-center">
                      <Gift className="w-4 h-4" />
                    </span>
                    <h3 className="font-serif-display text-2xl font-bold text-[#2C2018]">
                      Amplop Digital 0%
                    </h3>
                  </div>

                  {/* Bank / E-Wallet Selector */}
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8C7868]">
                      Pilih Rekening Tujuan
                    </p>
                    <div className="space-y-2">
                      {DEMO_ACCOUNTS.map((acc, idx) => {
                        const active = idx === activeAccountIdx
                        return (
                          <button
                            key={acc.id}
                            type="button"
                            onClick={() => {
                              setActiveAccountIdx(idx)
                              setCopiedAcc(false)
                            }}
                            className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl border text-left transition-all cursor-pointer ${active
                              ? "bg-[#FAF6F1] border-[#C89B57] shadow-xs"
                              : "bg-white border-[#E5DDD5] hover:border-[#D5C7B8]"
                              }`}
                          >
                            <div>
                              <p className="text-xs font-bold text-[#2C2018]">
                                {acc.bank}
                              </p>
                              <p className="text-[11px] font-mono text-[#8C7868]">
                                {acc.number}
                              </p>
                            </div>
                            <span
                              className={`w-2.5 h-2.5 rounded-full transition ${active ? "bg-[#C89B57]" : "bg-[#E5DDD5]"
                                }`}
                            />
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>

              </div>

              {/* Right Metallic Bank Card Stage */}
              <div
                key="gift-right"
                className="lg:col-span-7 relative overflow-hidden bg-[#211711] bg-gradient-to-br from-[#2C2018] via-[#211711] to-[#17100C] p-6 sm:p-8 text-[#FAF6F1] flex items-center justify-center"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 hero-stage-grid"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-[#C89B57]/18 blur-3xl"
                />

                <div
                  key={currentAccount.id}
                  className={`relative z-10 w-full max-w-md rounded-3xl bg-gradient-to-br ${currentAccount.accent} border border-[#E5C27A]/35 p-6 sm:p-7 shadow-[0_28px_64px_-20px_rgba(0,0,0,0.65)] space-y-6 animate-nf-fade-up`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#E5C27A]">
                        Wedding Gift
                      </p>
                      <p className="font-serif-display text-xl font-bold text-white mt-0.5">
                        {currentAccount.bank}
                      </p>
                    </div>
                  </div>

                  {/* Chip + Number */}
                  <div className="space-y-2">
                    <div className="w-10 h-7 rounded-md bg-gradient-to-br from-[#E5C27A] via-[#C89B57] to-[#986B32] opacity-90" />
                    <p className="font-mono text-xl sm:text-2xl font-bold tracking-[0.16em] text-white">
                      {currentAccount.number}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
                    <div>
                      <p className="text-[9px] uppercase tracking-[0.18em] text-white/50">
                        Atas Nama
                      </p>
                      <p className="text-xs sm:text-sm font-semibold text-white">
                        {currentAccount.holder}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(currentAccount.raw).catch(() => { })
                        setCopiedAcc(true)
                        onToast(`Nomor ${currentAccount.bank} berhasil disalin!`)
                        window.setTimeout(() => setCopiedAcc(false), 1800)
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#C89B57] hover:bg-[#dfb253] text-[#17100C] px-3.5 py-2 text-xs font-bold transition cursor-pointer"
                    >
                      {copiedAcc ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Tersalin
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" /> Salin Nomor
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ==================== TAB 3: RSVP & UCAPAN ==================== */}
          {activeTab === "rsvp" && (
            <>
              <form
                key="rsvp-left"
                onSubmit={handleSubmitDemoWish}
                className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-4 animate-nf-fade-up"
              >
                <div className="space-y-3.5">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-xl bg-[#FAF6F1] border border-[#E5DDD5] text-[#A8763E] grid place-items-center">
                      <MessageSquareHeart className="w-4 h-4" />
                    </span>
                    <h3 className="font-serif-display text-2xl font-bold text-[#2C2018]">
                      RSVP &amp; Buku Tamu
                    </h3>
                  </div>

                  <input
                    type="text"
                    value={wishName}
                    onChange={(e) => setWishName(e.target.value)}
                    placeholder="Nama kamu (cth: Fian)"
                    className="w-full h-10 px-3.5 rounded-xl bg-[#FAF6F1] border border-[#E5DDD5] text-xs sm:text-sm text-[#2C2018] outline-none focus:border-[#C89B57]"
                  />

                  <div className="flex items-center gap-2">
                    {(["Hadir", "Berhalangan"] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setWishStatus(st)}
                        className={`flex-1 h-9 rounded-xl text-xs font-semibold border transition cursor-pointer ${wishStatus === st
                          ? "bg-[#2C2018] text-[#E5C27A] border-[#2C2018]"
                          : "bg-[#FAF6F1] text-[#6B5B4E] border-[#E5DDD5]"
                          }`}
                      >
                        {st}
                      </button>
                    ))}
                    {wishStatus === "Hadir" && (
                      <div className="inline-flex items-center rounded-xl border border-[#E5DDD5] bg-[#FAF6F1] h-9 px-1">
                        {[1, 2, 3].map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setWishPax(p)}
                            className={`w-7 h-7 rounded-lg text-xs font-bold transition cursor-pointer ${wishPax === p
                              ? "bg-[#C89B57] text-[#17100C]"
                              : "text-[#6B5B4E] hover:text-[#2C2018]"
                              }`}
                          >
                            {p}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <input
                    type="text"
                    value={wishText}
                    onChange={(e) => setWishText(e.target.value)}
                    placeholder="Tulis ucapan singkat..."
                    className="w-full h-10 px-3.5 rounded-xl bg-[#FAF6F1] border border-[#E5DDD5] text-xs sm:text-sm text-[#2C2018] outline-none focus:border-[#C89B57]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full h-10 rounded-xl bg-[#2C2018] hover:bg-[#A8763E] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Kirim Ucapan Demo
                </button>
              </form>

              {/* Right Live Guestbook Feed */}
              <div
                key="rsvp-right"
                className="lg:col-span-7 relative overflow-hidden bg-[#211711] bg-gradient-to-br from-[#2C2018] via-[#211711] to-[#17100C] p-6 sm:p-8 text-[#FAF6F1] flex flex-col justify-between gap-4"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 hero-stage-grid"
                />

                {/* Live Attendance Stats */}
                <div className="relative z-10 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-white/[0.07] border border-white/12 px-4 py-3">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-white/60">
                      Konfirmasi Hadir
                    </p>
                    <p className="font-serif-display text-2xl font-bold text-[#E5C27A] mt-0.5">
                      {totalHadir} Tamu
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/[0.07] border border-white/12 px-4 py-3">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-white/60">
                      Total Estimasi
                    </p>
                    <p className="font-serif-display text-2xl font-bold text-white mt-0.5">
                      {totalPax} Pax
                    </p>
                  </div>
                </div>

                {/* Live Wishes Stack */}
                <div className="relative z-10 space-y-2.5 flex-1 flex flex-col justify-center">
                  {wishes.slice(0, 3).map((w) => (
                    <div
                      key={w.id}
                      className="rounded-2xl bg-[#FAF6F1] text-[#2C2018] px-4 py-3 shadow-md space-y-1 animate-nf-fade-up"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold truncate">{w.name}</span>
                        <span
                          className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold ${w.status === "Hadir"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                            }`}
                        >
                          {w.status === "Hadir" ? `Hadir · ${w.pax} Pax` : "Berhalangan"}
                        </span>
                      </div>
                      <p className="text-xs text-[#6B5B4E] line-clamp-1">
                        “{w.message}”
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* ==================== TAB 4: ACARA & MAPS ==================== */}
          {activeTab === "event" && (
            <>
              <div
                key="event-left"
                className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-5 animate-nf-fade-up"
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-xl bg-[#FAF6F1] border border-[#E5DDD5] text-[#A8763E] grid place-items-center">
                      <CalendarHeart className="w-4 h-4" />
                    </span>
                    <h3 className="font-serif-display text-2xl font-bold text-[#2C2018]">
                      Multi-Acara &amp; Maps
                    </h3>
                  </div>

                  {/* Event Switcher Cards */}
                  <div className="space-y-2.5">
                    {DEMO_EVENTS.map((ev, idx) => {
                      const active = idx === activeEventIdx
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => setActiveEventIdx(idx)}
                          className={`w-full text-left rounded-2xl p-4 border transition-all cursor-pointer ${active
                            ? "bg-[#FAF6F1] border-[#C89B57] shadow-xs"
                            : "bg-white border-[#E5DDD5] hover:border-[#D5C7B8]"
                            }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-sm text-[#2C2018]">
                              {ev.title}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#A8763E]">
                              <Clock className="w-3 h-3" />
                              {ev.time}
                            </span>
                          </div>
                          <p className="text-xs text-[#6B5B4E] mt-1">
                            {ev.venue}
                          </p>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#F0E8DE] text-xs font-medium text-[#8C7868]">
                  Countdown real-time · Simpan Kalender · Rute Google Maps
                </div>
              </div>

              {/* Right Live Countdown + Animated Map Pin Stage */}
              <div
                key="event-right"
                className="lg:col-span-7 relative overflow-hidden bg-[#211711] bg-gradient-to-br from-[#2C2018] via-[#211711] to-[#17100C] p-6 sm:p-8 text-[#FAF6F1] flex flex-col justify-between gap-5"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 hero-stage-grid"
                />

                {/* Live Ticking Countdown */}
                <div className="relative z-10 grid grid-cols-4 gap-2.5">
                  {countdown.map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl bg-white/[0.08] border border-white/12 py-3 px-2 text-center"
                    >
                      <p className="font-serif-display text-2xl sm:text-3xl font-bold text-[#E5C27A] tabular-nums">
                        {item.value}
                      </p>
                      <p className="text-[10px] uppercase tracking-[0.16em] text-white/60 mt-0.5">
                        {item.label}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Stylized Architectural Map Radar */}
                <div className="relative z-10 flex-1 min-h-[168px] rounded-2xl bg-[#1A130F] border border-white/12 overflow-hidden flex items-end p-4">
                  {/* Decorative Map Roads */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 400 180"
                    className="pointer-events-none absolute inset-0 w-full h-full opacity-25"
                  >
                    <path
                      d="M0 45 Q120 75 210 55 T400 95"
                      fill="none"
                      stroke="#E5C27A"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M40 180 Q150 110 260 120 T390 20"
                      fill="none"
                      stroke="#FAF6F1"
                      strokeWidth="1"
                      strokeDasharray="4 4"
                    />
                    <path
                      d="M140 0 L195 180"
                      fill="none"
                      stroke="#FAF6F1"
                      strokeWidth="1"
                      opacity="0.6"
                    />
                  </svg>

                  {/* Animated Moving Gold Location Pin */}
                  <div
                    style={{
                      top: currentEvent.coords.top,
                      left: currentEvent.coords.left,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  >
                    <span className="absolute -inset-3 rounded-full bg-[#C89B57]/30 animate-ping" />
                    <span className="relative w-8 h-8 rounded-full bg-[#C89B57] text-[#17100C] grid place-items-center shadow-lg">
                      <MapPin className="w-4 h-4" />
                    </span>
                  </div>

                  {/* Floating Venue Card */}
                  <div
                    key={currentEvent.id}
                    className="relative z-10 w-full rounded-xl bg-[#FAF6F1]/95 text-[#2C2018] px-3.5 py-2.5 flex items-center justify-between gap-3 animate-nf-fade-up"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">
                        {currentEvent.venue}
                      </p>
                      <p className="text-[11px] text-[#6B5B4E] truncate">
                        {currentEvent.date} · {currentEvent.city}
                      </p>
                    </div>
                    <span className="shrink-0 px-2.5 py-1 rounded-lg bg-[#2C2018] text-[#E5C27A] text-[10px] font-bold">
                      Google Maps
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ==================== TAB 5: GALERI & MUSIK ==================== */}
          {activeTab === "media" && (
            <>
              <div
                key="media-left"
                className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-5 animate-nf-fade-up"
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-xl bg-[#FAF6F1] border border-[#E5DDD5] text-[#A8763E] grid place-items-center">
                      <Images className="w-4 h-4" />
                    </span>
                    <h3 className="font-serif-display text-2xl font-bold text-[#2C2018]">
                      Galeri HD &amp; Musik
                    </h3>
                  </div>

                  {/* Interactive Vinyl Music Controller */}
                  <div className="rounded-2xl bg-[#FAF6F1] border border-[#E5DDD5] p-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        style={{
                          animationPlayState: isPlaying ? "running" : "paused",
                        }}
                        className="w-11 h-11 rounded-full bg-gradient-to-br from-[#2C2018] via-[#17100C] to-[#3B2A1E] border-2 border-[#C89B57]/70 grid place-items-center shrink-0 animate-vinyl-spin"
                      >
                        <span className="w-3.5 h-3.5 rounded-full bg-[#E5C27A] border-2 border-[#17100C]" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#2C2018] truncate">
                          Backsound MP3 Autoplay
                        </p>
                        <p className="text-[11px] text-[#8C7868]">
                          {isPlaying ? "Sedang diputar..." : "Dijeda"}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={isPlaying ? "Jeda musik" : "Putar musik"}
                      onClick={() => setIsPlaying((p) => !p)}
                      className="w-9 h-9 rounded-full bg-[#2C2018] hover:bg-[#A8763E] text-[#E5C27A] hover:text-white grid place-items-center transition shrink-0 cursor-pointer"
                    >
                      {isPlaying ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4 translate-x-0.5" />
                      )}
                    </button>
                  </div>

                  {/* Photo Thumbnail Strip */}
                  <div className="grid grid-cols-4 gap-2">
                    {GALLERY_PHOTOS.map((photo, idx) => {
                      const active = idx === activePhotoIdx
                      return (
                        <button
                          key={photo.src}
                          type="button"
                          onClick={() => setActivePhotoIdx(idx)}
                          className={`relative aspect-square rounded-xl overflow-hidden border-2 transition cursor-pointer ${active
                            ? "border-[#C89B57] scale-[1.03]"
                            : "border-transparent opacity-65 hover:opacity-100"
                            }`}
                        >
                          <img
                            src={photo.src}
                            alt={photo.label}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#F0E8DE] text-xs font-medium text-[#8C7868]">
                  Upload foto HD, tulis Love Story &amp; pasang MP3 favoritmu
                </div>
              </div>

              {/* Right Interactive Photo Fan Stage */}
              <div
                key="media-right"
                className="lg:col-span-7 relative overflow-hidden bg-[#211711] bg-gradient-to-br from-[#2C2018] via-[#211711] to-[#17100C] p-6 sm:p-8 flex items-center justify-center min-h-[300px]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 hero-stage-grid"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full bg-[#C89B57]/18 blur-3xl"
                />

                {/* Clickable Interactive Photo Stack */}
                <div className="relative z-10 w-full max-w-[340px] h-[250px] flex items-center justify-center">
                  {GALLERY_PHOTOS.map((photo, idx) => {
                    const total = GALLERY_PHOTOS.length
                    const rel = (idx - activePhotoIdx + total) % total
                    const isFront = rel === 0
                    const transform =
                      rel === 0
                        ? "translateX(0px) translateY(0px) rotate(0deg) scale(1)"
                        : rel === 1
                          ? "translateX(56px) translateY(8px) rotate(8deg) scale(0.88)"
                          : rel === total - 1
                            ? "translateX(-56px) translateY(8px) rotate(-8deg) scale(0.88)"
                            : "translateX(0px) translateY(16px) rotate(2deg) scale(0.78)"
                    const zIndex = isFront ? 30 : rel === 1 || rel === total - 1 ? 20 : 10
                    const opacity = isFront ? 1 : rel === 1 || rel === total - 1 ? 0.72 : 0.35

                    return (
                      <button
                        key={photo.src}
                        type="button"
                        onClick={() =>
                          setActivePhotoIdx(isFront ? (idx + 1) % total : idx)
                        }
                        style={{ transform, zIndex, opacity }}
                        className="absolute w-[195px] sm:w-[215px] aspect-[4/5] rounded-2xl bg-[#FAF6F1] p-2 pb-7 shadow-[0_24px_48px_-14px_rgba(0,0,0,0.65)] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer hover:brightness-105"
                      >
                        <img
                          src={photo.src}
                          alt={photo.label}
                          className="w-full h-full object-cover rounded-xl"
                        />
                        <span className="absolute bottom-2 inset-x-0 text-center font-serif-display text-[11px] font-bold text-[#2C2018]">
                          {photo.label}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {/* Animated Equalizer Indicator */}
                <div className="absolute bottom-4 right-5 z-20 inline-flex items-center gap-2 rounded-full bg-white/[0.08] border border-white/12 px-3 py-1.5 text-[11px] text-white/80">
                  <div className="flex items-end gap-0.5 h-3">
                    <span
                      style={{
                        animationPlayState: isPlaying ? "running" : "paused",
                      }}
                      className="w-0.5 rounded-full bg-[#E5C27A] animate-eq-1"
                    />
                    <span
                      style={{
                        animationPlayState: isPlaying ? "running" : "paused",
                      }}
                      className="w-0.5 rounded-full bg-[#C89B57] animate-eq-2"
                    />
                    <span
                      style={{
                        animationPlayState: isPlaying ? "running" : "paused",
                      }}
                      className="w-0.5 rounded-full bg-[#E5C27A] animate-eq-3"
                    />
                  </div>
                  <span>{isPlaying ? "MP3 Active" : "Paused"}</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
