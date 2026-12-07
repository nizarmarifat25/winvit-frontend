import { useState, useMemo, type FormEvent } from "react"
import {
  Calendar,
  CheckCircle2,
  ExternalLink,
  Eye,
  FileHeart,
  Gift,
  HelpCircle,
  Loader2,
  MapPin,
  Music,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import {
  DataTable,
  type DataTableColumn,
} from "@/components/ui/data-table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  createAdminInvitationApi,
  getAdminInvitationDetailApi,
  type AdminCreateInvitationPayload,
} from "@/lib/api"
import { buildCoupleSlug } from "@/lib/slug"
import {
  buildInstagramSocialUrl,
  extractInstagramHandle,
  formatInstagramDisplay,
} from "@/lib/social"
import {
  finalizeSlug,
  sanitizeSlugInput,
  useSlugAvailability,
} from "@/hooks/useSlugAvailability"
import { QUOTE_PRESETS } from "@/data/quotes"
import type { ThemeItem } from "@/types/winvit"

interface AdminInvitationsTabProps {
  invitations: any[]
  loadingInvitations: boolean
  adminThemes: any[]
  localThemes: ThemeItem[]
  onRefresh: () => Promise<void>
}

interface DraftEventRow {
  name: string
  date: string
  startTime: string
  endTime: string
  location_name: string
  location_address: string
  location_url: string
}

interface DraftGiftRow {
  account_name: string
  account_number: string
  on_behalf_of: string
}

interface DraftFaqRow {
  question: string
  answer: string
  is_published: boolean
}

function formatDate(iso?: string | null) {
  if (!iso) return "-"
  const d = new Date(iso)
  if (isNaN(d.getTime())) return iso
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d)
}

function formatDateTime(iso?: string | null) {
  if (!iso) return "-"
  const d = new Date(iso)
  if (isNaN(d.getTime())) return iso
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d)
}

function toIsoOffset(dateStr: string, timeStr: string) {
  const safeDate = dateStr || "2027-06-19"
  const safeTime = timeStr && timeStr.length >= 5 ? timeStr.slice(0, 5) : "09:00"
  return `${safeDate}T${safeTime}:00+07:00`
}

