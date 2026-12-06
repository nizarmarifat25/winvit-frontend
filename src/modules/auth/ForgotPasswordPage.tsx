import React, { useState } from "react"
import { Link, useLocation, useSearchParams } from "react-router-dom"
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Mail,
} from "lucide-react"
import { BrandLogo } from "@/components/BrandLogo"
import { Button } from "@/components/ui/button"
import { Input, Label } from "@/components/ui/input"
import { forgotPasswordApi, resetPasswordApi } from "@/lib/api"

export default function ForgotPasswordPage() {
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const urlToken = (searchParams.get("token") || "").trim()
  const isResetRoute =
    location.pathname.includes("reset-password") || Boolean(urlToken)

  // Forgot state
  const [email, setEmail] = useState("")
  const [forgotLoading, setForgotLoading] = useState(false)
  const [forgotSuccess, setForgotSuccess] = useState("")
  const [forgotError, setForgotError] = useState("")

  // Reset state (token stays hidden in state from URL ?token=...)
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [resetLoading, setResetLoading] = useState(false)
  const [resetSuccess, setResetSuccess] = useState(false)
  const [resetError, setResetError] = useState("")

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setForgotError("")
    setForgotSuccess("")
    setForgotLoading(true)

    try {
      const res = await forgotPasswordApi(email.trim())
      setForgotSuccess(
        res?.message ||
          `Tautan reset password telah dikirim ke ${email.trim()}. Silakan cek kotak masuk atau folder spam email Anda.`
      )
    } catch (err: any) {
      setForgotError(
        err?.message || "Gagal mengirim permintaan reset password."
      )
    } finally {
      setForgotLoading(false)
    }
  }

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setResetError("")

    if (!urlToken) {
      setResetError(
        "Tautan reset password tidak valid. Silakan minta tautan baru."
      )
      return
    }
    if (newPassword.length < 6) {
      setResetError("Password baru minimal 6 karakter.")
      return
    }
    if (newPassword !== confirmPassword) {
      setResetError("Konfirmasi password baru tidak cocok.")
      return
    }

    setResetLoading(true)
    try {
      await resetPasswordApi(urlToken, newPassword)
      setResetSuccess(true)
    } catch (err: any) {
      setResetError(
        err?.message ||
          "Gagal mereset password. Tautan mungkin sudah kedaluwarsa, silakan ajukan ulang."
      )
    } finally {
      setResetLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#FAF6F1] text-[#2C2018] flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-md space-y-6">
        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#6B5B4E] hover:text-[#2C2018]"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Halaman Login
        </Link>

        <div className="rounded-3xl border border-[#E5DDD5] bg-white p-6 sm:p-8 shadow-xs space-y-6">
          <div className="text-center space-y-2">
            <Link to="/" className="inline-flex justify-center">
              <BrandLogo variant="light" className="h-10 w-auto" />
            </Link>
            <h1 className="text-xl font-bold">
              {isResetRoute ? "Buat Password Baru" : "Lupa Password"}
            </h1>
            <p className="text-xs text-[#6B5B4E]">
              {isResetRoute
                ? "Masukkan password baru untuk akun Invitaa Anda."
                : "Masukkan email akun Anda untuk menerima tautan reset password."}
            </p>
          </div>

          {!isResetRoute ? (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              {forgotSuccess && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  <span>{forgotSuccess}</span>
                </div>
              )}

              <div>
                <Label htmlFor="forgot-email" className="text-xs text-[#6B5B4E]">
                  Email Terdaftar
                </Label>
                <div className="relative mt-1">
                  <Mail className="w-4 h-4 text-[#8C7868] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    id="forgot-email"
                    type="email"
                    required
                    placeholder="nama@email.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (forgotError) setForgotError("")
                    }}
                    className={`h-11 rounded-xl pl-10 ${
                      forgotError
                        ? "border-red-400 focus-visible:ring-red-400"
                        : ""
                    }`}
                  />
                </div>
                {forgotError && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">
                    {forgotError}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                variant="gold"
                disabled={forgotLoading}
                className="w-full h-11 rounded-xl"
              >
                {forgotLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Mengirim...
                  </>
                ) : (
                  "Kirim Tautan Reset"
                )}
              </Button>
            </form>
          ) : resetSuccess ? (
            <div className="space-y-4 text-center py-2">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 grid place-items-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-bold text-[#2C2018]">
                  Password Berhasil Direset
                </h2>
                <p className="text-xs text-[#6B5B4E]">
                  Password baru Anda sudah aktif. Silakan masuk kembali dengan
                  password baru.
                </p>
              </div>
              <Button variant="gold" className="w-full h-11 rounded-xl" asChild>
                <Link to="/login">Masuk ke Dashboard</Link>
              </Button>
            </div>
          ) : !urlToken ? (
            <div className="space-y-4 text-center py-2">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 grid place-items-center mx-auto">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-bold text-[#2C2018]">
                  Tautan Reset Tidak Valid
                </h2>
                <p className="text-xs text-[#6B5B4E]">
                  Tautan reset password tidak ditemukan atau sudah kedaluwarsa.
                  Silakan ajukan permintaan reset password baru.
                </p>
              </div>
              <Button variant="gold" className="w-full h-11 rounded-xl" asChild>
                <Link to="/forgot-password">Minta Tautan Reset Baru</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleResetSubmit} className="space-y-4">
              <div>
                <Label
                  htmlFor="reset-new-password"
                  className="text-xs text-[#6B5B4E]"
                >
                  Password Baru
                </Label>
                <div className="relative mt-1">
                  <Input
                    id="reset-new-password"
                    type={showNewPassword ? "text" : "password"}
                    required
                    minLength={6}
                    placeholder="Minimal 6 karakter"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value)
                      if (resetError) setResetError("")
                    }}
                    className="h-11 rounded-xl pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((p) => !p)}
                    aria-label={
                      showNewPassword
                        ? "Sembunyikan password"
                        : "Lihat password"
                    }
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg text-[#8C7868] hover:text-[#2C2018] hover:bg-[#FAF6F1] transition cursor-pointer"
                  >
                    {showNewPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <Label
                  htmlFor="reset-confirm-password"
                  className="text-xs text-[#6B5B4E]"
                >
                  Konfirmasi Password Baru
                </Label>
                <Input
                  id="reset-confirm-password"
                  type={showNewPassword ? "text" : "password"}
                  required
                  minLength={6}
                  placeholder="Ulangi password baru"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value)
                    if (resetError) setResetError("")
                  }}
                  className="mt-1 h-11 rounded-xl"
                />
              </div>

              {resetError && (
                <p className="text-xs font-medium text-red-600">{resetError}</p>
              )}

              <Button
                type="submit"
                variant="gold"
                disabled={resetLoading}
                className="w-full h-11 rounded-xl"
              >
                {resetLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Menyimpan Password...
                  </>
                ) : (
                  "Simpan Password Baru"
                )}
              </Button>
            </form>
          )}
        </div>
      </div>
    </main>
  )
}
