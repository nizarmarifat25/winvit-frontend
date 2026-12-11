import axios, { type AxiosRequestConfig } from "axios"
import { compressImageIfNeeded } from "@/lib/imageCompression"
import { isValidUuid } from "@/lib/social"

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD
    ? "https://api.invitaa.id"
    : "https://weinvite.freddylabs.my.id")
).replace(/\/$/, "")

export const API_PREFIX =
  import.meta.env.VITE_API_PREFIX !== undefined
    ? String(import.meta.env.VITE_API_PREFIX).replace(/\/$/, "")
    : import.meta.env.PROD
      ? ""
      : "/api"

const ACCESS_TOKEN_KEY = "winvit_access_token"
const REFRESH_TOKEN_KEY = "winvit_refresh_token"
const AUTH_USER_KEY = "winvit_user"

export const SESSION_EXPIRED_EVENT = "winvit:session-expired"
let lastSessionExpiredEmit = 0
let inFlightRefreshPromise: Promise<string | null> | null = null

function notifySessionExpired(message?: string) {
  clearTokens()
  if (typeof window === "undefined") return
  const now = Date.now()
  if (now - lastSessionExpiredEmit < 3000) return
  lastSessionExpiredEmit = now
  window.dispatchEvent(
    new CustomEvent(SESSION_EXPIRED_EVENT, {
      detail: { message: message || "Sesi login Anda telah berakhir." },
    })
  )
}

export interface JwtClaims {
  uid: string
  role: "admin" | "user"
  typ: string
  sub: string
  exp: number
}

export interface AuthUser {
  id: string
  name: string
  email: string
  role: "admin" | "user"
  is_active: boolean
  created_at?: string
  updated_at?: string
}

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY)
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY)
}

export function setAuthUser(user: AuthUser) {
  localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user))
}

export function getAuthUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_USER_KEY)
    if (raw) {
      return JSON.parse(raw) as AuthUser
    }
    const token = getAccessToken()
    if (!token) return null
    const claims = decodeJwt(token)
    if (!claims) return null
    return {
      id: claims.uid,
      name: claims.role === "admin" ? "Admin" : "Customer",
      email: "",
      role: claims.role,
      is_active: true,
    }
  } catch {
    return null
  }
}

export function setTokens(accessToken: string, refreshToken?: string) {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
  if (refreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
  }
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(AUTH_USER_KEY)
}

export function decodeJwt(token: string): JwtClaims | null {
  try {
    const parts = token.split(".")
    if (parts.length !== 3) return null
    const payload = JSON.parse(
      atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"))
    )
    return payload as JwtClaims
  } catch {
    return null
  }
}

// Axios Instance Utama
export const apiClient = axios.create({
  baseURL: `${API_BASE_URL}${API_PREFIX}`,
  headers: {
    "Content-Type": "application/json",
  },
})

// Request Interceptor: Otomatis pasang Bearer Token
apiClient.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token && config.headers && config.headers.Authorization === undefined) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

async function refreshAccessToken(): Promise<string | null> {
  if (inFlightRefreshPromise) {
    return inFlightRefreshPromise
  }

  const refreshToken = getRefreshToken()
  if (!refreshToken) return null

  inFlightRefreshPromise = (async () => {
    try {
      const res = await axios.post(
        `${API_BASE_URL}${API_PREFIX}/v1/auth/refresh`,
        { refresh_token: refreshToken },
        { headers: { "Content-Type": "application/json" } }
      )
      const json = res.data
      const newAccess =
        json?.data?.tokens?.access_token ||
        json?.data?.access_token ||
        json?.access_token
      const newRefresh =
        json?.data?.tokens?.refresh_token ||
        json?.data?.refresh_token ||
        json?.refresh_token
      if (newAccess) {
        setTokens(newAccess, newRefresh)
        return newAccess
      }
      clearTokens()
      return null
    } catch {
      clearTokens()
      return null
    } finally {
      inFlightRefreshPromise = null
    }
  })()

  return inFlightRefreshPromise
}

