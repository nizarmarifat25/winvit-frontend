import type { CustomerEditorStepProps } from "../types"
import type { FaqItem } from "@/types/winvit"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Plus,
  Trash2,
} from "lucide-react"

const FAQ_QUICK_TEMPLATES: Array<{ label: string; question: string; answer: string }> = [
  {
    label: "Dress Code",
    question: "Apakah ada ketentuan dress code untuk tamu?",
    answer: "Kami menyarankan busana rapi, sopan, atau batik bernuansa hangat agar serasi dengan suasana acara.",
  },
  {
    label: "Area Parkir",
    question: "Apakah tersedia area parkir di lokasi acara?",
    answer: "Ya, tersedia area parkir luas bagi kendaraan roda dua maupun roda empat di area gedung.",
  },
  {
    label: "Kehadiran Anak",
    question: "Apakah diperbolehkan membawa anak-anak?",
    answer: "Tentu saja, kami sangat senang menyambut seluruh anggota keluarga beserta buah hati Anda.",
  },
]

export default function FaqStep({
  detailTab,
  draft,
  setDraft,
  isLocked,
}: CustomerEditorStepProps) {
  if (detailTab !== "faq") return null

  const faqs = draft.faqs || []

  const updateFaqAt = (index: number, patch: Partial<FaqItem>) => {
    setDraft((prev) => {
      const next = (prev.faqs || []).map((item, idx) =>
        idx === index ? { ...item, ...patch } : item
      )
      return { ...prev, faqs: next }
    })
  }

  const addFaqItem = (preset?: { question: string; answer: string }) => {
    setDraft((prev) => {
      const current = prev.faqs || []
      return {
        ...prev,
        faqs: [
          ...current,
          {
            question: preset?.question || "",
            answer: preset?.answer || "",
            sortOrder: current.length + 1,
            isPublished: true,
          },
        ],
      }
    })
  }

  const removeFaqItem = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      faqs: (prev.faqs || []).filter((_, idx) => idx !== index),
    }))
  }

  const moveFaqItem = (index: number, direction: -1 | 1) => {
    setDraft((prev) => {
      const current = [...(prev.faqs || [])]
      const target = index + direction
      if (target < 0 || target >= current.length) return prev
      const [moved] = current.splice(index, 1)
      current.splice(target, 0, moved)
      return {
        ...prev,
        faqs: current.map((item, idx) => ({ ...item, sortOrder: idx + 1 })),
      }
    })
  }

  return (
    <Card className="rounded-2xl shadow-xs">
      <CardContent className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-semibold text-sm">Informasi Tambahan (FAQ)</h4>
            <p className="text-xs text-[#6B5B4E]">
              Jawab pertanyaan umum tamu seperti parkir, dress code, atau akses lokasi. Jika kosong, bagian FAQ otomatis disembunyikan.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="rounded-xl gap-1"
            disabled={isLocked}
            onClick={() => addFaqItem()}
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah FAQ
          </Button>
        </div>

        {faqs.length === 0 ? (
          <div className="py-7 px-4 text-center rounded-2xl bg-[#FAF6F1] border border-dashed border-[#E5DDD5] space-y-3">
            <p className="text-xs text-[#6B5B4E]">
              Belum ada pertanyaan FAQ yang ditambahkan.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="gold"
                className="rounded-xl"
                disabled={isLocked}
                onClick={() => addFaqItem()}
              >
                + Buat Pertanyaan Pertama
              </Button>
            </div>
            <div className="pt-1">
              <p className="text-[11px] text-[#8A796B] mb-2">
                Atau pakai contoh cepat:
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {FAQ_QUICK_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    disabled={isLocked}
                    onClick={() => addFaqItem(tpl)}
                    className="text-xs px-3 py-1.5 rounded-full bg-white border border-[#E5DDD5] text-[#4A3B31] hover:border-[#C89B57] hover:text-[#A8763E] transition cursor-pointer disabled:opacity-50"
                  >
                    + {tpl.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            {faqs.map((fq, idx) => {
              const isVisible = fq.isPublished !== false
              return (
                <div
                  key={fq.id || idx}
                  className={`p-3.5 rounded-2xl border space-y-2.5 transition ${
                    isVisible
                      ? "bg-[#FAF6F1] border-[#E5DDD5]"
                      : "bg-[#F5F1EC]/70 border-dashed border-[#D6CCC2]"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[#A8763E]">
                        Pertanyaan #{idx + 1}
                      </span>
                      <button
                        type="button"
                        disabled={isLocked}
                        onClick={() =>
                          updateFaqAt(idx, { isPublished: !isVisible })
                        }
                        className={`inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full border transition cursor-pointer disabled:opacity-50 ${
                          isVisible
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                            : "bg-white text-[#6B5B4E] border-[#E5DDD5] hover:bg-[#FAF6F1]"
                        }`}
                      >
                        {isVisible ? (
                          <>
                            <Eye className="w-3 h-3" />
                            Tampil
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3 h-3" />
                            Disembunyikan
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        title="Pindah ke atas"
                        disabled={isLocked || idx === 0}
                        onClick={() => moveFaqItem(idx, -1)}
                        className="p-1.5 rounded-lg bg-white border border-[#E5DDD5] text-[#6B5B4E] hover:text-[#2C2018] disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Pindah ke bawah"
                        disabled={isLocked || idx === faqs.length - 1}
                        onClick={() => moveFaqItem(idx, 1)}
                        className="p-1.5 rounded-lg bg-white border border-[#E5DDD5] text-[#6B5B4E] hover:text-[#2C2018] disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isLocked}
                        onClick={() => removeFaqItem(idx)}
                        className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline ml-1 cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Hapus
                      </button>
                    </div>
                  </div>

                  <Input
                    disabled={isLocked}
                    placeholder="Pertanyaan (cth: Apakah tersedia area parkir di lokasi?)"
                    className="h-11 sm:h-10 bg-white rounded-xl"
                    value={fq.question}
                    onChange={(e) =>
                      updateFaqAt(idx, { question: e.target.value })
                    }
                  />

                  <textarea
                    disabled={isLocked}
                    rows={3}
                    placeholder="Tulis jawaban yang jelas untuk tamu undangan..."
                    className="w-full rounded-xl border border-[#E5DDD5] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C89B57]"
                    value={fq.answer}
                    onChange={(e) =>
                      updateFaqAt(idx, { answer: e.target.value })
                    }
                  />
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
