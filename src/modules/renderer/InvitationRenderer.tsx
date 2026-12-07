import React, { useEffect, useRef, useState } from "react"
import { useParams, useSearchParams, Link } from "react-router-dom"
import { useWinvit } from "@/context/WinvitContext"
import type {
  InvitationData,
  EventItem,
  StoryItem,
  GiftBankAccount,
  FaqItem,
} from "@/types/winvit"
import {
  ArrowLeft,
  ChevronDown,
  ExternalLink,
  Laptop,
  MessageSquareHeart,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Send,
  Loader2,
  Smartphone,
  Tablet,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  getPublicInvitationBySlugApi,
  getInvitationsApi,
  getEventsApi,
  getStoriesApi,
  getGalleriesApi,
  getGiftsApi,
  getFaqsApi,
  getWishesBySlugApi,
  createWishApi,
  type WishAttendanceStatus,
  getAccessToken,
  getAuthUser,
} from "@/lib/api"
import { DEFAULT_INVITATION } from "@/data/themes"
import { injectInvitationIntoIframe } from "./injectInvitationData"
import { InvitationLoader } from "@/components/InvitationLoader"
import { BrandLogo } from "@/components/BrandLogo"

interface InvitationRendererProps {
  mode?: "public" | "preview"
  previewData?: InvitationData
  previewThemePath?: string
  embedded?: boolean
  renderKey?: number
}

function parseIsoDateAndTime(isoStr?: string | null): {
  date: string
  time: string
} {
  if (!isoStr) return { date: "", time: "" }
  const match = isoStr.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/)
  if (match) return { date: match[1], time: match[2] }
  const d = new Date(isoStr)
  if (isNaN(d.getTime())) return { date: "", time: "" }
  return {
    date: d.toISOString().slice(0, 10),
    time: d.toTimeString().slice(0, 5),
  }
}

type ViewportMode = "mobile" | "tablet" | "desktop"
type ScreenCategory = "phone" | "tablet" | "desktop"
type PreviewZoomMode = "fit" | "actual"

const DEVICE_FRAME_SPECS: Record<
  ViewportMode,
  { width: number; height: number; deviceName: string; screenLabel: string }
> = {
  mobile: {
    width: 416,
    height: 866,
    deviceName: "iPhone 17 Pro",
    screenLabel: "390 × 840",
  },
  tablet: {
    width: 802,
    height: 1060,
    deviceName: "iPad Pro M3",
    screenLabel: "768 × 1024",
  },
  desktop: {
    width: 1320,
    height: 830,
    deviceName: "MacBook Pro",
    screenLabel: "1206 × 756",
  },
}

function getScreenCategory(): ScreenCategory {
  if (typeof window === "undefined") return "desktop"
  if (window.innerWidth < 768) return "phone"
  if (window.innerWidth < 1024) return "tablet"
  return "desktop"
}

