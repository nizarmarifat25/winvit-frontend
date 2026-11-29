interface BrandLogoProps {
  /**
   * "light": For light ivory/white surfaces (Antique gold emblem + Deep espresso invitaa + Antique gold .id)
   * "dark":  For deep espresso/dark surfaces (Luminous brushed champagne gold lockup)
   * "mark":  Square transparent gold monogram emblem only
   * "icon":  Square deep-espresso rounded badge with gold monogram emblem
   */
  variant?: "light" | "dark" | "mark" | "icon"
  className?: string
  alt?: string
}

const LOGO_SRC: Record<NonNullable<BrandLogoProps["variant"]>, string> = {
  light: "/brand/invitaa-logo-light.png",
  dark: "/brand/invitaa-logo-gold.png",
  mark: "/brand/invitaa-mark-gold.png",
  icon: "/brand/invitaa-icon-512.png",
}

export function BrandLogo({
  variant = "light",
  className = "h-9 w-auto",
  alt = "Invitaa.id",
}: BrandLogoProps) {
  return (
    <img
      src={LOGO_SRC[variant]}
      alt={alt}
      draggable={false}
      className={`select-none object-contain ${className}`}
    />
  )
}