function extractErrorMessage(data: any, fallbackMessage: string): Error {
  const message =
    data?.error?.message ||
    (typeof data?.error === "string" ? data.error : undefined) ||
    data?.message ||
    fallbackMessage

  return new Error(String(message))
}

// Response Interceptor: Auto Refresh Token saat 401 & Unwrap Error Message
apiClient.interceptors.response.use(
  (response) => {
    if (response.data && response.data.success === false) {
      return Promise.reject(
        extractErrorMessage(response.data, "Request failed")
      )
    }
    return response
  },
  async (error) => {
    const originalRequest = error.config as AxiosRequestConfig & {
      _retry?: boolean
    }

    const isAuthEndpoint =
      originalRequest?.url?.includes("/auth/login") ||
      originalRequest?.url?.includes("/auth/register") ||
      originalRequest?.url?.includes("/auth/refresh") ||
      originalRequest?.url?.includes("/auth/forgot-password") ||
      originalRequest?.url?.includes("/auth/reset-password")

    const hadAuthHeader = Boolean(
      (originalRequest?.headers as Record<string, unknown> | undefined)
        ?.Authorization || getAccessToken()
    )

    if (error.response?.status === 401 && !isAuthEndpoint && originalRequest) {
      if (!originalRequest._retry && getRefreshToken()) {
        originalRequest._retry = true
        const refreshedToken = await refreshAccessToken()
        if (refreshedToken) {
          originalRequest.headers = {
            ...originalRequest.headers,
            Authorization: `Bearer ${refreshedToken}`,
          }
          return apiClient(originalRequest)
        }
        // Refresh token failed / expired -> auto logout & notify user
        notifySessionExpired("Sesi Anda telah berakhir. Silakan login kembali.")
      } else if (hadAuthHeader) {
        // Access token expired with no refresh token (or retried request still 401)
        notifySessionExpired("Sesi Anda telah berakhir. Silakan login kembali.")
      }
    }

    return Promise.reject(
      extractErrorMessage(error.response?.data, error.message)
    )
  }
)

function unwrap<T>(resData: any): T {
  return (resData?.data !== undefined ? resData.data : resData) as T
}

// ==========================================
// 1. AUTH API
// ==========================================
export interface AuthTokensResponse {
  user?: AuthUser
  tokens?: {
    access_token: string
    access_expires_at?: string
    refresh_token?: string
    refresh_expires_at?: string
  }
  access_token?: string
  refresh_token?: string
}

export async function loginApi(email: string, password: string) {
  const res = await apiClient.post("/v1/auth/login", { email, password })
  const data = unwrap<AuthTokensResponse>(res.data)
  const accessToken = data?.tokens?.access_token || data?.access_token || ""
  const refreshToken = data?.tokens?.refresh_token || data?.refresh_token
  if (accessToken) {
    setTokens(accessToken, refreshToken)
  }
  if (data?.user) {
    setAuthUser(data.user)
  }
  return {
    user: data?.user || null,
    accessToken,
    refreshToken,
    claims: decodeJwt(accessToken),
  }
}

export async function registerApi(name: string, email: string, password: string) {
  const res = await apiClient.post("/v1/auth/register", {
    name,
    email,
    password,
  })
  const data = unwrap<AuthTokensResponse>(res.data)
  const accessToken = data?.tokens?.access_token || data?.access_token || ""
  const refreshToken = data?.tokens?.refresh_token || data?.refresh_token
  if (accessToken) {
    setTokens(accessToken, refreshToken)
  }
  if (data?.user) {
    setAuthUser(data.user)
  }
  return {
    user: data?.user || null,
    accessToken,
    refreshToken,
    claims: decodeJwt(accessToken),
  }
}

export async function forgotPasswordApi(email: string) {
  const res = await apiClient.post("/v1/auth/forgot-password", { email })
  return unwrap<any>(res.data)
}

export async function resetPasswordApi(token: string, newPassword: string) {
  const res = await apiClient.post("/v1/auth/reset-password", {
    token,
    new_password: newPassword,
  })
  return unwrap<any>(res.data)
}

