import { useState, useEffect, useRef } from "react"
import type { ThemeItem } from "@/types/winvit"
import { BrandLogo } from "@/components/BrandLogo"
import { InvitationLoader } from "@/components/InvitationLoader"
import { Button } from "@/components/ui/button"
import {
  Heart,
  Laptop,
  PanelLeftClose,
  PanelLeftOpen,
  Smartphone,
  Tablet,
  X,
} from "lucide-react"

export type PreviewDeviceMode = "mobile" | "tablet" | "desktop"

const MODAL_FRAME_SPECS: Record<
  PreviewDeviceMode,
  { width: number; height: number; label: string; screenLabel: string }
> = {
  mobile: {
    width: 416,
    height: 866,
    label: "iPhone 17 Pro",
    screenLabel: "390 × 840",
  },
  tablet: {
    width: 802,
    height: 1060,
    label: "iPad Pro M3",
    screenLabel: "768 × 1024",
  },
  desktop: {
    width: 1320,
    height: 830,
    label: "MacBook Pro",
    screenLabel: "1206 × 756",
  },
}

interface ThemePreviewModalProps {
  theme: ThemeItem | null
  initialDevice?: PreviewDeviceMode
  appliedGuest: string
  onClose: () => void
  onOrder: (theme: ThemeItem) => void
}

