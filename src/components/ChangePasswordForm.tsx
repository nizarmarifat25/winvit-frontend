import { useState, type FormEvent } from "react"
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { changePasswordApi } from "@/lib/api"

interface ChangePasswordFormProps {
  onSuccess?: () => void
  compact?: boolean
}

export function ChangePasswordForm({
  onSuccess,
  compact = false,
}: ChangePasswordFormProps) {
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState("")
  const [successMsg, setSuccessMsg] = useState("")

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg("")
    setSuccessMsg("")

    if (!currentPassword) {
      setErrorMsg("Password saat ini wajib diisi.")
      return
    }
    if (newPassword.length < 6) {
      setErrorMsg("Password baru minimal 6 karakter.")
      return
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Konfirmasi password baru tidak cocok.")
      return
    }
    if (newPassword === currentPassword) {
      setErrorMsg("Password baru tidak boleh sama dengan password saat ini.")
      return
    }

    setSaving(true)
    try {
      await changePasswordApi(currentPassword, newPassword)
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
      setSuccessMsg("Password berhasil diperbarui.")
      onSuccess?.()
      window.setTimeout(() => setSuccessMsg(""), 3500)
    } catch (err: any) {
      setErrorMsg(
        err?.message ||
          "Gagal mengganti password. Pastikan password saat ini benar."
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5">
      {successMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
          {errorMsg}
        </div>
      )}

      <div>
        <label className="block text-xs font-medium text-[#6B5B4E] mb-1">
          Password Saat Ini
        </label>
        <div className="relative">
          <Input
            type={showCurrent ? "text" : "password"}
            required
            placeholder="Masukkan password saat ini"
            value={currentPassword}
            onChange={(e) => {
              setCurrentPassword(e.target.value)
              if (errorMsg) setErrorMsg("")
            }}
            className={`${compact ? "h-10" : "h-11 sm:h-10"} rounded-xl pr-10`}
          />
          <button
            type="button"
            onClick={() => setShowCurrent((p) => !p)}
            aria-label={
              showCurrent ? "Sembunyikan password" : "Lihat password"
            }
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#8C7868] hover:text-[#2C2018] cursor-pointer"
          >
            {showCurrent ? (
              <EyeOff className="w-4 h-4" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-[#6B5B4E] mb-1">
          Password Baru
        </label>
        <div className="relative">
          <Input
            type={showNew ? "text" : "password"}
            required
            minLength={6}
            placeholder="Minimal 6 karakter"
            value={newPassword}
            onChange={(e) => {
              setNewPassword(e.target.value)
              if (errorMsg) setErrorMsg("")
            }}
            className={`${compact ? "h-10" : "h-11 sm:h-10"} rounded-xl pr-10`}
          />
          <button
            type="button"
            onClick={() => setShowNew((p) => !p)}
            aria-label={showNew ? "Sembunyikan password" : "Lihat password"}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#8C7868] hover:text-[#2C2018] cursor-pointer"
          >
            {showNew ? (
              <EyeOff className="w-4 h-4" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-[#6B5B4E] mb-1">
          Konfirmasi Password Baru
        </label>
        <Input
          type={showNew ? "text" : "password"}
          required
          minLength={6}
          placeholder="Ulangi password baru"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value)
            if (errorMsg) setErrorMsg("")
          }}
          className={`${compact ? "h-10" : "h-11 sm:h-10"} rounded-xl`}
        />
      </div>

      <Button
        type="submit"
        variant="outline"
        disabled={saving}
        className={`w-full ${
          compact ? "h-10" : "h-11 sm:h-10"
        } rounded-xl border-[#2C2018] bg-[#2C2018] text-white hover:bg-[#A8763E] hover:border-[#A8763E] hover:text-white gap-2`}
      >
        {saving ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Memperbarui...
          </>
        ) : (
          <>
            <KeyRound className="w-4 h-4" />
            Simpan Password Baru
          </>
        )}
      </Button>
    </form>
  )
}

interface ChangePasswordDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ChangePasswordDialog({
  open,
  onOpenChange,
}: ChangePasswordDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-3xl p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#2C2018]">
            <KeyRound className="w-4 h-4 text-[#A8763E]" />
            Ganti Password Akun
          </DialogTitle>
          <DialogDescription className="text-xs text-[#6B5B4E]">
            Perbarui password login Anda secara berkala demi keamanan akun.
          </DialogDescription>
        </DialogHeader>
        <ChangePasswordForm compact />
      </DialogContent>
    </Dialog>
  )
}