// ==========================================
// 2. UPLOAD PRESIGN API
// ==========================================
export interface PresignResponse {
  upload_url: string
  file_url?: string
  public_url?: string
  url?: string
  fields: Record<string, string>
}

function resolveFileContentType(file: File): string {
  if (file.type) return file.type
  const ext = file.name.split(".").pop()?.toLowerCase()
  switch (ext) {
    case "jpg":
    case "jpeg":
      return "image/jpeg"
    case "png":
      return "image/png"
    case "webp":
      return "image/webp"
    case "gif":
      return "image/gif"
    case "mp3":
      return "audio/mpeg"
    case "m4a":
      return "audio/mp4"
    case "wav":
      return "audio/wav"
    case "ogg":
      return "audio/ogg"
    default:
      return "application/octet-stream"
  }
}

export async function uploadMediaFile(file: File): Promise<string> {
  // Automatically compress uploaded photos to max 300 KB before presigning & uploading
  const preparedFile = await compressImageIfNeeded(file, 300 * 1024)
  const contentType = resolveFileContentType(preparedFile)
  const res = await apiClient.post("/v1/uploads/presign", {
    content_type: contentType,
  })
  const presign = unwrap<PresignResponse>(res.data)

  const formData = new FormData()
  if (presign.fields) {
    Object.entries(presign.fields).forEach(([k, v]) => {
      formData.append(k, v)
    })
  }
  formData.append("file", preparedFile)

  // Let the browser set the exact multipart/form-data boundary automatically
  const uploadRes = await fetch(presign.upload_url, {
    method: "POST",
    body: formData,
  })
  if (!uploadRes.ok) {
    const errText = await uploadRes.text().catch(() => "")
    throw new Error(
      `Gagal mengupload file ke storage (HTTP ${uploadRes.status})${
        errText ? `: ${errText.slice(0, 140)}` : ""
      }`
    )
  }

  if (presign.file_url) return presign.file_url
  if (presign.public_url) return presign.public_url
  if (presign.url) return presign.url
  const key = presign.fields?.key || preparedFile.name
  const base = presign.upload_url.replace(/\/$/, "")
  return `${base}/${key}`
}

// ==========================================
// 3. INVITATION API
// ==========================================
export interface BackendInvitationPayload {
  slug: string
  groom_name: string
  groom_nickname: string
  groom_info: string
  groom_photo_url: string
  groom_social_link?: string | null
  bride_name: string
  bride_nickname: string
  bride_info: string
  bride_photo_url: string
  bride_social_link?: string | null
  cover_photo_url: string
  music_url: string
  quote_preset: string
  is_published: boolean
}

export interface CheckSlugResponse {
  slug: string
  exists: boolean
  available: boolean
}

export async function checkInvitationSlugApi(
  slug: string,
  excludeId?: string | null
): Promise<CheckSlugResponse> {
  const cleanSlug = slug.trim()
  const params: Record<string, string> = { slug: cleanSlug }
  if (excludeId && isValidUuid(excludeId)) {
    params.exclude_id = excludeId.trim()
  }
  const res = await apiClient.get("/v1/invitations/check-slug", { params })
  return unwrap<CheckSlugResponse>(res.data)
}

export async function getInvitationsApi() {
  const res = await apiClient.get("/v1/invitations")
  return unwrap<any>(res.data)
}

export async function updateInvitationApi(
  id: string,
  payload: BackendInvitationPayload
) {
  const res = await apiClient.patch(`/v1/invitations/${id}`, payload)
  return unwrap<any>(res.data)
}

export async function getPublicInvitationBySlugApi(slug: string) {
  const res = await apiClient.get(`/v1/public/invitations/${slug}`)
  return unwrap<any>(res.data)
}

export interface AdminCreateInvitationEventPayload {
  name: string
  start_time: string
  end_time: string
  location_name: string
  location_address: string
  location_url: string
  sort_order: number
}

export interface AdminCreateInvitationGiftPayload {
  account_name: string
  account_number: string
  on_behalf_of: string
  sort_order: number
}

