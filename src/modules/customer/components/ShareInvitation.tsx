import { useState, useEffect, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  DataTable,
  type DataTableColumn,
} from "@/components/ui/data-table"
import {
  Copy,
  Check,
  Send,
  Trash2,
  UserPlus,
  Loader2,
  Search,
  Users,
  X,
} from "lucide-react"
import type { GuestItem, InvitationData } from "@/types/winvit"
import {
  getAccessToken,
  getGuestsApi,
  createGuestApi,
  deleteGuestApi,
} from "@/lib/api"

interface ShareInvitationProps {
  invitation: InvitationData
  slugPath: string
  isActive: boolean
}

export default function ShareInvitation({
  invitation,
  slugPath,
  isActive,
}: ShareInvitationProps) {
  const [guestName, setGuestName] = useState("")
  const [guestSearch, setGuestSearch] = useState("")
  const [guests, setGuests] = useState<GuestItem[]>([])
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [loadingGuests, setLoadingGuests] = useState(false)
  const [addingGuest, setAddingGuest] = useState(false)
  const [guestError, setGuestError] = useState("")

  const baseInviteUrl = `${window.location.origin}/u/${slugPath}`

  useEffect(() => {
    if (!isActive || !invitation.id || !getAccessToken()) return
    setLoadingGuests(true)
    setGuestError("")
    getGuestsApi(invitation.id)
      .then((res) => {
        const list = Array.isArray(res) ? res : (res as any)?.data || []
        if (Array.isArray(list)) {
          setGuests(list)
        }
      })
      .catch((err: any) => {
        setGuestError(err?.message || "Gagal memuat daftar tamu.")
      })
      .finally(() => setLoadingGuests(false))
  }, [isActive, invitation.id])

  const buildGuestUrl = (name: string, guestSlug?: string) => {
    const param = guestSlug || name
    return param
      ? `${baseInviteUrl}?to=${encodeURIComponent(param)}`
      : baseInviteUrl
  }

  const getWaMessage = (name: string, url: string) => {
    const coupleTitle =
      invitation.couple.groom.nickname && invitation.couple.bride.nickname
        ? `${invitation.couple.groom.nickname} & ${invitation.couple.bride.nickname}`
        : invitation.couple.groom.fullName && invitation.couple.bride.fullName
          ? `${invitation.couple.groom.fullName} & ${invitation.couple.bride.fullName}`
          : "Kami"
    return `Kepada Yth. ${name || "Bapak/Ibu/Saudara/i"}\n\nTanpa mengurangi rasa hormat, kami mengundang Anda untuk menghadiri acara pernikahan ${coupleTitle}.\n\nLink Undangan:\n${url}`
  }

  const handleCopy = async (id: string, url: string) => {
    await navigator.clipboard.writeText(url)
    setCopiedId(id)
    window.setTimeout(() => setCopiedId(null), 2000)
  }

  const handleAddGuest = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = guestName.trim()
    if (!trimmed) return

    setGuestError("")
    setAddingGuest(true)
    try {
      if (getAccessToken() && invitation.id) {
        const created = await createGuestApi(invitation.id, trimmed)
        const newGuest: GuestItem = {
          id: created?.id || `local-${Date.now()}`,
          invitation_id: created?.invitation_id || invitation.id,
          name: created?.name || trimmed,
          created_at: created?.created_at,
        }
        setGuests((prev) => [newGuest, ...prev])
      } else {
        setGuests((prev) => [
          {
            id: `local-${Date.now()}`,
            name: trimmed,
          },
          ...prev,
        ])
      }
      setGuestName("")
    } catch (err: any) {
      setGuestError(err?.message || "Gagal menambahkan tamu.")
    } finally {
      setAddingGuest(false)
    }
  }

  const handleDeleteGuest = async (guestId: string) => {
    setGuestError("")
    if (getAccessToken() && !guestId.startsWith("local-")) {
      try {
        await deleteGuestApi(guestId)
        setGuests((prev) => prev.filter((g) => g.id !== guestId))
      } catch (err: any) {
        setGuestError(err?.message || "Gagal menghapus tamu.")
      }
    } else {
      setGuests((prev) => prev.filter((g) => g.id !== guestId))
    }
  }

  const filteredGuests = useMemo(() => {
    const q = guestSearch.trim().toLowerCase()
    if (!q) return guests
    return guests.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        (g.slug || "").toLowerCase().includes(q)
    )
  }, [guests, guestSearch])

  const guestColumns: DataTableColumn<GuestItem>[] = [
    {
      key: "no",
      header: "No",
      align: "center",
      headerClassName: "w-12",
      cellClassName: "text-xs font-semibold text-[#8C7868] w-12",
      render: (_g, idx) => idx + 1,
    },
    {
      key: "name",
      header: "Nama Tamu",
      render: (g) => {
        const gUrl = buildGuestUrl(g.name, g.slug)
        return (
          <div className="min-w-0 max-w-[200px] sm:max-w-[260px]">
            <p className="font-semibold text-sm text-[#2C2018] truncate">
              {g.name}
            </p>
            <p className="md:hidden text-[11px] font-mono text-[#8C7868] truncate mt-0.5">
              {gUrl}
            </p>
          </div>
        )
      },
    },
    {
      key: "link",
      header: "Link Undangan",
      headerClassName: "hidden md:table-cell",
      cellClassName: "hidden md:table-cell max-w-[300px]",
      render: (g) => {
        const gUrl = buildGuestUrl(g.name, g.slug)
        return (
          <p className="text-xs font-mono text-[#6B5B4E] truncate" title={gUrl}>
            {gUrl}
          </p>
        )
      },
    },
    {
      key: "actions",
      header: "Aksi",
      align: "right",
      render: (g) => {
        const gUrl = buildGuestUrl(g.name, g.slug)
        return (
          <div className="inline-flex items-center justify-end gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 px-2.5 text-xs rounded-lg gap-1"
              onClick={() => handleCopy(g.id, gUrl)}
            >
              {copiedId === g.id ? (
                <>
                  <Check className="w-3 h-3 text-emerald-600" />
                  <span className="hidden sm:inline">Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span className="hidden sm:inline">Salin</span>
                </>
              )}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="gold"
              className="h-8 px-2.5 text-xs rounded-lg gap-1"
              asChild
            >
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  getWaMessage(g.name, gUrl)
                )}`}
                target="_blank"
                rel="noreferrer"
              >
                <Send className="w-3 h-3" /> WA
              </a>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              aria-label={`Hapus ${g.name}`}
              className="h-8 px-2 text-xs rounded-lg text-red-600 hover:text-red-700 hover:bg-red-50"
              onClick={() => handleDeleteGuest(g.id)}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        )
      },
    },
  ]

  const quickPreviewUrl = buildGuestUrl(guestName.trim())

  return (
    <div className={`${isActive ? "" : "hidden"} w-full space-y-5`}>
      <div>
        <h1 className="text-lg sm:text-xl font-bold text-[#2C2018]">
          Sebar Undangan (Daftar Tamu)
        </h1>
        <p className="text-xs sm:text-sm text-[#6B5B4E]">
          Tambahkan daftar tamu untuk membuat link undangan personal dan kirim langsung ke WhatsApp.
        </p>
      </div>

      {/* Form Tambah Tamu */}
      <Card className="rounded-2xl border-[#E5DDD5] shadow-2xs">
        <CardContent className="p-4 sm:p-5 space-y-4">
          <form onSubmit={handleAddGuest} className="space-y-2.5">
            <label className="block text-xs font-semibold text-[#6B5B4E]">
              Tambah Nama Tamu Undangan
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                value={guestName}
                onChange={(event) => setGuestName(event.target.value)}
                placeholder="Contoh: Dewi Kartika Sari"
                className="h-11 sm:h-10 rounded-xl flex-1"
              />
              <Button
                type="submit"
                variant="gold"
                disabled={addingGuest || !guestName.trim()}
                className="h-11 sm:h-10 rounded-xl gap-1.5 shrink-0"
              >
                {addingGuest ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <UserPlus className="w-4 h-4" />
                )}
                Simpan Tamu
              </Button>
            </div>
            {guestError && (
              <p className="text-xs font-medium text-red-600">{guestError}</p>
            )}
          </form>

          {guestName.trim() && (
            <div className="p-3 rounded-xl bg-[#FAF6F1] border border-[#E5DDD5] space-y-2">
              <p className="text-[11px] text-[#6B5B4E]">
                Preview Link untuk <strong>{guestName}</strong>:
              </p>
              <p className="text-xs font-mono break-all text-[#2C2018]">
                {quickPreviewUrl}
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs rounded-lg gap-1"
                  onClick={() => handleCopy("quick", quickPreviewUrl)}
                >
                  {copiedId === "quick" ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" /> Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Salin Link
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="gold"
                  className="h-8 text-xs rounded-lg gap-1"
                  asChild
                >
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      getWaMessage(guestName.trim(), quickPreviewUrl)
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Send className="w-3.5 h-3.5" /> Kirim WA
                  </a>
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tabel Daftar Tamu Tersimpan + Search & Paging */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <span className="text-xs sm:text-sm font-bold text-[#2C2018]">
            Daftar Tamu Tersimpan ({guests.length})
          </span>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#8C7868] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={guestSearch}
              onChange={(e) => setGuestSearch(e.target.value)}
              placeholder="Cari nama tamu..."
              className="h-9 pl-8 pr-8 text-xs rounded-xl bg-white border-[#E5DDD5]"
            />
            {guestSearch && (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => setGuestSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8C7868] hover:text-[#2C2018] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <DataTable
          columns={guestColumns}
          data={filteredGuests}
          getRowKey={(g) => g.id}
          loading={loadingGuests}
          loadingText="Memuat daftar tamu..."
          emptyIcon={<Users className="w-5 h-5" />}
          emptyTitle={
            guestSearch.trim()
              ? "Nama tamu tidak ditemukan"
              : "Belum ada tamu tersimpan"
          }
          emptyDescription={
            guestSearch.trim()
              ? "Coba kata kunci pencarian yang lain."
              : "Tambahkan nama tamu di atas untuk membuat link personal."
          }
          initialPageSize={10}
          pageSizeOptions={[5, 10, 25, 50]}
          itemLabel="tamu"
        />
      </div>
    </div>
  )
}
