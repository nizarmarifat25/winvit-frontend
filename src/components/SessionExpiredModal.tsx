import { useEffect, useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { Clock, LogIn } from "lucide-react"
import { Button } from "@/components/ui/button"
import { clearTokens, SESSION_EXPIRED_EVENT } from "@/lib/api"
import { useWinvit } from "@/context/WinvitContext"
import { DEFAULT_INVITATION } from "@/data/themes"

const AUTO_LOGOUT_SECONDS = 4

export function SessionExpiredModal() {
  const navigate = useNavigate()
  const location = useLocation()
  const { setInvitation } = useWinvit()

  const [open, setOpen] = useState(false)
  const [countdown, setCountdown] = useState(AUTO_LOGOUT_SECONDS)

  useEffect(() => {
    const handleExpired = () => {
      const path = location.pathname
      const isPublicOrAuthRoute =
        path.startsWith("/login") ||
        path.startsWith("/forgot-password") ||
        path.startsWith("/reset-password") ||
        path.startsWith("/u/")

      clearTokens()
      setInvitation(DEFAULT_INVITATION)

      if (isPublicOrAuthRoute) return

      setCountdown(AUTO_LOGOUT_SECONDS)
      setOpen(true)
    }

    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired)
    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired)
    }
  }, [location.pathname, setInvitation])

  useEffect(() => {
    if (!open) return

    if (countdown <= 0) {
      setOpen(false)
      navigate("/login", { replace: true })
      return
    }

    const timer = window.setTimeout(() => {
      setCountdown((prev) => prev - 1)
    }, 1000)

    return () => window.clearTimeout(timer)
  }, [open, countdown, navigate])

  if (!open) return null

  const handleGoLogin = () => {
    setOpen(false)
    clearTokens()
    setInvitation(DEFAULT_INVITATION)
    navigate("/login", { replace: true })
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-expired-title"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1C140E]/60 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-sm rounded-3xl border border-[#E5DDD5] bg-white p-6 text-center shadow-2xl space-y-4">
        <div className="mx-auto w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-[#A8763E] flex items-center justify-center">
          <Clock className="w-6 h-6" />
        </div>

        <div className="space-y-1.5">
          <h2
            id="session-expired-title"
            className="text-lg font-bold text-[#2C2018]"
          >
            Sesi Anda Telah Berakhir
          </h2>
          <p className="text-xs sm:text-sm text-[#6B5B4E] leading-relaxed">
            Token login Anda sudah kedaluwarsa. Demi keamanan akun, Anda akan
            dialihkan otomatis ke halaman login dalam{" "}
            <strong className="text-[#2C2018]">{countdown} detik</strong>.
          </p>
        </div>

        <Button
          type="button"
          variant="gold"
          onClick={handleGoLogin}
          className="w-full h-11 rounded-xl gap-2"
        >
          <LogIn className="w-4 h-4" />
          Login Kembali Sekarang
        </Button>
      </div>
    </div>
  )
}