export interface AdminCreateInvitationFaqPayload {
  question: string
  answer: string
  sort_order: number
  is_published: boolean
}

export interface AdminCreateInvitationPayload {
  theme_id: string
  slug: string
  groom_name: string
  groom_nickname: string
  groom_info: string
  groom_social_link?: string | null
  bride_name: string
  bride_nickname: string
  bride_info: string
  bride_social_link?: string | null
  music_url: string | null
  quote_preset: string | null
  is_published: boolean
  events: AdminCreateInvitationEventPayload[]
  gifts: AdminCreateInvitationGiftPayload[]
  faqs: AdminCreateInvitationFaqPayload[]
}

export async function createAdminInvitationApi(
  payload: AdminCreateInvitationPayload
) {
  const res = await apiClient.post("/v1/admin/invitations", payload)
  return unwrap<any>(res.data)
}

export async function getAdminInvitationsApi(params?: {
  page?: number
  per_page?: number
  search?: string
}) {
  const res = await apiClient.get("/v1/admin/invitations", {
    params: params
      ? {
          ...(params.page ? { page: params.page } : {}),
          ...(params.per_page ? { per_page: params.per_page } : {}),
          ...(params.search ? { search: params.search } : {}),
        }
      : undefined,
  })
  return unwrap<any>(res.data)
}

export async function getAdminInvitationDetailApi(id: string) {
  const res = await apiClient.get(`/v1/admin/invitations/${id}`)
  return unwrap<any>(res.data)
}

// ==========================================
// 4. EVENT API
// ==========================================
export interface BackendEventPayload {
  invitation_id: string
  name: string
  start_time: string
  end_time: string
  location_name: string
  location_address: string
  location_url: string
  sort_order: number
}

export async function getEventsApi(invitationId: string) {
  const res = await apiClient.get("/v1/events", {
    params: { invitation_id: invitationId },
  })
  return unwrap<any[]>(res.data)
}

export async function createEventApi(payload: BackendEventPayload) {
  const res = await apiClient.post("/v1/events", payload)
  return unwrap<any>(res.data)
}

export async function updateEventApi(
  id: string,
  payload: Omit<BackendEventPayload, "invitation_id">
) {
  const res = await apiClient.patch(`/v1/events/${id}`, payload)
  return unwrap<any>(res.data)
}

export async function deleteEventApi(id: string) {
  const res = await apiClient.delete(`/v1/events/${id}`)
  return unwrap<any>(res.data)
}

// ==========================================
// 5. LOVE STORY API
// ==========================================
export interface BackendStoryPayload {
  invitation_id: string
  title: string
  story: string
  story_date: string | null
  date_label: string
  image_url: string
  sort_order: number
}

export async function getStoriesApi(invitationId: string) {
  const res = await apiClient.get("/v1/stories", {
    params: { invitation_id: invitationId },
  })
  return unwrap<any[]>(res.data)
}

export async function createStoryApi(payload: BackendStoryPayload) {
  const res = await apiClient.post("/v1/stories", payload)
  return unwrap<any>(res.data)
}

export async function updateStoryApi(
  id: string,
  payload: Omit<BackendStoryPayload, "invitation_id">
) {
  const res = await apiClient.patch(`/v1/stories/${id}`, payload)
  return unwrap<any>(res.data)
}

export async function deleteStoryApi(id: string) {
  const res = await apiClient.delete(`/v1/stories/${id}`)
  return unwrap<any>(res.data)
}

// ==========================================
// 6. GALLERY API
// ==========================================
export interface BackendGalleryPayload {
  invitation_id: string
  media_type: string
  media_url: string
  sort_order: number
}

export async function getGalleriesApi(invitationId: string) {
  const res = await apiClient.get("/v1/galleries", {
    params: { invitation_id: invitationId },
  })
  return unwrap<any[]>(res.data)
}

export async function createGalleryApi(payload: BackendGalleryPayload) {
  const res = await apiClient.post("/v1/galleries", payload)
  return unwrap<any>(res.data)
}

