import { BrowserRouter, Routes, Route } from "react-router-dom"
import { WinvitProvider } from "@/context/WinvitContext"
import LandingPage from "@/modules/landing/LandingPage"
import ThemesCatalogPage from "@/modules/landing/ThemesCatalogPage"
import RegistrationPage from "@/modules/landing/RegistrationPage"
import LoginPage from "@/modules/auth/LoginPage"
import ForgotPasswordPage from "@/modules/auth/ForgotPasswordPage"
import { CustomerDashboard } from "@/modules/customer/CustomerDashboard"
import { AdminDashboard } from "@/modules/admin/AdminDashboard"
import InvitationRenderer from "@/modules/renderer/InvitationRenderer"
import PaymentSuccessPage from "@/modules/payment/PaymentSuccessPage"
import PaymentFailedPage from "@/modules/payment/PaymentFailedPage"
import NotFoundPage from "@/modules/error/NotFoundPage"
import { SessionExpiredModal } from "@/components/SessionExpiredModal"
import { RouteSeo } from "@/components/RouteSeo"

export function App() {
  return (
    <WinvitProvider>
      <BrowserRouter>
        <RouteSeo />
        <SessionExpiredModal />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/tema" element={<ThemesCatalogPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ForgotPasswordPage />} />
          <Route path="/daftar" element={<RegistrationPage />} />
          <Route path="/payment/success" element={<PaymentSuccessPage />} />
          <Route path="/payment/failed" element={<PaymentFailedPage />} />
          <Route path="/payment/fail" element={<PaymentFailedPage />} />
          <Route path="/payment/failure" element={<PaymentFailedPage />} />
          <Route path="/customer" element={<CustomerDashboard />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/u/:slug" element={<InvitationRenderer mode="public" />} />
          <Route
            path="/preview/:slug"
            element={<InvitationRenderer mode="preview" />}
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </WinvitProvider>
  )
}

export default App