export function AdminInvitationsTab({
  invitations,
  loadingInvitations,
  adminThemes,
  localThemes,
  onRefresh,
}: AdminInvitationsTabProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">(
    "all"
  )
  const [notice, setNotice] = useState("")
  const [listError, setListError] = useState("")

  // Detail modal state (GET /api/v1/admin/invitations/:id)
  const [detailOpen, setDetailOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState("")
  const [detailData, setDetailData] = useState<any | null>(null)

  // Create modal state (POST /api/v1/admin/invitations)
  const [createOpen, setCreateOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [createError, setCreateError] = useState("")

  const themeOptions = useMemo(() => {
    if (adminThemes.length > 0) {
      return adminThemes.map((t) => ({
        id: String(t.id),
        label: String(t.name || t.id),
      }))
    }
    return localThemes.map((t) => ({
      id: String(t.backendId || t.id),
      label: t.title,
    }))
  }, [adminThemes, localThemes])

  const [themeId, setThemeId] = useState("")
  const [slug, setSlug] = useState("")
  const [slugTouched, setSlugTouched] = useState(false)
  const [groomName, setGroomName] = useState("")
  const [groomNickname, setGroomNickname] = useState("")
  const [groomInfo, setGroomInfo] = useState("")
  const [groomSocial, setGroomSocial] = useState("")
  const [brideName, setBrideName] = useState("")
  const [brideNickname, setBrideNickname] = useState("")
  const [brideInfo, setBrideInfo] = useState("")
  const [brideSocial, setBrideSocial] = useState("")
  const [musicUrl, setMusicUrl] = useState("")
  const [quotePreset, setQuotePreset] = useState("")
  const [isPublished, setIsPublished] = useState(false)
  const slugCheck = useSlugAvailability(slug, { enabled: createOpen })
  const [events, setEvents] = useState<DraftEventRow[]>([
    {
      name: "Akad Nikah",
      date: "2027-06-19",
      startTime: "08:00",
      endTime: "10:00",
      location_name: "",
      location_address: "",
      location_url: "",
    },
  ])
  const [gifts, setGifts] = useState<DraftGiftRow[]>([
    { account_name: "BCA", account_number: "", on_behalf_of: "" },
  ])
  const [faqs, setFaqs] = useState<DraftFaqRow[]>([
    { question: "", answer: "", is_published: true },
  ])

  const resolveThemeLabel = (tId?: string, inv?: any) => {
    if (inv?.theme?.name) return inv.theme.name
    if (inv?.theme_name) return inv.theme_name
    if (!tId) return "-"
    const fromAdmin = adminThemes.find((t) => t.id === tId)
    if (fromAdmin?.name) return fromAdmin.name
    const fromLocal = localThemes.find(
      (t) => t.backendId === tId || t.id === tId
    )
    return fromLocal?.title || tId
  }

  const stats = useMemo(() => {
    const published = invitations.filter((i) => Boolean(i.is_published)).length
    return {
      total: invitations.length,
      published,
      draft: invitations.length - published,
    }
  }, [invitations])

  const filteredInvitations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return invitations.filter((inv) => {
      const pub = Boolean(inv.is_published)
      const matchStatus =
        statusFilter === "all" ||
        (statusFilter === "published" && pub) ||
        (statusFilter === "draft" && !pub)
      const matchQuery =
        !q ||
        String(inv.slug || "")
          .toLowerCase()
          .includes(q) ||
        String(inv.groom_name || "")
          .toLowerCase()
          .includes(q) ||
        String(inv.bride_name || "")
          .toLowerCase()
          .includes(q) ||
        String(inv.groom_nickname || "")
          .toLowerCase()
          .includes(q) ||
        String(inv.bride_nickname || "")
          .toLowerCase()
          .includes(q) ||
        String(resolveThemeLabel(inv.theme_id, inv))
          .toLowerCase()
          .includes(q)
      return matchStatus && matchQuery
    })
  }, [invitations, searchQuery, statusFilter, adminThemes, localThemes])

  const openCreateModal = () => {
    setThemeId(themeOptions[0]?.id || "")
    setSlug("")
    setSlugTouched(false)
    setGroomName("")
    setGroomNickname("")
    setGroomInfo("")
    setGroomSocial("")
    setBrideName("")
    setBrideNickname("")
    setBrideInfo("")
    setBrideSocial("")
    setMusicUrl("")
    setQuotePreset("")
    setIsPublished(false)
    setEvents([
      {
        name: "Akad Nikah",
        date: "2027-06-19",
        startTime: "08:00",
        endTime: "10:00",
        location_name: "",
        location_address: "",
        location_url: "",
      },
    ])
    setGifts([{ account_name: "BCA", account_number: "", on_behalf_of: "" }])
    setFaqs([{ question: "", answer: "", is_published: true }])
    setCreateError("")
    setCreateOpen(true)
  }

  const syncAutoSlug = (nextGroomNick: string, nextBrideNick: string) => {
    if (slugTouched) return
    const auto = buildCoupleSlug(nextGroomNick, nextBrideNick)
    if (auto) setSlug(auto)
  }

  const handleOpenDetail = async (inv: any) => {
    setDetailOpen(true)
    setDetailLoading(true)
    setDetailError("")
    setDetailData(inv)
    try {
      const fresh = await getAdminInvitationDetailApi(inv.id)
      if (fresh) {
        setDetailData(fresh)
      }
    } catch (err: any) {
      setDetailError(err?.message || "Gagal memuat detail undangan.")
    } finally {
      setDetailLoading(false)
    }
  }

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setCreateError("")

    if (!themeId.trim()) {
      setCreateError("Pilih tema undangan terlebih dahulu.")
      return
    }
    const cleanSlug = finalizeSlug(slug)
    if (!cleanSlug) {
      setCreateError("Slug undangan wajib diisi.")
      return
    }
    if (slugCheck.status === "taken") {
      setCreateError("Slug sudah digunakan undangan lain. Silakan ganti slug.")
      return
    }

    const payload: AdminCreateInvitationPayload = {
      theme_id: themeId.trim(),
      slug: cleanSlug,
      groom_name: groomName.trim(),
      groom_nickname: groomNickname.trim() || groomName.trim(),
      groom_info: groomInfo.trim(),
      groom_social_link: buildInstagramSocialUrl(groomSocial),
      bride_name: brideName.trim(),
      bride_nickname: brideNickname.trim() || brideName.trim(),
      bride_info: brideInfo.trim(),
      bride_social_link: buildInstagramSocialUrl(brideSocial),
      music_url: musicUrl.trim() ? musicUrl.trim() : null,
      quote_preset: quotePreset.trim() ? quotePreset.trim() : null,
      is_published: isPublished,
      events: events
        .filter((ev) => ev.name.trim())
        .map((ev, idx) => ({
          name: ev.name.trim(),
          start_time: toIsoOffset(ev.date, ev.startTime),
          end_time: toIsoOffset(ev.date, ev.endTime),
          location_name: ev.location_name.trim(),
          location_address: ev.location_address.trim(),
          location_url: ev.location_url.trim(),
          sort_order: idx + 1,
        })),
      gifts: gifts
        .filter((g) => g.account_name.trim() && g.account_number.trim())
        .map((g, idx) => ({
          account_name: g.account_name.trim(),
          account_number: g.account_number.trim(),
          on_behalf_of: g.on_behalf_of.trim(),
          sort_order: idx + 1,
        })),
      faqs: faqs
        .filter((f) => f.question.trim() && f.answer.trim())
        .map((f, idx) => ({
          question: f.question.trim(),
          answer: f.answer.trim(),
          sort_order: idx + 1,
          is_published: f.is_published,
        })),
    }

    setSaving(true)
    try {
      await createAdminInvitationApi(payload)
      setCreateOpen(false)
      setNotice(`Undangan "/u/${cleanSlug}" berhasil dibuat.`)
      await onRefresh()
      window.setTimeout(() => setNotice(""), 3500)
    } catch (err: any) {
      setCreateError(err?.message || "Gagal membuat undangan.")
    } finally {
      setSaving(false)
    }
  }

  const columns: DataTableColumn<any>[] = [
    {
      key: "couple",
      header: "Mempelai",
      render: (inv) => {
        const nickTitle =
          inv.groom_nickname || inv.bride_nickname
            ? `${inv.groom_nickname || "-"} & ${inv.bride_nickname || "-"}`
            : `${inv.groom_name || "-"} & ${inv.bride_name || "-"}`
        return (
          <div className="min-w-[170px]">
            <p className="font-semibold text-[#2C2018] truncate">{nickTitle}</p>
            <p className="text-[11px] text-[#8C7868] truncate">
              {inv.groom_name || "-"} &amp; {inv.bride_name || "-"}
            </p>
          </div>
        )
      },
    },
    {
      key: "slug",
      header: "Slug / Tautan",
      render: (inv) => (
        <div className="flex items-center gap-1.5 min-w-[140px]">
          <span className="font-mono text-xs text-[#6B5B4E] truncate max-w-[160px]">
            /u/{inv.slug || "-"}
          </span>
          {inv.slug && (
            <a
              href={`/u/${inv.slug}`}
              target="_blank"
              rel="noreferrer"
              title="Buka undangan di tab baru"
              className="p-1 rounded-md text-[#A8763E] hover:bg-[#FAF6F1]"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      ),
    },
    {
      key: "theme",
      header: "Tema",
      render: (inv) => (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#FAF6F1] border border-[#E5DDD5] text-xs font-medium text-[#2C2018] whitespace-nowrap">
          {resolveThemeLabel(inv.theme_id, inv)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (inv) => {
        const pub = Boolean(inv.is_published)
        return (
          <Badge variant={pub ? "success" : "warning"}>
            {pub ? "Published" : "Draft"}
          </Badge>
        )
      },
    },
    {
      key: "created_at",
      header: "Dibuat",
      cellClassName: "text-xs text-[#6B5B4E] whitespace-nowrap",
      render: (inv) => formatDate(inv.created_at),
    },
    {
      key: "action",
      header: "Aksi",
      align: "right",
      render: (inv) => (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 rounded-xl px-3 text-xs gap-1.5 border-[#E5DDD5] hover:border-[#2C2018]"
          onClick={() => handleOpenDetail(inv)}
        >
          <Eye className="w-3.5 h-3.5 text-[#A8763E]" />
          Detail
        </Button>
      ),
    },
  ]

  const detailEvents: any[] = Array.isArray(detailData?.events)
    ? detailData.events
    : []
  const detailGifts: any[] = Array.isArray(detailData?.gifts)
    ? detailData.gifts
    : []
  const detailFaqs: any[] = Array.isArray(detailData?.faqs)
    ? detailData.faqs
    : []

  return (
    <div className="w-full space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-[#2C2018]">
            Kelola Undangan
          </h1>
          <p className="text-xs sm:text-sm text-[#6B5B4E]">
            Lihat seluruh undangan, cek detail lengkap, atau buat undangan baru
            tanpa foto langsung dari admin.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-10 rounded-xl px-3.5 gap-1.5 border-[#E5DDD5] bg-white"
            onClick={async () => {
              setListError("")
              try {
                await onRefresh()
              } catch (err: any) {
                setListError(err?.message || "Gagal memuat ulang undangan.")
              }
            }}
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#A8763E] ${
                loadingInvitations ? "animate-spin" : ""
              }`}
            />
            Refresh
          </Button>
          <Button
            type="button"
            variant="gold"
            size="sm"
            className="h-10 rounded-xl px-4 gap-1.5"
            onClick={openCreateModal}
          >
            <Plus className="w-4 h-4" />
            Buat Undangan
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-white border border-[#E5DDD5] p-4">
          <p className="text-[11px] font-medium text-[#6B5B4E]">
            Total Undangan
          </p>
          <p className="text-2xl font-bold text-[#2C2018] mt-0.5">
            {stats.total}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-[#E5DDD5] p-4">
          <p className="text-[11px] font-medium text-[#6B5B4E]">Published</p>
          <p className="text-2xl font-bold text-emerald-700 mt-0.5">
            {stats.published}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-[#E5DDD5] p-4">
          <p className="text-[11px] font-medium text-[#6B5B4E]">Draft</p>
          <p className="text-2xl font-bold text-amber-600 mt-0.5">
            {stats.draft}
          </p>
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {listError && (
        <p className="text-xs font-medium text-red-600">{listError}</p>
      )}

      {/* Search + Status Filter Toolbar */}
      <div className="bg-white border border-[#E5DDD5] rounded-2xl p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#8C7868] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari slug, nama mempelai, atau tema..."
            className="pl-9 h-9 text-xs rounded-xl bg-[#FAF6F1] border-[#E5DDD5]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-[#F2ECE4] p-1 rounded-xl self-start lg:self-auto">
          {(
            [
              { id: "all", label: "Semua" },
              { id: "published", label: "Published" },
              { id: "draft", label: "Draft" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                statusFilter === tab.id
                  ? "bg-white text-[#2C2018] shadow-2xs"
                  : "text-[#6B5B4E] hover:text-[#2C2018]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* DataTable */}
      <DataTable
        columns={columns}
        data={filteredInvitations}
        getRowKey={(inv) => String(inv.id || inv.slug)}
        loading={loadingInvitations}
        loadingText="Memuat daftar undangan..."
        emptyIcon={<FileHeart className="w-5 h-5" />}
        emptyTitle="Belum ada undangan"
        emptyDescription="Undangan yang dibuat oleh customer maupun admin akan muncul di sini."
        itemLabel="undangan"
      />

      {/* ==================== MODAL DETAIL UNDANGAN ==================== */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[#2C2018]">
              <FileHeart className="w-4 h-4 text-[#A8763E]" />
              Detail Undangan
            </DialogTitle>
            <DialogDescription className="text-xs text-[#6B5B4E]">
              Informasi lengkap undangan dari server.
            </DialogDescription>
          </DialogHeader>

          {detailLoading ? (
            <div className="py-10 flex flex-col items-center justify-center gap-2 text-xs text-[#6B5B4E]">
              <Loader2 className="w-5 h-5 animate-spin text-[#A8763E]" />
              <span>Memuat detail undangan...</span>
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              {detailError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700">
                  {detailError}
                </div>
              )}

              {detailData && (
                <>
                  {/* Top Summary */}
                  <div className="rounded-2xl bg-[#FAF6F1] border border-[#E5DDD5] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-[#8C7868] font-semibold">
                        Slug &amp; Status
                      </p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="font-mono font-semibold text-[#2C2018]">
                          /u/{detailData.slug || "-"}
                        </span>
                        <Badge
                          variant={
                            detailData.is_published ? "success" : "warning"
                          }
                        >
                          {detailData.is_published ? "Published" : "Draft"}
                        </Badge>
                      </div>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-[#8C7868] font-semibold">
                        Tema &amp; Quote Preset
                      </p>
                      <p className="font-semibold text-[#2C2018] mt-1">
                        {resolveThemeLabel(detailData.theme_id, detailData)}
                      </p>
                      <p className="text-[11px] text-[#6B5B4E]">
                        Quote: {detailData.quote_preset || "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-[#8C7868] font-semibold">
                        ID Undangan
                      </p>
                      <p className="font-mono text-[11px] text-[#6B5B4E] break-all mt-0.5">
                        {detailData.id || "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-[#8C7868] font-semibold">
                        Musik Latar
                      </p>
                      <p className="inline-flex items-center gap-1 text-[#2C2018] mt-0.5 break-all">
                        <Music className="w-3.5 h-3.5 text-[#A8763E] shrink-0" />
                        {detailData.music_url || "Belum diatur"}
                      </p>
                    </div>
                  </div>

                  {/* Couple Info */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-[#E5DDD5] bg-white p-3.5 space-y-1">
                      <p className="text-[10px] uppercase tracking-wider text-[#A8763E] font-bold">
                        Mempelai Pria
                      </p>
                      <p className="text-sm font-bold text-[#2C2018]">
                        {detailData.groom_name || "-"}
                      </p>
                      <p className="text-[11px] text-[#6B5B4E]">
                        Panggilan: {detailData.groom_nickname || "-"}
                      </p>
                      <p className="text-[11px] text-[#6B5B4E]">
                        {detailData.groom_info || "-"}
                      </p>
                      {detailData.groom_social_link && (
                        <a
                          href={
                            buildInstagramSocialUrl(
                              detailData.groom_social_link
                            ) || detailData.groom_social_link
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A8763E] hover:underline pt-0.5"
                        >
                          {formatInstagramDisplay(detailData.groom_social_link) ||
                            detailData.groom_social_link}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <div className="rounded-2xl border border-[#E5DDD5] bg-white p-3.5 space-y-1">
                      <p className="text-[10px] uppercase tracking-wider text-[#A8763E] font-bold">
                        Mempelai Wanita
                      </p>
                      <p className="text-sm font-bold text-[#2C2018]">
                        {detailData.bride_name || "-"}
                      </p>
                      <p className="text-[11px] text-[#6B5B4E]">
                        Panggilan: {detailData.bride_nickname || "-"}
                      </p>
                      <p className="text-[11px] text-[#6B5B4E]">
                        {detailData.bride_info || "-"}
                      </p>
                      {detailData.bride_social_link && (
                        <a
                          href={
                            buildInstagramSocialUrl(
                              detailData.bride_social_link
                            ) || detailData.bride_social_link
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A8763E] hover:underline pt-0.5"
                        >
                          {formatInstagramDisplay(detailData.bride_social_link) ||
                            detailData.bride_social_link}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Events */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-[#2C2018] flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#A8763E]" />
                      Rangkaian Acara ({detailEvents.length})
                    </p>
                    {detailEvents.length === 0 ? (
                      <p className="text-[11px] text-[#8C7868] italic">
                        Belum ada data acara.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {detailEvents.map((ev, idx) => (
                          <div
                            key={ev.id || idx}
                            className="rounded-xl border border-[#E5DDD5] bg-white p-3 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-[#2C2018]">
                                {ev.name || `Acara ${idx + 1}`}
                              </span>
                              <span className="text-[11px] text-[#A8763E] font-medium">
                                {formatDateTime(ev.start_time)}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#6B5B4E] flex items-start gap-1">
                              <MapPin className="w-3.5 h-3.5 text-[#A8763E] shrink-0 mt-0.5" />
                              <span>
                                {ev.location_name || "-"}
                                {ev.location_address
                                  ? ` — ${ev.location_address}`
                                  : ""}
                              </span>
                            </p>
                            {ev.location_url && (
                              <a
                                href={ev.location_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#A8763E] hover:underline"
                              >
                                Buka Google Maps
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Gifts */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-[#2C2018] flex items-center gap-1.5">
                      <Gift className="w-3.5 h-3.5 text-[#A8763E]" />
                      Amplop Digital ({detailGifts.length})
                    </p>
                    {detailGifts.length === 0 ? (
                      <p className="text-[11px] text-[#8C7868] italic">
                        Belum ada data rekening.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {detailGifts.map((g, idx) => (
                          <div
                            key={g.id || idx}
                            className="rounded-xl border border-[#E5DDD5] bg-white p-3"
                          >
                            <p className="font-bold text-[#2C2018]">
                              {g.account_name || "-"}
                            </p>
                            <p className="font-mono text-[#A8763E] font-semibold">
                              {g.account_number || "-"}
                            </p>
                            <p className="text-[11px] text-[#6B5B4E]">
                              a.n. {g.on_behalf_of || "-"}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* FAQs */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-[#2C2018] flex items-center gap-1.5">
                      <HelpCircle className="w-3.5 h-3.5 text-[#A8763E]" />
                      FAQ ({detailFaqs.length})
                    </p>
                    {detailFaqs.length === 0 ? (
                      <p className="text-[11px] text-[#8C7868] italic">
                        Belum ada data FAQ.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {detailFaqs.map((fq, idx) => (
                          <div
                            key={fq.id || idx}
                            className="rounded-xl border border-[#E5DDD5] bg-white p-3 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-semibold text-[#2C2018]">
                                {fq.question || "-"}
                              </p>
                              <Badge
                                variant={
                                  fq.is_published ? "success" : "warning"
                                }
                              >
                                {fq.is_published ? "Tampil" : "Draft"}
                              </Badge>
                            </div>
                            <p className="text-[11px] text-[#6B5B4E]">
                              {fq.answer || "-"}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {detailData.slug && (
                    <div className="pt-3 border-t border-[#E5DDD5] flex justify-end">
                      <Button
                        variant="gold"
                        size="sm"
                        className="rounded-xl gap-1.5"
                        asChild
                      >
                        <a
                          href={`/u/${detailData.slug}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Buka Halaman Undangan
                        </a>
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ==================== MODAL BUAT UNDANGAN TANPA FOTO ==================== */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[#2C2018]">
              <Plus className="w-4 h-4 text-[#A8763E]" />
              Buat Undangan Tanpa Foto (Admin)
            </DialogTitle>
            <DialogDescription className="text-xs text-[#6B5B4E]">
              Buat data undangan baru langsung via{" "}
              <code className="font-mono text-[11px]">
                POST /api/v1/admin/invitations
              </code>
              . Foto dapat dilengkapi kemudian oleh customer.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-5 text-xs">
            {/* 1. Tema & Slug */}
            <div className="rounded-2xl border border-[#E5DDD5] bg-[#FAF6F1]/70 p-4 space-y-3">
              <p className="font-bold text-[#2C2018]">1. Pengaturan Dasar</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#6B5B4E] mb-1">
                    Tema Undangan *
                  </label>
                  <select
                    required
                    value={themeId}
                    onChange={(e) => setThemeId(e.target.value)}
                    className="w-full h-10 rounded-xl border border-[#E5DDD5] bg-white px-3 text-xs text-[#2C2018] outline-none focus:border-[#C89B57]"
                  >
                    <option value="">Pilih tema...</option>
                    {themeOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-[#6B5B4E] mb-1">
                    Slug URL *
                  </label>
                  <Input
                    required
                    placeholder="cth: rangga-andini"
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true)
                      setSlug(sanitizeSlugInput(e.target.value))
                    }}
                    className={`h-10 rounded-xl bg-white font-mono text-xs ${
                      slugCheck.status === "taken"
                        ? "border-red-400 focus-visible:ring-red-400"
                        : slugCheck.status === "available"
                          ? "border-emerald-400 focus-visible:ring-emerald-400"
                          : ""
                    }`}
                  />
                  {slugCheck.status !== "idle" && (
                    <p
                      className={`mt-1 text-[11px] flex items-center gap-1 font-medium ${
                        slugCheck.status === "available"
                          ? "text-emerald-700"
                          : slugCheck.status === "taken" ||
                              slugCheck.status === "error"
                            ? "text-red-600"
                            : "text-[#8A796B]"
                      }`}
                    >
                      {slugCheck.status === "checking" && (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      )}
                      {slugCheck.status === "available" && (
                        <CheckCircle2 className="w-3 h-3" />
                      )}
                      <span>{slugCheck.message}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label className="block font-medium text-[#6B5B4E] mb-1">
                    Quote Preset (Opsional)
                  </label>
                  <select
                    value={quotePreset}
                    onChange={(e) => setQuotePreset(e.target.value)}
                    className="w-full h-10 rounded-xl border border-[#E5DDD5] bg-white px-3 text-xs text-[#2C2018] outline-none focus:border-[#C89B57]"
                  >
                    <option value="">Default (null)</option>
                    {QUOTE_PRESETS.map((q) => (
                      <option key={q.id} value={q.id}>
                        {q.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-[#6B5B4E] mb-1">
                    URL Musik MP3 (Opsional)
                  </label>
                  <Input
                    type="url"
                    placeholder="https://... (kosongkan jika belum ada)"
                    value={musicUrl}
                    onChange={(e) => setMusicUrl(e.target.value)}
                    className="h-10 rounded-xl bg-white text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div>
                  <p className="font-semibold text-[#2C2018]">
                    Langsung Publish
                  </p>
                  <p className="text-[11px] text-[#6B5B4E]">
                    Jika nonaktif, undangan tersimpan sebagai Draft.
                  </p>
                </div>
                <Switch checked={isPublished} onCheckedChange={setIsPublished} />
              </div>
            </div>

            {/* 2. Data Mempelai */}
            <div className="rounded-2xl border border-[#E5DDD5] bg-white p-4 space-y-3">
              <p className="font-bold text-[#2C2018]">2. Data Mempelai</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2.5">
                  <p className="text-[11px] font-semibold text-[#A8763E]">
                    Mempelai Pria
                  </p>
                  <Input
                    required
                    placeholder="Nama lengkap pria *"
                    value={groomName}
                    onChange={(e) => setGroomName(e.target.value)}
                    className="h-9 rounded-xl text-xs"
                  />
                  <Input
                    required
                    placeholder="Nama panggilan pria *"
                    value={groomNickname}
                    onChange={(e) => {
                      setGroomNickname(e.target.value)
                      syncAutoSlug(e.target.value, brideNickname)
                    }}
                    className="h-9 rounded-xl text-xs"
                  />
                  <Input
                    placeholder="Info orang tua pria"
                    value={groomInfo}
                    onChange={(e) => setGroomInfo(e.target.value)}
                    className="h-9 rounded-xl text-xs"
                  />
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#8A796B]">
                      @
                    </span>
                    <Input
                      placeholder="username Instagram pria (opsional)"
                      value={groomSocial}
                      onChange={(e) =>
                        setGroomSocial(extractInstagramHandle(e.target.value))
                      }
                      className="h-9 pl-7 rounded-xl text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-2.5">
                  <p className="text-[11px] font-semibold text-[#A8763E]">
                    Mempelai Wanita
                  </p>
                  <Input
                    required
                    placeholder="Nama lengkap wanita *"
                    value={brideName}
                    onChange={(e) => setBrideName(e.target.value)}
                    className="h-9 rounded-xl text-xs"
                  />
                  <Input
                    required
                    placeholder="Nama panggilan wanita *"
                    value={brideNickname}
                    onChange={(e) => {
                      setBrideNickname(e.target.value)
                      syncAutoSlug(groomNickname, e.target.value)
                    }}
                    className="h-9 rounded-xl text-xs"
                  />
                  <Input
                    placeholder="Info orang tua wanita"
                    value={brideInfo}
                    onChange={(e) => setBrideInfo(e.target.value)}
                    className="h-9 rounded-xl text-xs"
                  />
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#8A796B]">
                      @
                    </span>
                    <Input
                      placeholder="username Instagram wanita (opsional)"
                      value={brideSocial}
                      onChange={(e) =>
                        setBrideSocial(extractInstagramHandle(e.target.value))
                      }
                      className="h-9 pl-7 rounded-xl text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Rangkaian Acara */}
            <div className="rounded-2xl border border-[#E5DDD5] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="font-bold text-[#2C2018]">3. Rangkaian Acara</p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 rounded-lg text-[11px] px-2.5 gap-1"
                  onClick={() =>
                    setEvents((prev) => [
                      ...prev,
                      {
                        name: "Resepsi",
                        date: prev[0]?.date || "2027-06-19",
                        startTime: "11:00",
                        endTime: "14:00",
                        location_name: "",
                        location_address: "",
                        location_url: "",
                      },
                    ])
                  }
                >
                  <Plus className="w-3 h-3" /> Tambah Acara
                </Button>
              </div>

              <div className="space-y-3">
                {events.map((ev, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-[#FAF6F1] border border-[#E5DDD5] p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#6B5B4E]">
                        Acara #{idx + 1}
                      </span>
                      {events.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setEvents((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                      <Input
                        placeholder="Nama acara"
                        value={ev.name}
                        onChange={(e) =>
                          setEvents((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, name: e.target.value }
                                : item
                            )
                          )
                        }
                        className="h-9 rounded-lg bg-white text-xs sm:col-span-2"
                      />
                      <Input
                        type="date"
                        value={ev.date}
                        onChange={(e) =>
                          setEvents((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, date: e.target.value }
                                : item
                            )
                          )
                        }
                        className="h-9 rounded-lg bg-white text-xs sm:col-span-2"
                      />
                      <Input
                        type="time"
                        value={ev.startTime}
                        onChange={(e) =>
                          setEvents((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, startTime: e.target.value }
                                : item
                            )
                          )
                        }
                        className="h-9 rounded-lg bg-white text-xs"
                      />
                      <Input
                        type="time"
                        value={ev.endTime}
                        onChange={(e) =>
                          setEvents((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, endTime: e.target.value }
                                : item
                            )
                          )
                        }
                        className="h-9 rounded-lg bg-white text-xs"
                      />
                      <Input
                        placeholder="Nama gedung / tempat"
                        value={ev.location_name}
                        onChange={(e) =>
                          setEvents((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, location_name: e.target.value }
                                : item
                            )
                          )
                        }
                        className="h-9 rounded-lg bg-white text-xs sm:col-span-2"
                      />
                      <Input
                        placeholder="Alamat lengkap"
                        value={ev.location_address}
                        onChange={(e) =>
                          setEvents((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, location_address: e.target.value }
                                : item
                            )
                          )
                        }
                        className="h-9 rounded-lg bg-white text-xs sm:col-span-2"
                      />
                      <Input
                        placeholder="Link Google Maps"
                        value={ev.location_url}
                        onChange={(e) =>
                          setEvents((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, location_url: e.target.value }
                                : item
                            )
                          )
                        }
                        className="h-9 rounded-lg bg-white text-xs sm:col-span-2"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 4. Amplop Digital (Gifts) */}
            <div className="rounded-2xl border border-[#E5DDD5] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="font-bold text-[#2C2018]">
                  4. Amplop Digital (Opsional)
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 rounded-lg text-[11px] px-2.5 gap-1"
                  onClick={() =>
                    setGifts((prev) => [
                      ...prev,
                      { account_name: "", account_number: "", on_behalf_of: "" },
                    ])
                  }
                >
                  <Plus className="w-3 h-3" /> Tambah Rekening
                </Button>
              </div>
              <div className="space-y-2">
                {gifts.map((g, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                  >
                    <Input
                      placeholder="Bank / E-Wallet"
                      value={g.account_name}
                      onChange={(e) =>
                        setGifts((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, account_name: e.target.value }
                              : item
                          )
                        )
                      }
                      className="h-9 rounded-lg text-xs sm:col-span-3"
                    />
                    <Input
                      placeholder="Nomor Rekening"
                      value={g.account_number}
                      onChange={(e) =>
                        setGifts((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, account_number: e.target.value }
                              : item
                          )
                        )
                      }
                      className="h-9 rounded-lg text-xs sm:col-span-4"
                    />
                    <Input
                      placeholder="Atas Nama"
                      value={g.on_behalf_of}
                      onChange={(e) =>
                        setGifts((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, on_behalf_of: e.target.value }
                              : item
                          )
                        )
                      }
                      className="h-9 rounded-lg text-xs sm:col-span-4"
                    />
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          setGifts((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-red-500 hover:text-red-700 p-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 5. FAQ */}
            <div className="rounded-2xl border border-[#E5DDD5] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="font-bold text-[#2C2018]">5. FAQ (Opsional)</p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 rounded-lg text-[11px] px-2.5 gap-1"
                  onClick={() =>
                    setFaqs((prev) => [
                      ...prev,
                      { question: "", answer: "", is_published: true },
                    ])
                  }
                >
                  <Plus className="w-3 h-3" /> Tambah FAQ
                </Button>
              </div>
              <div className="space-y-2.5">
                {faqs.map((fq, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-[#FAF6F1] border border-[#E5DDD5] p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={fq.is_published}
                          onCheckedChange={(checked) =>
                            setFaqs((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, is_published: checked }
                                  : item
                              )
                            )
                          }
                        />
                        <span className="text-[11px] text-[#6B5B4E]">
                          {fq.is_published ? "Tampil di undangan" : "Draft"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setFaqs((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <Input
                      placeholder="Pertanyaan..."
                      value={fq.question}
                      onChange={(e) =>
                        setFaqs((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, question: e.target.value }
                              : item
                          )
                        )
                      }
                      className="h-9 rounded-lg bg-white text-xs"
                    />
                    <Input
                      placeholder="Jawaban..."
                      value={fq.answer}
                      onChange={(e) =>
                        setFaqs((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, answer: e.target.value }
                              : item
                          )
                        )
                      }
                      className="h-9 rounded-lg bg-white text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            {createError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {createError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl"
                onClick={() => setCreateOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="gold"
                disabled={saving}
                className="rounded-xl px-5"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Membuat...
                  </>
                ) : (
                  "Simpan Undangan"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