export async function deleteGalleryApi(id: string) {
  const res = await apiClient.delete(`/v1/galleries/${id}`)
  return unwrap<any>(res.data)
}

// ==========================================
// 7. GIFT API
// ==========================================
export interface BackendGiftPayload {
  invitation_id: string
  account_name: string
  account_number: string
  on_behalf_of: string
  sort_order: number
}

export async function getGiftsApi(invitationId: string) {
  const res = await apiClient.get("/v1/gifts", {
    params: { invitation_id: invitationId },
  })
  return unwrap<any[]>(res.data)
}

export async function createGiftApi(payload: BackendGiftPayload) {
  const res = await apiClient.post("/v1/gifts", payload)
  return unwrap<any>(res.data)
}

export async function deleteGiftApi(id: string) {
  const res = await apiClient.delete(`/v1/gifts/${id}`)
  return unwrap<any>(res.data)
}

// ==========================================
// 7B. FAQ API
// ==========================================
export interface BackendFaqCreatePayload {
  invitation_id: string
  question: string
  answer: string
  sort_order: number
}

export interface BackendFaqUpdatePayload {
  question: string
  answer: string
  sort_order: number
  is_published: boolean
}

export async function getFaqsApi(invitationId: string) {
  const res = await apiClient.get("/v1/faqs", {
    params: { invitation_id: invitationId },
  })
  return unwrap<any[]>(res.data)
}

export async function createFaqApi(payload: BackendFaqCreatePayload) {
  const res = await apiClient.post("/v1/faqs", payload)
  return unwrap<any>(res.data)
}

export async function updateFaqApi(
  id: string,
  payload: BackendFaqUpdatePayload
) {
  const res = await apiClient.patch(`/v1/faqs/${id}`, payload)
  return unwrap<any>(res.data)
}

export async function deleteFaqApi(id: string) {
  const res = await apiClient.delete(`/v1/faqs/${id}`)
  return unwrap<any>(res.data)
}

// ==========================================
// 8. GUEST API
// ==========================================
export interface BackendGuest {
  id: string
  invitation_id: string
  name: string
  created_at: string
}

export async function getGuestsApi(invitationId: string) {
  const res = await apiClient.get("/v1/guests", {
    params: { invitation_id: invitationId },
  })
  return unwrap<BackendGuest[]>(res.data)
}

export async function createGuestApi(invitationId: string, name: string) {
  const res = await apiClient.post("/v1/guests", {
    invitation_id: invitationId,
    name,
  })
  return unwrap<BackendGuest>(res.data)
}

export async function deleteGuestApi(id: string) {
  const res = await apiClient.delete(`/v1/guests/${id}`)
  return unwrap<any>(res.data)
}

// ==========================================
// 9. USER API
// ==========================================
export async function getMeApi() {
  const res = await apiClient.get("/v1/users/me")
  return unwrap<any>(res.data)
}

export async function getUserByIdApi(id: string) {
  const res = await apiClient.get(`/v1/users/${id}`)
  return unwrap<any>(res.data)
}

export async function updateUserApi(
  id: string,
  payload: {
    name?: string
    email?: string
    password?: string
    role?: string
    is_active?: boolean
  }
) {
  const res = await apiClient.patch(`/v1/users/${id}`, payload)
  return unwrap<any>(res.data)
}

export async function getUsersApi(params?: {
  page?: number
  per_page?: number
  search?: string
  role?: string
}) {
  const res = await apiClient.get("/v1/users", { params })
  return unwrap<any>(res.data)
}

export async function createUserApi(payload: {
  name: string
  email: string
  password: string
  role: "user" | "admin"
}) {
  const res = await apiClient.post("/v1/users", payload)
  return unwrap<any>(res.data)
}

export async function changePasswordApi(
  currentPassword: string,
  newPassword: string
) {
  const res = await apiClient.patch("/v1/users/me/password", {
    current_password: currentPassword,
    new_password: newPassword,
  })
  return unwrap<any>(res.data)
}