export default function InvitationRenderer({
  mode = "public",
  previewData,
  previewThemePath,
  embedded = false,
  renderKey = 0,
}: InvitationRendererProps) {
  const isPreviewMode = mode === "preview"
  const { slug } = useParams<{ slug: string }>()
  const [searchParams] = useSearchParams()
  const guestNameParam = searchParams.get("to") || "Bapak / Ibu / Saudara/i"
  const { invitation: ctxInvitation, themes, themesLoaded } = useWinvit()
  const iframeRef = useRef<HTMLIFrameElement>(null)

  const [publicInvitation, setPublicInvitation] =
    useState<InvitationData | null>(null)
  const [isDraftPreview, setIsDraftPreview] = useState(false)
  const [loadingPublic, setLoadingPublic] = useState(!embedded && Boolean(slug))
  const [publicError, setPublicError] = useState<string | null>(null)
  const [iframeReady, setIframeReady] = useState(false)
  const [screenCategory, setScreenCategory] =
    useState<ScreenCategory>(getScreenCategory)
  const [viewportMode, setViewportMode] = useState<ViewportMode>(() => {
    const initial = getScreenCategory()
    return initial === "phone" ? "mobile" : initial
  })
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [zoomMode, setZoomMode] = useState<PreviewZoomMode>("fit")
  const stageRef = useRef<HTMLDivElement>(null)
  const [stageSize, setStageSize] = useState({ width: 1000, height: 800 })
  const [isAtBottom, setIsAtBottom] = useState(false)
  const scrollCleanupRef = useRef<(() => void) | null>(null)
  const [wishes, setWishes] = useState<any[]>([])
  const [wishesOpen, setWishesOpen] = useState(false)
  const [wishName, setWishName] = useState(searchParams.get("to") || "")
  const [wishMessage, setWishMessage] = useState("")
  const [wishAttendance, setWishAttendance] = useState<WishAttendanceStatus | "">("")
  const [submittingWish, setSubmittingWish] = useState(false)
  const [wishError, setWishError] = useState("")

  const activeSlug =
    slug || previewData?.slug || ctxInvitation.slug || "undangan"
  const authUser = getAuthUser()

  // Fetch public invitation & wishes by slug when in public view
  useEffect(() => {
    if (embedded || !slug) return

    let isMounted = true
    setLoadingPublic(true)
    setPublicError(null)

    getPublicInvitationBySlugApi(slug)
      .then(async (data) => {
        if (!isMounted || !data) return
        const inv = data.invitation || data

        const rawEvents: any[] = data.events || inv.events || []
        const mappedEvents: EventItem[] = rawEvents.map(
          (ev: any, idx: number) => {
            const start = parseIsoDateAndTime(ev.start_time)
            const end = parseIsoDateAndTime(ev.end_time)
            return {
              id: ev.id,
              name: ev.name || `Acara ${idx + 1}`,
              date: start.date,
              startTime: start.time,
              endTime: end.time,
              locationName: ev.location_name || "",
              locationAddress: ev.location_address || "",
              locationUrl: ev.location_url || "",
              sortOrder: ev.sort_order ?? idx + 1,
            }
          }
        )

        const rawStories: any[] = data.stories || inv.stories || []
        const mappedStories: StoryItem[] = rawStories.map(
          (st: any, idx: number) => ({
            id: st.id,
            title: st.title || "",
            badge: st.date_label || "",
            storyDate: st.story_date || null,
            content: st.story || "",
            photo: st.image_url || "",
            sortOrder: st.sort_order ?? idx + 1,
          })
        )

        const rawGalleries: any[] = data.galleries || inv.galleries || []
        const galleryUrls = rawGalleries
          .map((g: any) => (typeof g === "string" ? g : g.media_url))
          .filter(Boolean)

        const rawGifts: any[] = data.gifts || inv.gifts || []
        const mappedGifts: GiftBankAccount[] = rawGifts.map(
          (gf: any, idx: number) => ({
            id: gf.id,
            bankName: gf.account_name || "",
            accountNumber: gf.account_number || "",
            accountHolder: gf.on_behalf_of || "",
            sortOrder: gf.sort_order ?? idx + 1,
          })
        )

        let rawFaqs: any[] = Array.isArray(data.faqs)
          ? data.faqs
          : Array.isArray(inv.faqs)
            ? inv.faqs
            : []
        if (
          !Array.isArray(data.faqs) &&
          !Array.isArray(inv.faqs) &&
          inv.id &&
          getAccessToken()
        ) {
          const fetchedFaqs = await getFaqsApi(inv.id).catch(() => [])
          if (!isMounted) return
          rawFaqs = Array.isArray(fetchedFaqs)
            ? fetchedFaqs
            : (fetchedFaqs as any)?.items || (fetchedFaqs as any)?.faqs || []
        }
        const mappedFaqs: FaqItem[] = [...rawFaqs]
          .sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
          .map((fq: any, idx: number) => ({
            id: fq.id,
            question: fq.question || "",
            answer: fq.answer || "",
            sortOrder: fq.sort_order ?? idx + 1,
            isPublished: fq.is_published !== false,
          }))

        const akadEv = mappedEvents[0]
        const resepsiEv = mappedEvents[1]

        const mapped: InvitationData = {
          ...DEFAULT_INVITATION,
          id: inv.id || "",
          slug: inv.slug || slug,
          themeId: inv.theme?.tag || inv.theme_id || DEFAULT_INVITATION.themeId,
          quotePreset: inv.quote_preset || "islam-ar-rum-21",
          meta: {
            ...DEFAULT_INVITATION.meta,
            coverPhoto: inv.cover_photo_url || "",
            audio: {
              ...DEFAULT_INVITATION.meta.audio,
              url: inv.music_url || "",
            },
          },
          couple: {
            groom: {
              ...DEFAULT_INVITATION.couple.groom,
              fullName: inv.groom_name || "",
              nickname: inv.groom_nickname || inv.groom_name?.split(" ")[0] || "",
              info: inv.groom_info || "",
              photo: inv.groom_photo_url || "",
              socialLink: inv.groom_social_link || "",
            },
            bride: {
              ...DEFAULT_INVITATION.couple.bride,
              fullName: inv.bride_name || "",
              nickname: inv.bride_nickname || inv.bride_name?.split(" ")[0] || "",
              info: inv.bride_info || "",
              photo: inv.bride_photo_url || "",
              socialLink: inv.bride_social_link || "",
            },
          },
          eventList: mappedEvents,
          events: {
            ...DEFAULT_INVITATION.events,
            akad: akadEv
              ? {
                title: akadEv.name,
                date: akadEv.date,
                startTime: akadEv.startTime,
                endTime: akadEv.endTime,
                locationName: akadEv.locationName,
                address: akadEv.locationAddress,
                mapsUrl: akadEv.locationUrl,
              }
              : DEFAULT_INVITATION.events.akad,
            resepsi: resepsiEv
              ? {
                title: resepsiEv.name,
                date: resepsiEv.date,
                startTime: resepsiEv.startTime,
                endTime: resepsiEv.endTime,
                locationName: resepsiEv.locationName,
                address: resepsiEv.locationAddress,
                mapsUrl: resepsiEv.locationUrl,
              }
              : DEFAULT_INVITATION.events.resepsi,
          },
          stories: mappedStories,
          media: {
            ...DEFAULT_INVITATION.media,
            gallery: galleryUrls,
          },
          gifts: {
            ...DEFAULT_INVITATION.gifts,
            bankAccounts: mappedGifts,
          },
          faqs: mappedFaqs,
        }
        setIsDraftPreview(false)
        setPublicInvitation(mapped)
      })
      .catch(async (err: any) => {
        if (!isMounted) return
        // Only in /preview/:slug mode: if unpublished (404 on public endpoint) and owner is logged in, load authenticated draft!
        if (isPreviewMode && getAccessToken()) {
          try {
            const invRes = await getInvitationsApi()
            const list = Array.isArray(invRes)
              ? invRes
              : invRes?.items || invRes?.invitations || (invRes ? [invRes] : [])
            const ownerInv =
              list.find((item: any) => item?.slug === slug) || list[0]

            if (ownerInv?.id && isMounted) {
              const hasEmbeddedRelations =
                Array.isArray(ownerInv.events) ||
                Array.isArray(ownerInv.stories) ||
                Array.isArray(ownerInv.galleries) ||
                Array.isArray(ownerInv.gifts)

              const [eventsRes, storiesRes, galleriesRes, giftsRes, faqsRes] =
                hasEmbeddedRelations
                  ? [
                    ownerInv.events || [],
                    ownerInv.stories || [],
                    ownerInv.galleries || [],
                    ownerInv.gifts || [],
                    Array.isArray(ownerInv.faqs)
                      ? ownerInv.faqs
                      : await getFaqsApi(ownerInv.id).catch(() => []),
                  ]
                  : await Promise.all([
                    getEventsApi(ownerInv.id).catch(() => []),
                    getStoriesApi(ownerInv.id).catch(() => []),
                    getGalleriesApi(ownerInv.id).catch(() => []),
                    getGiftsApi(ownerInv.id).catch(() => []),
                    getFaqsApi(ownerInv.id).catch(() => []),
                  ])
              if (!isMounted) return

              const mappedEvents: EventItem[] = (
                Array.isArray(eventsRes) ? eventsRes : []
              ).map((ev: any, idx: number) => {
                const start = parseIsoDateAndTime(ev.start_time)
                const end = parseIsoDateAndTime(ev.end_time)
                return {
                  id: ev.id,
                  name: ev.name || `Acara ${idx + 1}`,
                  date: start.date,
                  startTime: start.time,
                  endTime: end.time,
                  locationName: ev.location_name || "",
                  locationAddress: ev.location_address || "",
                  locationUrl: ev.location_url || "",
                  sortOrder: ev.sort_order ?? idx + 1,
                }
              })

              const mappedStories: StoryItem[] = (
                Array.isArray(storiesRes) ? storiesRes : []
              ).map((st: any, idx: number) => ({
                id: st.id,
                title: st.title || "",
                badge: st.date_label || "",
                storyDate: st.story_date || null,
                content: st.story || "",
                photo: st.image_url || "",
                sortOrder: st.sort_order ?? idx + 1,
              }))

              const galleryUrls = (
                Array.isArray(galleriesRes) ? galleriesRes : []
              )
                .map((g: any) => (typeof g === "string" ? g : g.media_url))
                .filter(Boolean)

              const mappedGifts: GiftBankAccount[] = (
                Array.isArray(giftsRes) ? giftsRes : []
              ).map((gf: any, idx: number) => ({
                id: gf.id,
                bankName: gf.account_name || "",
                accountNumber: gf.account_number || "",
                accountHolder: gf.on_behalf_of || "",
                sortOrder: gf.sort_order ?? idx + 1,
              }))

              const rawDraftFaqs = Array.isArray(faqsRes)
                ? faqsRes
                : (faqsRes as any)?.items || (faqsRes as any)?.faqs || []
              const mappedDraftFaqs: FaqItem[] = [...rawDraftFaqs]
                .sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
                .map((fq: any, idx: number) => ({
                  id: fq.id,
                  question: fq.question || "",
                  answer: fq.answer || "",
                  sortOrder: fq.sort_order ?? idx + 1,
                  isPublished: fq.is_published !== false,
                }))

              setPublicInvitation({
                ...DEFAULT_INVITATION,
                id: ownerInv.id,
                slug: ownerInv.slug || slug,
                themeId: ownerInv.theme_id || DEFAULT_INVITATION.themeId,
                quotePreset: ownerInv.quote_preset || "islam-ar-rum-21",
                meta: {
                  ...DEFAULT_INVITATION.meta,
                  coverPhoto: ownerInv.cover_photo_url || "",
                  audio: {
                    ...DEFAULT_INVITATION.meta.audio,
                    url: ownerInv.music_url || "",
                  },
                },
                couple: {
                  groom: {
                    ...DEFAULT_INVITATION.couple.groom,
                    fullName: ownerInv.groom_name || "",
                    nickname:
                      ownerInv.groom_nickname ||
                      ownerInv.groom_name?.split(" ")[0] ||
                      "",
                    info: ownerInv.groom_info || "",
                    photo: ownerInv.groom_photo_url || "",
                    socialLink: ownerInv.groom_social_link || "",
                  },
                  bride: {
                    ...DEFAULT_INVITATION.couple.bride,
                    fullName: ownerInv.bride_name || "",
                    nickname:
                      ownerInv.bride_nickname ||
                      ownerInv.bride_name?.split(" ")[0] ||
                      "",
                    info: ownerInv.bride_info || "",
                    photo: ownerInv.bride_photo_url || "",
                    socialLink: ownerInv.bride_social_link || "",
                  },
                },
                eventList: mappedEvents,
                stories: mappedStories,
                media: {
                  ...DEFAULT_INVITATION.media,
                  gallery: galleryUrls,
                },
                gifts: {
                  ...DEFAULT_INVITATION.gifts,
                  bankAccounts: mappedGifts,
                },
                faqs: mappedDraftFaqs,
              })
              setIsDraftPreview(true)
              setPublicError(null)
              return
            }
          } catch {
            // Fall through to publicError
          }
        }
        setPublicError(
          err?.message || "Gagal mengambil data undangan"
        )
      })
      .finally(() => {
        if (isMounted) setLoadingPublic(false)
      })

    getWishesBySlugApi(slug)
      .then((res: any) => {
        if (!isMounted) return
        const list = Array.isArray(res)
          ? res
          : res?.items || res?.wishes || res?.data || []
        if (Array.isArray(list)) setWishes(list)
      })
      .catch(() => { })

    return () => {
      isMounted = false
    }
  }, [embedded, slug, isPreviewMode])

  const invitation = previewData || publicInvitation || ctxInvitation
  const matchedTheme = themes.find(
    (t) =>
      t.id === invitation.themeId ||
      t.backendId === invitation.themeId ||
      t.tag === invitation.themeId
  )
  const activeTheme = matchedTheme || themes[0]
  const isWaitingTheme =
    !embedded && !previewThemePath && !matchedTheme && !themesLoaded
  const isWaitingData = loadingPublic || isWaitingTheme

  const rawPath = previewThemePath || activeTheme.path
  const normalizedPath = rawPath.startsWith("/") ? rawPath : `/${rawPath}`
  const targetUrl = `${normalizedPath}?to=${encodeURIComponent(guestNameParam)}`

  const groomShort =
    invitation.couple.groom.nickname.trim() ||
    invitation.couple.groom.fullName.trim().split(" ")[0] ||
    ""
  const brideShort =
    invitation.couple.bride.nickname.trim() ||
    invitation.couple.bride.fullName.trim().split(" ")[0] ||
    ""
  const hasRealCoupleNames = Boolean(!isWaitingData && (groomShort || brideShort))
  const loaderTitle = hasRealCoupleNames
    ? `${groomShort || "Mempelai"} & ${brideShort || "Mempelai"}`
    : "Menyiapkan Undangan"
  const loaderMonogram =
    hasRealCoupleNames && groomShort && brideShort
      ? `${groomShort[0].toUpperCase()}&${brideShort[0].toUpperCase()}`
      : undefined
  const loaderEyebrow = !isWaitingData ? activeTheme.title : "Invitaa"
  const loaderSubtitle = isWaitingData
    ? "Mengambil data undangan Anda..."
    : "Menata tampilan undangan..."
  const showLoader = isWaitingData || !iframeReady

  const attachIframeScrollListener = () => {
    scrollCleanupRef.current?.()
    scrollCleanupRef.current = null

    const win = iframeRef.current?.contentWindow
    const doc = iframeRef.current?.contentDocument
    if (!win || !doc) return

    const updateScrollState = () => {
      const scrollTop =
        win.scrollY ||
        doc.documentElement?.scrollTop ||
        doc.body?.scrollTop ||
        0
      const viewHeight =
        win.innerHeight || doc.documentElement?.clientHeight || 0
      const scrollHeight = Math.max(
        doc.body?.scrollHeight || 0,
        doc.documentElement?.scrollHeight || 0
      )
      const hasScrollableContent = scrollHeight > viewHeight + 40
      const reachedBottom =
        hasScrollableContent && scrollTop + viewHeight >= scrollHeight - 32
      setIsAtBottom(reachedBottom)
    }

    updateScrollState()
    win.addEventListener("scroll", updateScrollState, { passive: true })
    win.addEventListener("resize", updateScrollState, { passive: true })
    scrollCleanupRef.current = () => {
      win.removeEventListener("scroll", updateScrollState)
      win.removeEventListener("resize", updateScrollState)
    }
  }

  const handleScrollDown = () => {
    const win = iframeRef.current?.contentWindow
    if (!win) return
    win.scrollBy({
      top: Math.round((win.innerHeight || 600) * 0.7),
      behavior: "smooth",
    })
  }

  const injectCurrentData = () => {
    if (!iframeRef.current || isWaitingData) return
    injectInvitationIntoIframe(
      iframeRef.current,
      invitation,
      activeSlug,
      (list) => setWishes(list),
      isPreviewMode
    )
  }

  const handleIframeLoad = () => {
    if (!iframeRef.current || isWaitingData) return
    injectCurrentData()
    if (isPreviewMode) {
      attachIframeScrollListener()
    }
    window.requestAnimationFrame(() => {
      setIframeReady(true)
    })
  }

  // Keep loading curtain up whenever source URL, invitation ID, or data state resets
  useEffect(() => {
    setIframeReady(false)
  }, [targetUrl, publicInvitation?.id, renderKey, isWaitingData])

  // Live-update injected fields once the iframe has finished its initial load
  useEffect(() => {
    if (iframeReady && !isWaitingData) {
      injectCurrentData()
    }
  }, [invitation])

  // Safety failsafe so a stalled third-party CDN asset never traps the preloader
  useEffect(() => {
    if (isWaitingData || publicError || iframeReady) return
    const failsafe = window.setTimeout(() => {
      injectCurrentData()
      if (isPreviewMode) {
        attachIframeScrollListener()
      }
      setIframeReady(true)
    }, 5500)
    return () => window.clearTimeout(failsafe)
  }, [isWaitingData, publicError, iframeReady, targetUrl])

  useEffect(() => {
    setIsAtBottom(false)
    const timer = window.setTimeout(() => {
      attachIframeScrollListener()
    }, 350)
    return () => window.clearTimeout(timer)
  }, [viewportMode])

  useEffect(() => {
    const handleResize = () => {
      const nextCat = getScreenCategory()
      setScreenCategory(nextCat)
      setViewportMode((prev) => {
        if (nextCat === "phone") return "mobile"
        if (nextCat === "tablet" && prev === "desktop") return "tablet"
        return prev
      })
    }
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  useEffect(() => {
    const el = stageRef.current
    if (!el || !isPreviewMode || screenCategory === "phone") return
    const updateSize = () => {
      setStageSize({ width: el.clientWidth, height: el.clientHeight })
    }
    updateSize()
    const observer = new ResizeObserver(updateSize)
    observer.observe(el)
    return () => observer.disconnect()
  }, [isPreviewMode, screenCategory, loadingPublic, publicError, sidebarCollapsed])

  useEffect(() => {
    return () => {
      scrollCleanupRef.current?.()
    }
  }, [])

  const handleSubmitWish = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!wishName.trim() || !wishMessage.trim()) return
    if (!wishAttendance) {
      setWishError("Mohon pilih konfirmasi kehadiran terlebih dahulu.")
      return
    }

    setSubmittingWish(true)
    setWishError("")

    try {
      const created = await createWishApi({
        slug: activeSlug,
        guest_name: wishName.trim(),
        message: wishMessage.trim(),
        attendance_status: wishAttendance,
      })
      setWishes((prev) => [
        created || {
          id: `wish-${Date.now()}`,
          guest_name: wishName.trim(),
          message: wishMessage.trim(),
          attendance_status: wishAttendance,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ])
      setWishMessage("")
      setWishAttendance("")
    } catch (err: any) {
      setWishError(err?.message || "")
    } finally {
      setSubmittingWish(false)
    }
  }

  if (embedded) {
    return (
      <div className="relative w-full h-full overflow-hidden bg-[#0D0F16]">
        <iframe
          key={renderKey}
          ref={iframeRef}
          src={targetUrl}
          onLoad={handleIframeLoad}
          title={invitation.meta.title || activeTheme.title}
          className={`w-full h-full border-0 block transition-opacity duration-500 ${iframeReady ? "opacity-100" : "opacity-0"
            }`}
        />
        <InvitationLoader
          visible={!iframeReady}
          variant="dark"
          eyebrow={loaderEyebrow}
          title={loaderTitle}
          subtitle={loaderSubtitle}
          monogram={loaderMonogram}
        />
      </div>
    )
  }

  // PUBLIC GUEST VIEW (/u/:slug): 100% clean full-screen invitation without SaaS chrome or device frames
  if (!isPreviewMode) {
    if (!loadingPublic && publicError) {
      return (
        <div className="w-screen h-dvh flex items-center justify-center p-6 bg-[#FAF6F1] text-[#2C2018]">
          <div className="max-w-md w-full rounded-3xl bg-white border border-[#E5DDD5] p-6 sm:p-8 text-center space-y-4 shadow-xs">
            <h2 className="text-lg font-bold text-[#2C2018]">
              Undangan Tidak Tersedia
            </h2>
            <p className="text-xs sm:text-sm text-red-600 font-medium">
              {publicError}
            </p>
            <p className="text-xs text-[#6B5B4E]">
              Pastikan tautan <span className="font-mono font-semibold">/u/{activeSlug}</span> sudah benar dan undangan sudah berstatus publish.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl"
                onClick={() => window.location.reload()}
              >
                Coba Lagi
              </Button>
              <Button variant="gold" size="sm" className="rounded-xl" asChild>
                <Link to="/">Kembali ke Beranda</Link>
              </Button>
            </div>
          </div>
        </div>
      )
    }

    return (
      <div className="relative w-screen h-dvh overflow-hidden bg-[#FAF6F1]">
        {!isWaitingData && (
          <iframe
            key={`${publicInvitation?.id || "public"}-${normalizedPath}`}
            ref={iframeRef}
            src={targetUrl}
            onLoad={handleIframeLoad}
            title={invitation.meta.title || activeTheme.title}
            className={`w-full h-full border-0 block transition-opacity duration-500 ${iframeReady ? "opacity-100" : "opacity-0"
              }`}
          />
        )}
        <InvitationLoader
          visible={showLoader}
          variant="light"
          eyebrow={loaderEyebrow}
          title={loaderTitle}
          subtitle={loaderSubtitle}
          monogram={loaderMonogram}
        />
      </div>
    )
  }

  const isPhoneScreen = screenCategory === "phone"
  const effectiveViewport: ViewportMode = isPhoneScreen
    ? "mobile"
    : screenCategory === "tablet" && viewportMode === "desktop"
      ? "tablet"
      : viewportMode

  const availableModes = (
    [
      { id: "mobile" as const, label: "Mobile", Icon: Smartphone },
      { id: "tablet" as const, label: "Tablet", Icon: Tablet },
      { id: "desktop" as const, label: "Desktop", Icon: Laptop },
    ] as const
  ).filter((mode) => {
    if (screenCategory === "phone") return mode.id === "mobile"
    if (screenCategory === "tablet") return mode.id !== "desktop"
    return true
  })

  const showPhoneFrame = !isPhoneScreen && effectiveViewport === "mobile"
  const showTabletFrame = !isPhoneScreen && effectiveViewport === "tablet"
  const showLaptopFrame = !isPhoneScreen && effectiveViewport === "desktop"

  const activeSpec = DEVICE_FRAME_SPECS[effectiveViewport]
  const availWidth = Math.max(240, stageSize.width - 124)
  const availHeight = Math.max(240, stageSize.height - 32)
  const fitScale = Math.min(
    1,
    availWidth / activeSpec.width,
    availHeight / activeSpec.height
  )
  const appliedScale = zoomMode === "actual" ? 1 : fitScale
  const fitPercent = Math.round(fitScale * 100)

  return (
    <div className="relative w-screen h-dvh overflow-hidden bg-[#FAF6F1] text-[#2C2018] flex">
      {/* Left Studio Sidebar (Tablet & Desktop only — zero top navbar stealing height) */}
      {!isPhoneScreen && (
        <aside
          className={`relative z-40 h-full shrink-0 bg-white/95 backdrop-blur-xl border-r border-[#E5DDD5] text-[#2C2018] shadow-[4px_0_28px_rgba(44,32,24,0.06)] flex flex-col justify-between transition-all duration-300 ${sidebarCollapsed ? "w-16 px-2 py-4" : "w-64 px-4 py-5"
            }`}
        >
          <div className="space-y-5 min-w-0">
            {/* Brand + Collapse Toggle */}
            <div
              className={`flex items-start ${sidebarCollapsed ? "justify-center" : "justify-between gap-2"
                }`}
            >
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <Link
                    to="/"
                    aria-label="Invitaa.id"
                    className="inline-flex transition-opacity hover:opacity-85"
                  >
                    <BrandLogo variant="light" className="h-8 w-auto" />
                  </Link>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#A8763E] mt-1.5">
                    Preview Studio
                  </p>
                </div>
              )}
              <button
                type="button"
                onClick={() => setSidebarCollapsed((prev) => !prev)}
                title={sidebarCollapsed ? "Buka sidebar" : "Lipat sidebar"}
                aria-label={sidebarCollapsed ? "Buka sidebar" : "Lipat sidebar"}
                className="w-8 h-8 rounded-lg bg-[#FAF6F1] hover:bg-[#F2ECE4] border border-[#E5DDD5] text-[#6B5B4E] hover:text-[#2C2018] grid place-items-center transition shrink-0 cursor-pointer"
              >
                {sidebarCollapsed ? (
                  <PanelLeftOpen className="w-4 h-4" />
                ) : (
                  <PanelLeftClose className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Active Invitation Info */}
            {!sidebarCollapsed && (
              <div className="rounded-xl bg-[#FAF6F1] border border-[#E5DDD5] p-3 space-y-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`inline-block h-2 w-2 rounded-full animate-pulse shrink-0 ${isDraftPreview ? "bg-amber-500" : "bg-emerald-500"
                      }`}
                  />
                  <span className="text-xs font-semibold text-[#2C2018] truncate">
                    /{activeSlug}
                  </span>
                </div>
                <p className="text-[11px] font-semibold text-[#A8763E] truncate">
                  {isWaitingData ? "Memuat tema..." : activeTheme.title}
                </p>
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold border ${isWaitingData
                    ? "bg-white text-[#6B5B4E] border-[#E5DDD5]"
                    : isDraftPreview
                      ? "bg-amber-50 text-amber-800 border-amber-200"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200"
                    }`}
                >
                  {isWaitingData
                    ? "Menyelaraskan..."
                    : isDraftPreview
                      ? "Draft (Belum Publish)"
                      : "Published (Live)"}
                </span>
              </div>
            )}

            {/* Vertical Device Viewport Switcher */}
            {availableModes.length > 1 && (
              <div className="space-y-1.5">
                {!sidebarCollapsed && (
                  <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8C7868]">
                    Perangkat
                  </p>
                )}
                <div className="space-y-1">
                  {availableModes.map(({ id, label, Icon }) => {
                    const active = effectiveViewport === id
                    const spec = DEVICE_FRAME_SPECS[id]
                    return (
                      <button
                        key={id}
                        type="button"
                        title={`${label} — ${spec.deviceName} (${spec.screenLabel})`}
                        onClick={() => setViewportMode(id)}
                        className={`w-full flex items-center ${sidebarCollapsed
                          ? "justify-center h-10 rounded-xl"
                          : "justify-between px-3 py-2.5 rounded-xl"
                          } text-xs font-semibold transition cursor-pointer ${active
                            ? "bg-[#2C2018] text-white shadow-sm"
                            : "text-[#6B5B4E] hover:text-[#2C2018] hover:bg-[#FAF6F1]"
                          }`}
                      >
                        <span className="inline-flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              active ? "text-[#E5C27A]" : "text-[#8C7868]"
                            }`}
                          />
                          {!sidebarCollapsed && (
                            <span className="truncate">{label}</span>
                          )}
                        </span>
                        {!sidebarCollapsed && (
                          <span
                            className={`text-[10px] font-mono ${active ? "text-[#E5C27A]/90" : "text-[#8C7868]"
                              }`}
                          >
                            {spec.screenLabel}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Zoom Scale Switcher (Auto Fit vs 100% Actual Size) */}
            {!sidebarCollapsed && (
              <div className="space-y-1.5">
                <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8C7868]">
                  Skala Frame
                </p>
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#F2ECE4] p-1 border border-[#E5DDD5]">
                  <button
                    type="button"
                    onClick={() => setZoomMode("fit")}
                    className={`rounded-lg py-1.5 text-[11px] font-semibold transition cursor-pointer ${zoomMode === "fit"
                      ? "bg-white text-[#2C2018] shadow-xs"
                      : "text-[#6B5B4E] hover:text-[#2C2018]"
                      }`}
                  >
                    Fit ({fitPercent}%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomMode("actual")}
                    className={`rounded-lg py-1.5 text-[11px] font-semibold transition cursor-pointer ${zoomMode === "actual"
                      ? "bg-white text-[#2C2018] shadow-xs"
                      : "text-[#6B5B4E] hover:text-[#2C2018]"
                      }`}
                  >
                    100% Asli
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Actions */}
          <div className="space-y-1.5 pt-4 border-t border-[#E5DDD5]">
            <button
              type="button"
              title={`Ucapan & Doa (${wishes.length})`}
              onClick={() => setWishesOpen(true)}
              className={`w-full flex items-center ${sidebarCollapsed
                ? "justify-center h-10 rounded-xl"
                : "justify-between px-3 py-2.5 rounded-xl"
                } bg-[#FAF6F1] hover:bg-[#F2ECE4] border border-[#E5DDD5] text-xs font-semibold text-[#2C2018] transition cursor-pointer`}
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <MessageSquareHeart className="w-4 h-4 text-[#A8763E] shrink-0" />
                {!sidebarCollapsed && (
                  <span className="truncate">Ucapan & Doa</span>
                )}
              </span>
              {!sidebarCollapsed && (
                <span className="rounded-full bg-[#C89B57]/18 text-[#A8763E] px-2 py-0.5 text-[10px] font-bold">
                  {wishes.length}
                </span>
              )}
            </button>

            {!isDraftPreview && (
              <Link
                to={`/u/${activeSlug}`}
                target="_blank"
                title="Buka Link Public"
                className={`w-full flex items-center ${sidebarCollapsed
                  ? "justify-center h-10 rounded-xl"
                  : "gap-2 px-3 py-2 rounded-xl"
                  } text-xs font-medium text-[#6B5B4E] hover:text-[#2C2018] hover:bg-[#FAF6F1] transition`}
              >
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#8C7868]" />
                {!sidebarCollapsed && <span>Link Public</span>}
              </Link>
            )}

            <Link
              to={
                authUser
                  ? authUser.role === "admin"
                    ? "/admin"
                    : "/customer"
                  : "/"
              }
              title={authUser ? "Kembali ke Dashboard" : "Kembali ke Beranda"}
              className={`w-full flex items-center ${sidebarCollapsed
                ? "justify-center h-10 rounded-xl"
                : "gap-2 px-3 py-2 rounded-xl"
                } text-xs font-medium text-[#6B5B4E] hover:text-[#2C2018] hover:bg-[#FAF6F1] transition`}
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-[#8C7868]" />
              {!sidebarCollapsed && (
                <span>{authUser ? "Dashboard" : "Beranda"}</span>
              )}
            </Link>
          </div>
        </aside>
      )}

      {/* Actual Mobile Screen Floating Action Pill (zero navbar, full 100dvh canvas) */}
      {isPhoneScreen && (
        <div className="fixed bottom-4 left-4 z-50 flex items-center gap-1.5 rounded-full bg-[#2C2018]/92 backdrop-blur-md border border-[#C89B57]/35 p-1 shadow-xl text-[#FAF6F1] text-xs">
          <Link
            to={
              authUser
                ? authUser.role === "admin"
                  ? "/admin"
                  : "/customer"
                : "/"
            }
            aria-label="Kembali"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 grid place-items-center transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => setWishesOpen(true)}
            className="flex items-center gap-1.5 rounded-full bg-[#C89B57] text-[#2C2018] px-3 py-1.5 font-semibold cursor-pointer"
          >
            <MessageSquareHeart className="w-3.5 h-3.5" />
            <span>Ucapan ({wishes.length})</span>
          </button>
        </div>
      )}

      {/* Slide-over Drawer for Wishes */}
      {wishesOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-md bg-[#FAF6F1] text-[#2C2018] h-full flex flex-col shadow-2xl">
            <div className="p-4 bg-white border-b border-[#E5DDD5] flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm">Ucapan & Doa</h3>
                <p className="text-[11px] text-[#6B5B4E]">
                  Kirimkan doa restu & ucapan terbaik Anda
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWishesOpen(false)}
                className="p-1.5 rounded-lg text-[#6B5B4E] hover:bg-[#FAF6F1]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex-1 space-y-4">
              <form
                onSubmit={handleSubmitWish}
                className="p-4 rounded-2xl bg-white border border-[#E5DDD5] space-y-3"
              >
                <div>
                  <label className="block text-[11px] font-medium text-[#6B5B4E] mb-1">
                    Nama Tamu
                  </label>
                  <Input
                    required
                    placeholder="Nama Anda"
                    value={wishName}
                    onChange={(e) => {
                      setWishName(e.target.value)
                      if (wishError) setWishError("")
                    }}
                    className="h-9 text-xs rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#6B5B4E] mb-1">
                    Konfirmasi Kehadiran <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setWishAttendance("attending")
                        if (wishError) setWishError("")
                      }}
                      className={`h-9 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                        wishAttendance === "attending"
                          ? "bg-emerald-50 border-emerald-500 text-emerald-800"
                          : "bg-white border-[#E5DDD5] text-[#6B5B4E] hover:border-[#C89B57]"
                      }`}
                    >
                      ✓ Hadir
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setWishAttendance("not_attending")
                        if (wishError) setWishError("")
                      }}
                      className={`h-9 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                        wishAttendance === "not_attending"
                          ? "bg-rose-50 border-rose-500 text-rose-800"
                          : "bg-white border-[#E5DDD5] text-[#6B5B4E] hover:border-[#C89B57]"
                      }`}
                    >
                      ✕ Tidak Hadir
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#6B5B4E] mb-1">
                    Ucapan & Doa
                  </label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Semoga menjadi keluarga sakinah, mawaddah, warahmah..."
                    value={wishMessage}
                    onChange={(e) => {
                      setWishMessage(e.target.value)
                      if (wishError) setWishError("")
                    }}
                    className="w-full rounded-xl border border-[#E5DDD5] bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#C89B57]"
                  />
                  {wishError && (
                    <p className="mt-1 text-xs font-medium text-red-600">
                      {wishError}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  variant="gold"
                  disabled={submittingWish}
                  className="w-full h-9 text-xs rounded-xl gap-1.5"
                >
                  {submittingWish ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  Kirim Ucapan
                </Button>
              </form>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h4 className="text-xs font-semibold text-[#6B5B4E]">
                    Daftar Ucapan ({wishes.length})
                  </h4>
                  {wishes.some(
                    (w) =>
                      w.attendance_status === "attending" ||
                      w.attendance_status === "not_attending"
                  ) && (
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {
                          wishes.filter(
                            (w) => w.attendance_status === "attending"
                          ).length
                        }{" "}
                        Hadir
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                        {
                          wishes.filter(
                            (w) => w.attendance_status === "not_attending"
                          ).length
                        }{" "}
                        Tidak Hadir
                      </span>
                    </div>
                  )}
                </div>
                {wishes.length === 0 ? (
                  <p className="text-xs text-[#6B5B4E] py-6 text-center rounded-2xl bg-white border border-dashed border-[#E5DDD5]">
                    Belum ada ucapan. Jadilah yang pertama memberikan doa restu!
                  </p>
                ) : (
                  wishes.map((w, idx) => (
                    <div
                      key={w.id || idx}
                      className="p-3 rounded-2xl bg-white border border-[#E5DDD5] space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-bold text-[#2C2018] truncate">
                            {w.guest_name || "Tamu Undangan"}
                          </span>
                          {w.attendance_status === "attending" && (
                            <span className="shrink-0 px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                              Hadir
                            </span>
                          )}
                          {w.attendance_status === "not_attending" && (
                            <span className="shrink-0 px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-semibold">
                              Tidak Hadir
                            </span>
                          )}
                        </div>
                        {w.created_at && (
                          <span className="text-[10px] text-[#8A796B] shrink-0">
                            {new Intl.DateTimeFormat("id-ID", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            }).format(new Date(w.created_at))}
                          </span>
                        )}
                      </div>
                      <p className="text-[#6B5B4E] leading-relaxed">
                        {w.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {!loadingPublic && publicError ? (
        <div className="flex-1 w-full flex items-center justify-center p-6 bg-[#FAF6F1] text-[#2C2018]">
          <div className="max-w-md w-full rounded-3xl bg-white border border-[#E5DDD5] p-6 sm:p-8 text-center space-y-4 shadow-xs">
            <h2 className="text-lg font-bold text-[#2C2018]">
              Gagal Memuat Undangan
            </h2>
            <p className="text-xs sm:text-sm text-red-600 font-medium">
              {publicError}
            </p>
            <p className="text-xs text-[#6B5B4E]">
              Pastikan slug <span className="font-mono font-semibold">/{activeSlug}</span> sudah benar dan undangan sudah berstatus rilis (published).
            </p>
            <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl"
                onClick={() => window.location.reload()}
              >
                Coba Lagi
              </Button>
              <Button variant="gold" size="sm" className="rounded-xl" asChild>
                <Link to="/">Kembali ke Beranda</Link>
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div
          ref={stageRef}
          className={`flex-1 h-full min-w-0 flex transition-all duration-300 ${isPhoneScreen
            ? "p-0 bg-[#FAF6F1] overflow-hidden"
            : `${zoomMode === "actual" ? "overflow-auto" : "overflow-hidden"} px-6 py-4 bg-[radial-gradient(ellipse_at_top,_#FFFDF9_0%,_#FAF6F1_48%,_#EFE4D5_100%)]`
            }`}
        >
          <div
            className={`relative shrink-0 ${isPhoneScreen ? "w-full h-full" : "m-auto"}`}
            style={
              isPhoneScreen
                ? undefined
                : {
                  width: activeSpec.width * appliedScale,
                  height: activeSpec.height * appliedScale,
                }
            }
          >
            <div
              className="relative flex flex-col items-center"
              style={
                isPhoneScreen
                  ? { width: "100%", height: "100%" }
                  : {
                    width: activeSpec.width,
                    height: activeSpec.height,
                    transform: `scale(${appliedScale})`,
                    transformOrigin: "top left",
                  }
              }
            >
              {/* Hardware Metallic Chassis / Display Lid */}
              <div
                className={`relative flex-1 min-h-0 flex flex-col transition-all duration-300 ${isPhoneScreen
                  ? "w-full h-full bg-black"
                  : showPhoneFrame
                    ? "w-full rounded-[52px] p-[3px] bg-gradient-to-b from-[#635e59] via-[#2b2927] to-[#4b4743] shadow-[0_32px_70px_-14px_rgba(44,32,24,0.38),0_0_0_1px_rgba(255,255,255,0.14)_inset]"
                    : showTabletFrame
                      ? "w-full rounded-[34px] p-[3px] bg-gradient-to-b from-[#51555e] via-[#22242a] to-[#3a3d45] shadow-[0_32px_70px_-14px_rgba(44,32,24,0.35),0_0_0_1px_rgba(255,255,255,0.12)_inset]"
                      : "w-[93%] rounded-t-[20px] p-[2.5px] pb-0 bg-gradient-to-b from-[#626670] via-[#2c2f36] to-[#1c1e24] shadow-[0_24px_60px_-12px_rgba(44,32,24,0.32)]"
                  }`}
              >
                {/* iPhone 17 Pro Titanium Side Buttons */}
                {showPhoneFrame && (
                  <>
                    <span className="pointer-events-none absolute -left-[3px] top-[106px] w-[3px] h-[24px] rounded-l-sm bg-[#6e6963]" />
                    <span className="pointer-events-none absolute -left-[3px] top-[148px] w-[3px] h-[46px] rounded-l-sm bg-[#6e6963]" />
                    <span className="pointer-events-none absolute -left-[3px] top-[204px] w-[3px] h-[46px] rounded-l-sm bg-[#6e6963]" />
                    <span className="pointer-events-none absolute -right-[3px] top-[168px] w-[3px] h-[68px] rounded-r-sm bg-[#6e6963]" />
                    <span className="pointer-events-none absolute -right-[3px] bottom-[180px] w-[3px] h-[42px] rounded-r-sm bg-[#5b5752]" />
                  </>
                )}

                {/* iPad Pro M3 Side Buttons */}
                {showTabletFrame && (
                  <>
                    <span className="pointer-events-none absolute -top-[3px] right-[44px] h-[3px] w-[34px] rounded-t-sm bg-[#5c6069]" />
                    <span className="pointer-events-none absolute -right-[3px] top-[64px] w-[3px] h-[34px] rounded-r-sm bg-[#5c6069]" />
                    <span className="pointer-events-none absolute -right-[3px] top-[106px] w-[3px] h-[34px] rounded-r-sm bg-[#5c6069]" />
                  </>
                )}

                {/* Inner Black Glass Bezel */}
                <div
                  className={`relative w-full h-full flex flex-col transition-all duration-300 ${isPhoneScreen
                    ? "bg-black"
                    : showPhoneFrame
                      ? "rounded-[49px] bg-[#08080a] p-[10px]"
                      : showTabletFrame
                        ? "rounded-[31px] bg-[#08080a] p-[14px] pt-[18px]"
                        : "rounded-t-[18px] bg-[#08080a] p-[10px] pb-[6px]"
                    }`}
                >
                  {/* iPad Pro M3 Center Stage Camera Sensor */}
                  {showTabletFrame && (
                    <div className="pointer-events-none absolute top-[6px] left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-20">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#1a1c24] ring-1 ring-white/10" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#111827] ring-1 ring-indigo-400/25 flex items-center justify-center">
                        <span className="w-1 h-1 rounded-full bg-indigo-400/40" />
                      </span>
                    </div>
                  )}

                  {/* Display Screen Container (keeps iframe continuously mounted across device switches) */}
                  <div
                    className={`relative w-full flex-1 min-h-0 overflow-hidden bg-black transition-all duration-300 ${isPhoneScreen
                      ? ""
                      : showPhoneFrame
                        ? "rounded-[40px]"
                        : showTabletFrame
                          ? "rounded-[18px]"
                          : "rounded-[8px]"
                      }`}
                  >
                    {/* iPhone 17 Pro Dynamic Island */}
                    {showPhoneFrame && (
                      <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 z-20 w-[104px] h-[27px] rounded-full bg-black shadow-[0_2px_8px_rgba(0,0,0,0.6)] flex items-center justify-end pr-2.5">
                        <span className="w-3 h-3 rounded-full bg-[#101422] ring-1 ring-white/10 flex items-center justify-center">
                          <span className="w-1.5 h-1.5 rounded-full bg-indigo-400/35" />
                        </span>
                      </div>
                    )}

                    {/* MacBook Pro Display Notch */}
                    {showLaptopFrame && (
                      <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 z-20 w-[116px] h-[18px] rounded-b-[10px] bg-[#08080a] flex items-center justify-center">
                        <span className="w-2 h-2 rounded-full bg-[#141926] ring-1 ring-white/10 flex items-center justify-center">
                          <span className="w-0.5 h-0.5 rounded-full bg-emerald-400/45" />
                        </span>
                      </div>
                    )}

                    {!isWaitingData && (
                      <iframe
                        key={`${publicInvitation?.id || "public"}-${normalizedPath}`}
                        ref={iframeRef}
                        src={targetUrl}
                        onLoad={handleIframeLoad}
                        title={invitation.meta.title || activeTheme.title}
                        className={`w-full h-full border-0 block transition-opacity duration-500 ${iframeReady ? "opacity-100" : "opacity-0"
                          }`}
                      />
                    )}

                    <InvitationLoader
                      visible={showLoader}
                      variant="light"
                      eyebrow={loaderEyebrow}
                      title={loaderTitle}
                      subtitle={loaderSubtitle}
                      monogram={loaderMonogram}
                    />

                    {/* iPhone 17 Pro / iPad Pro M3 Home Indicator */}
                    {(showPhoneFrame || showTabletFrame) && (
                      <div
                        className={`pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 z-20 h-[4px] rounded-full bg-white/70 shadow-xs ${showPhoneFrame ? "w-[120px]" : "w-[144px]"
                          }`}
                      />
                    )}
                  </div>

                  {/* MacBook Pro Chin Label */}
                  {showLaptopFrame && (
                    <p className="text-[9px] font-medium uppercase tracking-[0.26em] text-white/30 text-center pt-1.5 pb-0.5 select-none">
                      MacBook Pro
                    </p>
                  )}
                </div>
              </div>

              {/* MacBook Pro Aluminum Unibody Hinge & Base */}
              {showLaptopFrame && (
                <div className="w-full flex flex-col items-center shrink-0 pointer-events-none select-none">
                  <div className="w-[84%] h-[5px] bg-gradient-to-r from-[#14151a] via-[#2c2f37] to-[#14151a] rounded-b-xs" />
                  <div className="relative w-full h-[17px] rounded-b-[14px] rounded-t-[2px] bg-gradient-to-b from-[#9498a1] via-[#5d616a] to-[#32353c] shadow-[0_24px_48px_-10px_rgba(44,32,24,0.38)] flex justify-center">
                    <div className="w-[126px] h-[5px] rounded-b-full bg-gradient-to-b from-[#2b2d34] to-[#4a4e57] shadow-inner" />
                  </div>
                  <div className="w-[92%] h-[3px] rounded-b-full bg-[#2C2018]/25 blur-[1px]" />
                </div>
              )}
            </div>

            {/* Animated Mouse Scroll Indicator at the right edge (unscaled & crisp) */}
            <button
              type="button"
              onClick={handleScrollDown}
              title="Scroll ke bawah"
              aria-label="Scroll ke bawah"
              className={`absolute top-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-1.5 px-2 py-3 rounded-full bg-white/92 hover:bg-white backdrop-blur-md border border-[#E5DDD5] hover:border-[#C89B57] text-[#2C2018] shadow-[0_10px_28px_-8px_rgba(44,32,24,0.2)] transition-all duration-300 cursor-pointer ${showLoader || isAtBottom
                ? "opacity-0 pointer-events-none scale-95"
                : "opacity-100 scale-100"
                } ${isPhoneScreen ? "right-3" : "left-full ml-4"}`}
            >
              <span className="w-[18px] h-[28px] rounded-full border-[1.75px] border-[#A8763E] flex justify-center pt-1.5">
                <span className="w-[3px] h-[6px] rounded-full bg-[#A8763E] animate-mouse-wheel" />
              </span>
              <span className="flex flex-col items-center -space-y-1.5 text-[#A8763E]">
                <ChevronDown className="w-3.5 h-3.5 animate-scroll-chevron-1" />
                <ChevronDown className="w-3.5 h-3.5 animate-scroll-chevron-2" />
              </span>
              <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#6B5B4E] [writing-mode:vertical-rl]">
                Scroll
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
