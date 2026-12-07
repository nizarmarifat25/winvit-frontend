import type { Dispatch, SetStateAction, ChangeEventHandler, ChangeEvent } from "react"
import type { InvitationData, ThemeCategory } from "@/types/winvit"
import type { SlugAvailabilityState } from "@/hooks/useSlugAvailability"

export type DetailSubTab =
  | "couple"
  | "events"
  | "story"
  | "media"
  | "gift"
  | "faq"

export type ThemeCategoryFilter = "all" | ThemeCategory

export interface CustomerEditorStepProps {
  detailTab: DetailSubTab
  draft: InvitationData
  setDraft: Dispatch<SetStateAction<InvitationData>>
  isLocked: boolean
  isWithoutPhoto?: boolean
  slugAvailability?: SlugAvailabilityState
  handleBridePhotoUpload: ChangeEventHandler<HTMLInputElement>
  handleGroomPhotoUpload: ChangeEventHandler<HTMLInputElement>
  handleCoverPhotoUpload: ChangeEventHandler<HTMLInputElement>
  handleMusicUpload: ChangeEventHandler<HTMLInputElement>
  handleGalleryPhotosUpload: ChangeEventHandler<HTMLInputElement>
  handleStoryPhotoUpload: (index: number, event: ChangeEvent<HTMLInputElement>) => void
  uploadingField: string | null
}