export function ThemePreviewModal({
  theme,
  initialDevice = "mobile",
  appliedGuest,
  onClose,
  onOrder,
}: ThemePreviewModalProps) {
  const [modalDevice, setModalDevice] = useState<PreviewDeviceMode>(initialDevice)
  const [modalSidebarCollapsed, setModalSidebarCollapsed] = useState(false)
  const [modalZoomMode, setModalZoomMode] = useState<"fit" | "actual">("fit")
  const [modalIframeReady, setModalIframeReady] = useState(false)
  const [windowWidth, setWindowWidth] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth : 1280
  )
  const [modalStageSize, setModalStageSize] = useState({ width: 1000, height: 800 })
  const modalStageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setModalDevice(windowWidth < 768 ? "mobile" : initialDevice)
  }, [theme?.id, initialDevice, windowWidth])

  useEffect(() => {
    setModalIframeReady(false)
  }, [theme?.id, appliedGuest])

  useEffect(() => {
    const onResize = () => setWindowWidth(window.innerWidth)
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && theme) onClose()
    }
    window.addEventListener("resize", onResize)
    window.addEventListener("keydown", onKeyDown)
    return () => {
      window.removeEventListener("resize", onResize)
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [theme, onClose])

  useEffect(() => {
    const el = modalStageRef.current
    if (!el || !theme || windowWidth < 768) return
    const update = () => {
      setModalStageSize({ width: el.clientWidth, height: el.clientHeight })
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [theme, windowWidth, modalSidebarCollapsed])

  if (!theme) return null

  const isModalPhone = windowWidth < 768
  const effectiveModalDevice: PreviewDeviceMode = isModalPhone
    ? "mobile"
    : windowWidth < 1024 && modalDevice === "desktop"
      ? "tablet"
      : modalDevice

  const spec = MODAL_FRAME_SPECS[effectiveModalDevice]
  const modalAvailW = Math.max(240, modalStageSize.width - 48)
  const modalAvailH = Math.max(240, modalStageSize.height - 32)
  const modalFitScale = Math.min(
    1,
    modalAvailW / spec.width,
    modalAvailH / spec.height
  )
  const modalScale = modalZoomMode === "actual" ? 1 : modalFitScale
  const modalFitPct = Math.round(modalFitScale * 100)

  return (
    <div className="fixed inset-0 z-50 bg-[#FAF6F1]/95 backdrop-blur-md flex">
      {/* Left Sidebar Controls */}
      {!isModalPhone && (
        <aside
          className={`relative z-40 h-full shrink-0 bg-white/95 backdrop-blur-xl border-r border-[#E5DDD5] text-[#2C2018] shadow-[4px_0_28px_rgba(44,32,24,0.06)] flex flex-col justify-between transition-all duration-300 ${
            modalSidebarCollapsed ? "w-16 px-2 py-4" : "w-64 px-4 py-5"
          }`}
        >
          <div className="space-y-5 min-w-0">
            <div
              className={`flex items-start ${
                modalSidebarCollapsed
                  ? "justify-center"
                  : "justify-between gap-2"
              }`}
            >
              {!modalSidebarCollapsed && (
                <div className="min-w-0 space-y-2">
                  <BrandLogo variant="light" className="h-7 w-auto" />
                  <div>
                    <h3 className="font-serif-display font-bold text-base truncate text-[#2C2018]">
                      {theme.title}
                    </h3>
                    <p className="text-[11px] text-[#8C7868] truncate mt-0.5">
                      {theme.categoryName}
                    </p>
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={() => setModalSidebarCollapsed((p) => !p)}
                title={modalSidebarCollapsed ? "Buka sidebar" : "Lipat sidebar"}
                aria-label={
                  modalSidebarCollapsed ? "Buka sidebar" : "Lipat sidebar"
                }
                className="w-8 h-8 rounded-lg bg-[#FAF6F1] hover:bg-[#F2ECE4] border border-[#E5DDD5] text-[#6B5B4E] hover:text-[#2C2018] grid place-items-center transition shrink-0 cursor-pointer"
              >
                {modalSidebarCollapsed ? (
                  <PanelLeftOpen className="w-4 h-4" />
                ) : (
                  <PanelLeftClose className="w-4 h-4" />
                )}
              </button>
            </div>

            {!modalSidebarCollapsed && (
              <div className="rounded-xl bg-[#FAF6F1] border border-[#E5DDD5] px-3 py-2.5 text-[11px] text-[#6B5B4E]">
                <span className="text-[#8C7868] block text-[10px] font-semibold uppercase tracking-[0.14em]">
                  Simulasi Tamu
                </span>
                <span className="font-semibold text-[#A8763E] truncate block mt-0.5">
                  {appliedGuest}
                </span>
              </div>
            )}

            {/* Vertical Device Switcher */}
            <div className="space-y-1.5">
              {!modalSidebarCollapsed && (
                <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8C7868]">
                  Perangkat
                </p>
              )}
              <div className="space-y-1">
                {(
                  [
                    { id: "mobile" as const, Icon: Smartphone },
                    { id: "tablet" as const, Icon: Tablet },
                    ...(windowWidth >= 1024
                      ? [{ id: "desktop" as const, Icon: Laptop }]
                      : []),
                  ] as const
                ).map(({ id, Icon }) => {
                  const active = effectiveModalDevice === id
                  const itemSpec = MODAL_FRAME_SPECS[id]
                  return (
                    <button
                      key={id}
                      type="button"
                      title={`${itemSpec.label} (${itemSpec.screenLabel})`}
                      onClick={() => setModalDevice(id)}
                      className={`w-full flex items-center ${
                        modalSidebarCollapsed
                          ? "justify-center h-10 rounded-xl"
                          : "justify-between px-3 py-2.5 rounded-xl"
                      } text-xs font-semibold transition cursor-pointer ${
                        active
                          ? "bg-[#2C2018] text-white shadow-sm"
                          : "text-[#6B5B4E] hover:text-[#2C2018] hover:bg-[#FAF6F1]"
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            active ? "text-[#E5C27A]" : "text-[#8C7868]"
                          }`}
                        />
                        {!modalSidebarCollapsed && (
                          <span className="truncate">{itemSpec.label}</span>
                        )}
                      </span>
                      {!modalSidebarCollapsed && (
                        <span
                          className={`text-[10px] font-mono ${
                            active ? "text-[#E5C27A]/90" : "text-[#8C7868]"
                          }`}
                        >
                          {itemSpec.screenLabel}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Scale Mode Toggle */}
            {!modalSidebarCollapsed && (
              <div className="space-y-1.5">
                <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8C7868]">
                  Skala Frame
                </p>
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#F2ECE4] p-1 border border-[#E5DDD5]">
                  <button
                    type="button"
                    onClick={() => setModalZoomMode("fit")}
                    className={`rounded-lg py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                      modalZoomMode === "fit"
                        ? "bg-white text-[#2C2018] shadow-xs"
                        : "text-[#6B5B4E] hover:text-[#2C2018]"
                    }`}
                  >
                    Fit ({modalFitPct}%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalZoomMode("actual")}
                    className={`rounded-lg py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                      modalZoomMode === "actual"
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

          <div className="space-y-2 pt-4 border-t border-[#E5DDD5]">
            {!modalSidebarCollapsed ? (
              <Button
                variant="gold"
                size="sm"
                className="w-full rounded-xl"
                onClick={() => {
                  const chosen = theme
                  onClose()
                  onOrder(chosen)
                }}
              >
                Pesan Tema Ini
              </Button>
            ) : (
              <button
                type="button"
                title="Pesan Tema Ini"
                onClick={() => {
                  const chosen = theme
                  onClose()
                  onOrder(chosen)
                }}
                className="w-full h-10 rounded-xl bg-[#C89B57] hover:bg-[#B88944] text-white grid place-items-center transition cursor-pointer"
              >
                <Heart className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              aria-label="Tutup preview"
              title="Tutup preview"
              onClick={onClose}
              className={`w-full flex items-center ${
                modalSidebarCollapsed
                  ? "justify-center h-10 rounded-xl"
                  : "justify-center gap-1.5 py-2 rounded-xl"
              } bg-[#FAF6F1] hover:bg-red-50 border border-[#E5DDD5] hover:border-red-200 text-[#6B5B4E] hover:text-red-600 text-xs font-semibold transition cursor-pointer`}
            >
              <X className="w-4 h-4" />
              {!modalSidebarCollapsed && <span>Tutup Preview</span>}
            </button>
          </div>
        </aside>
      )}

      {/* Mobile Floating Pill */}
      {isModalPhone && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-[#2C2018]/92 backdrop-blur-md border border-[#C89B57]/35 p-1.5 shadow-xl text-[#FAF6F1] text-xs">
          <button
            type="button"
            onClick={() => {
              const chosen = theme
              onClose()
              onOrder(chosen)
            }}
            className="rounded-full bg-[#C89B57] text-[#2C2018] px-3.5 py-1.5 font-semibold cursor-pointer"
          >
            Pesan Tema Ini
          </button>
          <button
            type="button"
            aria-label="Tutup preview"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-red-500 text-white grid place-items-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Hardware Stage */}
      <div
        ref={modalStageRef}
        className={`flex-1 h-full min-w-0 flex ${
          isModalPhone
            ? "p-0 overflow-hidden bg-[#FAF6F1]"
            : `${modalZoomMode === "actual" ? "overflow-auto" : "overflow-hidden"} p-4 bg-[radial-gradient(ellipse_at_top,_#FFFDF9_0%,_#FAF6F1_48%,_#EFE4D5_100%)]`
        }`}
      >
        <div
          className={`relative shrink-0 animate-modal-pop ${
            isModalPhone ? "w-full h-full" : "m-auto"
          }`}
          style={
            isModalPhone
              ? undefined
              : {
                  width: spec.width * modalScale,
                  height: spec.height * modalScale,
                }
          }
        >
          <div
            className="relative flex flex-col items-center"
            style={
              isModalPhone
                ? { width: "100%", height: "100%" }
                : {
                    width: spec.width,
                    height: spec.height,
                    transform: `scale(${modalScale})`,
                    transformOrigin: "top left",
                  }
            }
          >
            <div
              className={`relative flex-1 min-h-0 flex flex-col transition-all duration-300 ${
                isModalPhone
                  ? "w-full h-full bg-black"
                  : effectiveModalDevice === "mobile"
                    ? "w-full rounded-[50px] p-[3px] bg-gradient-to-b from-[#635e59] via-[#2b2927] to-[#4b4743] shadow-[0_32px_70px_-14px_rgba(44,32,24,0.38)]"
                    : effectiveModalDevice === "tablet"
                      ? "w-full rounded-[32px] p-[3px] bg-gradient-to-b from-[#51555e] via-[#22242a] to-[#3a3d45] shadow-[0_32px_70px_-14px_rgba(44,32,24,0.35)]"
                      : "w-[93%] rounded-t-[20px] p-[2.5px] pb-0 bg-gradient-to-b from-[#626670] via-[#2c2f36] to-[#1c1e24] shadow-[0_24px_60px_-12px_rgba(44,32,24,0.32)]"
              }`}
            >
              <div
                className={`relative w-full h-full flex flex-col ${
                  isModalPhone
                    ? "bg-black"
                    : effectiveModalDevice === "mobile"
                      ? "rounded-[47px] bg-[#08080a] p-[10px]"
                      : effectiveModalDevice === "tablet"
                        ? "rounded-[29px] bg-[#08080a] p-[14px]"
                        : "rounded-t-[18px] bg-[#08080a] p-[10px] pb-[6px]"
                }`}
              >
                <div
                  className={`relative w-full flex-1 min-h-0 overflow-hidden bg-black ${
                    isModalPhone
                      ? ""
                      : effectiveModalDevice === "mobile"
                        ? "rounded-[38px]"
                        : effectiveModalDevice === "tablet"
                          ? "rounded-[18px]"
                          : "rounded-[8px]"
                  }`}
                >
                  {!isModalPhone && effectiveModalDevice === "mobile" && (
                    <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 z-20 w-[100px] h-[25px] rounded-full bg-black" />
                  )}
                  {!isModalPhone && effectiveModalDevice === "desktop" && (
                    <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 z-20 w-[110px] h-[16px] rounded-b-[10px] bg-[#08080a]" />
                  )}
                  <iframe
                    key={`${theme.id}-${appliedGuest}`}
                    src={`${theme.path}?to=${encodeURIComponent(appliedGuest)}`}
                    title={theme.title}
                    onLoad={(e) => {
                      const doc = e.currentTarget.contentDocument
                      if (doc && !doc.getElementById("wv-hide-scrollbar")) {
                        const styleEl = doc.createElement("style")
                        styleEl.id = "wv-hide-scrollbar"
                        styleEl.textContent =
                          "html,body,*{-ms-overflow-style:none!important;scrollbar-width:none!important;}html::-webkit-scrollbar,body::-webkit-scrollbar,*::-webkit-scrollbar{display:none!important;width:0!important;height:0!important;}"
                        doc.head?.appendChild(styleEl)
                      }
                      window.requestAnimationFrame(() => {
                        setModalIframeReady(true)
                      })
                    }}
                    className={`w-full h-full border-0 block transition-opacity duration-500 ${
                      modalIframeReady ? "opacity-100" : "opacity-0"
                    }`}
                  />
                  <InvitationLoader
                    visible={!modalIframeReady}
                    variant="light"
                    eyebrow="Preview Tema"
                    title={theme.title}
                    subtitle="Menyiapkan pratinjau undangan..."
                  />
                  {!isModalPhone &&
                    (effectiveModalDevice === "mobile" ||
                      effectiveModalDevice === "tablet") && (
                      <div
                        className={`pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 z-20 h-[4px] rounded-full bg-white/70 ${
                          effectiveModalDevice === "mobile"
                            ? "w-[120px]"
                            : "w-[144px]"
                        }`}
                      />
                    )}
                </div>
                {!isModalPhone && effectiveModalDevice === "desktop" && (
                  <p className="text-[9px] font-medium uppercase tracking-[0.24em] text-white/30 text-center pt-1.5 pb-0.5 select-none">
                    MacBook Pro
                  </p>
                )}
              </div>
            </div>

            {!isModalPhone && effectiveModalDevice === "desktop" && (
              <div className="w-full flex flex-col items-center shrink-0 pointer-events-none">
                <div className="w-[84%] h-[5px] bg-gradient-to-r from-[#14151a] via-[#2c2f37] to-[#14151a]" />
                <div className="relative w-full h-[16px] rounded-b-[14px] rounded-t-[2px] bg-gradient-to-b from-[#9498a1] via-[#5d616a] to-[#32353c] shadow-[0_24px_48px_-10px_rgba(44,32,24,0.38)] flex justify-center">
                  <div className="w-[120px] h-[5px] rounded-b-full bg-gradient-to-b from-[#2b2d34] to-[#4a4e57]" />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