// ==========================================
// 10. ORDER API
// ==========================================
export interface PlaceOrderPayload {
  theme_id: string
  customer_name: string
  email: string
  whatsapp: string
  referral_code?: string
  add_ons?: string | null
}

export interface OrderPaymentInfo {
  id: string
  order_id: string
  provider?: string
  provider_payment_id?: string
  payment_method?: string
  amount: number
  fee?: number
  net_amount?: number
  currency?: string
  payment_link_url?: string | null
  status?: string
  expires_at?: string | null
  paid_at?: string | null
  created_at?: string
}

export interface PlaceOrderResponse {
  id: string
  theme_id: string
  theme_name?: string | null
  customer_name: string
  email: string
  whatsapp: string
  status: string
  order_number?: string
  base_amount?: number
  discount_amount?: number
  final_amount?: number
  payment_status?: string
  paid_at?: string | null
  created_at?: string
  approval_at?: string | null
  reason?: string | null
  add_ons?: string | null
  payment?: OrderPaymentInfo | null
}

export async function placeOrderApi(payload: PlaceOrderPayload) {
  const res = await apiClient.post("/v1/public/place-order", payload)
  return unwrap<PlaceOrderResponse>(res.data)
}

export async function getOrdersApi(params?: {
  page?: number
  per_page?: number
  search?: string
  status?: string
}) {
  const res = await apiClient.get("/v1/orders", {
    params: {
      page: params?.page || 1,
      per_page: params?.per_page || 25,
      ...(params?.search ? { search: params.search } : {}),
      ...(params?.status ? { status: params.status } : {}),
    },
  })
  return unwrap<any>(res.data)
}

// ==========================================
// 11. THEME API
// ==========================================
export interface BackendThemePayload {
  name: string
  thumbnail_url: string
  thumbnail_mobile_url?: string | null
  thumbnail_tab_url?: string | null
  price: number
  tag: string
  photo_mode?: "with_photo" | "without_photo" | string | null
  is_active?: boolean
}

export async function getPublicThemesApi(params?: {
  page?: number
  per_page?: number
  search?: string
  tag?: string
}) {
  const res = await apiClient.get("/v1/public/themes", {
    params: {
      page: params?.page || 1,
      per_page: params?.per_page || 50,
      ...(params?.search ? { search: params.search } : {}),
      ...(params?.tag ? { tag: params.tag } : {}),
    },
  })
  return unwrap<any>(res.data)
}

export async function getAdminThemesApi(params?: {
  page?: number
  per_page?: number
  search?: string
  tag?: string
}) {
  const res = await apiClient.get("/v1/themes", {
    params: {
      page: params?.page || 1,
      per_page: params?.per_page || 50,
      ...(params?.search ? { search: params.search } : {}),
      ...(params?.tag ? { tag: params.tag } : {}),
    },
  })
  return unwrap<any>(res.data)
}

export async function createThemeApi(payload: BackendThemePayload) {
  const res = await apiClient.post("/v1/themes", payload)
  return unwrap<any>(res.data)
}

export async function updateThemeApi(
  id: string,
  payload: Partial<BackendThemePayload>
) {
  const res = await apiClient.patch(`/v1/themes/${id}`, payload)
  return unwrap<any>(res.data)
}

// ==========================================
// 12. WISH API (PUBLIC UCAPAN & DOA)
// ==========================================
export type WishAttendanceStatus = "attending" | "not_attending"

export interface BackendWish {
  id: string
  invitation_id: string
  guest_name: string
  message: string
  attendance_status?: WishAttendanceStatus | null
  created_at: string
}

export interface CreateWishPayload {
  slug: string
  guest_name: string
  message: string
  attendance_status?: WishAttendanceStatus | null
}

export async function getWishesBySlugApi(slug: string) {
  const res = await apiClient.get(
    `/v1/public/wishes/${encodeURIComponent(slug)}`
  )
  return unwrap<BackendWish[]>(res.data)
}

export async function createWishApi(payload: CreateWishPayload) {
  const res = await apiClient.post("/v1/public/wishes", payload)
  return unwrap<BackendWish>(res.data)
}
