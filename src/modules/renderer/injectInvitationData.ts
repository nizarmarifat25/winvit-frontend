import type { InvitationData, EventItem } from "@/types/winvit"
import { getWishesBySlugApi, createWishApi } from "@/lib/api"
import { buildInstagramSocialUrl, formatInstagramDisplay } from "@/lib/social"
import { getQuotePreset } from "@/data/quotes"

export function formatIndonesianDateParts(dateStr?: string) {
  if (!dateStr) return null
  const d = new Date(`${dateStr}T00:00:00`)
  if (isNaN(d.getTime())) return null

  const dayName = new Intl.DateTimeFormat("id-ID", { weekday: "long" }).format(
    d
  )
  const dayNum = String(d.getDate()).padStart(2, "0")
  const dayNumShort = String(d.getDate())
  const monthName = new Intl.DateTimeFormat("id-ID", { month: "long" }).format(
    d
  )
  const monthNum = String(d.getMonth() + 1).padStart(2, "0")
  const yearNum = String(d.getFullYear())

  return {
    dayName,
    dayNum,
    dayNumShort,
    monthName,
    monthNum,
    yearNum,
    dotDate: `${dayNum}.${monthNum}.${yearNum}`,
    spacedDotDate: `${dayNum} · ${monthNum} · ${yearNum}`,
    fullDateComma: `${dayName}, ${dayNumShort} ${monthName} ${yearNum}`,
    fullDateDot: `${dayName} · ${dayNumShort} ${monthName} ${yearNum}`,
    monthYear: `${monthName} ${yearNum}`,
  }
}

export function injectInvitationIntoIframe(
  iframe: HTMLIFrameElement,
  invitation: InvitationData,
  activeSlug: string,
  onWishesLoaded?: (list: any[]) => void,
  hideScrollbar = false
) {
  const doc = iframe.contentDocument
  const win = iframe.contentWindow as any
  if (!doc || !doc.body) return

  // Hide native scrollbars only in device preview mode
  const existingScrollbarStyle = doc.getElementById("wv-hide-scrollbar")
  if (hideScrollbar) {
    if (!existingScrollbarStyle) {
      const styleEl = doc.createElement("style")
      styleEl.id = "wv-hide-scrollbar"
      styleEl.textContent = `
        html, body, * {
          -ms-overflow-style: none !important;
          scrollbar-width: none !important;
        }
        html::-webkit-scrollbar, body::-webkit-scrollbar, *::-webkit-scrollbar {
          display: none !important;
          width: 0 !important;
          height: 0 !important;
        }
      `
      doc.head?.appendChild(styleEl)
    }
  } else if (existingScrollbarStyle) {
    existingScrollbarStyle.remove()
  }

  const brideFull = invitation.couple.bride.fullName.trim()
  const groomFull = invitation.couple.groom.fullName.trim()
  const brideShort =
    invitation.couple.bride.nickname.trim() || brideFull.split(" ")[0] || ""
  const groomShort =
    invitation.couple.groom.nickname.trim() || groomFull.split(" ")[0] || ""

  const displayBrideFull = brideFull || "Andini Prameswari Putri"
  const displayGroomFull = groomFull || "Rangga Pratama Wijaya"
  const displayBrideShort = brideShort || "Andini"
  const displayGroomShort = groomShort || "Rangga"

  const coupleShort =
    groomShort && brideShort
      ? `${groomShort} & ${brideShort}`
      : groomShort || brideShort
        ? `${groomShort || "Rangga"} & ${brideShort || "Andini"}`
        : "Rangga & Andini"

  const gInit = (groomShort[0] || "R").toUpperCase()
  const bInit = (brideShort[0] || "A").toUpperCase()
  const monogramText = `${gInit}&${bInit}`

  const brideInfoText =
    invitation.couple.bride.info?.trim() ||
    (invitation.couple.bride.fatherName.trim() ||
      invitation.couple.bride.motherName.trim()
      ? `Putri dari ${invitation.couple.bride.fatherName} & ${invitation.couple.bride.motherName}`
      : "Putri pertama dari Bapak Hendra Kusuma & Ibu Ratna Sari")

  const groomInfoText =
    invitation.couple.groom.info?.trim() ||
    (invitation.couple.groom.fatherName.trim() ||
      invitation.couple.groom.motherName.trim()
      ? `Putra dari ${invitation.couple.groom.fatherName} & ${invitation.couple.groom.motherName}`
      : "Putra pertama dari Bapak Suryo Wijaya & Ibu Kartika Dewi")

  // =========================================================================
  // 1. COUPLE NAMES, MONOGRAMS & SPLIT TEXT ACROSS ALL 20 THEMES
  // =========================================================================
  doc.title = `The Wedding of ${coupleShort}`
  if (win?.CONFIG) {
    win.CONFIG.couple = coupleShort
  }

  // Standard name containers across all themes
  doc
    .querySelectorAll(
      ".cover-names, .cover-title, .cv-names, .c-names, .names, .letter b, .footer-names, footer .chip, [data-wv='meta.title']"
    )
    .forEach((el) => {
      if (
        el.querySelector("span") &&
        (el.classList.contains("cover-title") ||
          el.classList.contains("cv-names"))
      ) {
        el.innerHTML = `${displayGroomShort}<span>&amp;</span>${displayBrideShort}`
      } else if (el.querySelector("i") || el.querySelector("em")) {
        const tag = el.querySelector("i") ? "i" : "em"
        el.innerHTML = `${displayGroomShort} <${tag}>&amp;</${tag}> ${displayBrideShort}`
      } else {
        el.textContent = coupleShort
      }
    })

  // Footer eyebrow & label couple name (black-diamond, midnight-celestial, obsidian-smoke, golden-regeria, emerald)
  doc.querySelectorAll("footer .eyebrow, footer .label").forEach((el) => {
    const txt = (el.textContent || "").toLowerCase()
    if (txt.includes("unnamed") || txt.includes("&")) {
      el.textContent = coupleShort
    }
  })

  // Obsidian-smoke [data-split] animated character spans
  doc.querySelectorAll(".nm[data-split], [data-split]").forEach((el) => {
    el.textContent = coupleShort
  })

  // Hero names (.hero-names, .hero-name, header h1, #cover h1)
  doc.querySelectorAll(".hero-names").forEach((hn) => {
    const ems = hn.querySelectorAll("em")
    const spanA = hn.querySelector(".a")
    const spanB = hn.querySelector(".b")
    if (ems.length >= 2) {
      ems[0].textContent = displayGroomShort
      ems[1].textContent = displayBrideShort
    } else if (spanA && spanB) {
      spanA.textContent = displayGroomShort
      spanB.textContent = displayBrideShort
    } else {
      hn.textContent = coupleShort
    }
  })

  const heroNameSpans = doc.querySelectorAll(".hero-name")
  if (heroNameSpans.length >= 2) {
    heroNameSpans[0].textContent = displayGroomShort
    heroNameSpans[1].textContent = displayBrideShort
  }

  // Themes using <h1> inside #cover or .hero (batik, golden-hour, kraton, tideline-bento)
  doc.querySelectorAll("#cover h1, header.hero h1, .hero h1").forEach((h1) => {
    if (h1.classList.contains("hero-names")) return
    if (h1.querySelectorAll(".hero-name").length >= 2) return
    const innerSpan = h1.querySelector("span, em")
    const innerItalic = h1.querySelector("i")
    if (innerItalic) {
      h1.innerHTML = `${displayGroomShort} <i>&amp;</i><br>${displayBrideShort}`
    } else if (innerSpan) {
      h1.innerHTML = `${displayGroomShort}<span>&amp; ${displayBrideShort}</span>`
    } else {
      h1.textContent = coupleShort
    }
  })

  // Golden-hour vertical text & Botanica marquee
  doc.querySelectorAll(".vert").forEach((el) => {
    el.textContent = `THE WEDDING OF ${coupleShort.toUpperCase()}`
  })

  const marqueeEl = doc.getElementById("marquee")
  if (marqueeEl) {
    if (marqueeEl.classList.contains("marquee-track")) {
      const item = `<span>${coupleShort}</span><span>Save The Date</span>`
      marqueeEl.innerHTML = item.repeat(6)
    } else {
      const item = `<span>${coupleShort}</span><span class="dot">✦</span>`
      marqueeEl.innerHTML = item.repeat(8)
    }
  }

  // Monograms (seal, cover-monogram, mono foil, dome-in, SVG seal & data-wreath)
  doc
    .querySelectorAll(
      ".seal span, svg.seal > text, .mono .foil, .cover-monogram span, .dome-in span"
    )
    .forEach((el) => {
      el.textContent = monogramText
    })

  doc.querySelectorAll("[data-wreath]").forEach((svg) => {
    const tspans = svg.querySelectorAll("tspan")
    if (tspans.length >= 3) {
      tspans[0].textContent = gInit
      tspans[2].textContent = bInit
    }
    svg.setAttribute("aria-label", `Monogram ${gInit} & ${bInit}`)
  })

  // =========================================================================
  // 2. COUPLE CARDS (#mempelai) — NAMES, PARENTS INFO & PHOTOS
  // =========================================================================
  let brideCard: Element | null = null
  let groomCard: Element | null = null

  const personCards = doc.querySelectorAll(
    "#mempelai .person, #mempelai .cp, #mempelai .half, #mempelai .p-tile, .mempelai-section .col-md-4, .couple > article, .couple > .person"
  )
  if (personCards.length >= 2) {
    brideCard = personCards[0]
    groomCard = personCards[1]
  } else {
    // Fallback for tideline-bento or other grid layouts using crop1/crop2
    const crop1Img = doc.querySelector('img[src*="crop1.jpeg"]')
    const crop2Img = doc.querySelector('img[src*="crop2.jpeg"]')
    brideCard = crop1Img?.closest(".tile, article, .person, .col-md-4") || null
    groomCard = crop2Img?.closest(".tile, article, .person, .col-md-4") || null
  }

  if (!doc.getElementById("wv-couple-social-style")) {
    const socialStyle = doc.createElement("style")
    socialStyle.id = "wv-couple-social-style"
    socialStyle.textContent = `
      .wv-couple-social-wrap {
        margin-top: 0.75rem;
        display: flex;
        justify-content: center;
      }
      .wv-couple-social {
        display: inline-flex;
        align-items: center;
        gap: 0.38rem;
        padding: 0.36rem 0.88rem;
        border-radius: 999px;
        border: 1px solid currentColor;
        background: rgba(255, 255, 255, 0.14);
        color: inherit;
        text-decoration: none;
        font-size: 0.78rem;
        font-weight: 600;
        letter-spacing: 0.02em;
        opacity: 0.88;
        transition: opacity 0.2s ease, transform 0.2s ease;
      }
      .wv-couple-social:hover {
        opacity: 1;
        transform: translateY(-1px);
      }
      .wv-couple-social svg {
        width: 13px;
        height: 13px;
        flex-shrink: 0;
      }
    `
    doc.head?.appendChild(socialStyle)
  }

  const applyPersonCard = (
    card: Element | null,
    shortName: string,
    fullName: string,
    infoText: string,
    photoUrl: string,
    initialChar: string,
    socialRaw?: string
  ) => {
    if (!card) return
    const nickEl = card.querySelector(".nick, .script")
    const fullEl = card.querySelector(".full")
    const h3El = card.querySelector("h3, .person-name, .couple-name")
    const sealEl = card.querySelector(".seal")

    if (nickEl) nickEl.textContent = shortName
    if (sealEl) sealEl.textContent = initialChar
    if (fullEl) {
      fullEl.textContent = fullName
      if (h3El) h3El.textContent = shortName
    } else if (h3El) {
      h3El.textContent = fullName
    }

    const pEl = card.querySelector("p")
    if (pEl) {
      pEl.textContent = infoText
    }

    const socialUrl = buildInstagramSocialUrl(socialRaw)
    const socialLabel = formatInstagramDisplay(socialRaw)
    const existingSocial = card.querySelector(".wv-couple-social-wrap")
    if (socialUrl && socialLabel) {
      const wrap = existingSocial || doc.createElement("div")
      wrap.className = "wv-couple-social-wrap"
      wrap.innerHTML = ""
      const a = doc.createElement("a")
      a.className = "wv-couple-social"
      a.href = socialUrl
      a.target = "_blank"
      a.rel = "noopener noreferrer"
      a.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg><span></span>`
      const span = a.querySelector("span")
      if (span) span.textContent = socialLabel
      wrap.appendChild(a)
      if (!existingSocial) {
        if (pEl && pEl.parentElement) {
          pEl.insertAdjacentElement("afterend", wrap)
        } else {
          card.appendChild(wrap)
        }
      }
    } else if (existingSocial) {
      existingSocial.remove()
    }

    if (photoUrl) {
      const imgEl = card.querySelector<HTMLImageElement>("img")
      if (imgEl) imgEl.src = photoUrl
      const htmlCard = card as HTMLElement
      if (htmlCard.style.getPropertyValue("--bg")) {
        htmlCard.style.setProperty("--bg", `url('${photoUrl}')`)
      }
      if (
        htmlCard.classList.contains("p-tile") ||
        htmlCard.style.backgroundImage
      ) {
        htmlCard.style.backgroundImage = `url('${photoUrl}')`
      }
    }
  }

  applyPersonCard(
    brideCard,
    displayBrideShort,
    displayBrideFull,
    brideInfoText,
    invitation.couple.bride.photo,
    bInit,
    invitation.couple.bride.socialLink
  )
  applyPersonCard(
    groomCard,
    displayGroomShort,
    displayGroomFull,
    groomInfoText,
    invitation.couple.groom.photo,
    gInit,
    invitation.couple.groom.socialLink
  )

  if (invitation.couple.bride.photo) {
    doc
      .querySelectorAll<HTMLImageElement>('img[src*="crop1.jpeg"]')
      .forEach((img) => {
        img.src = invitation.couple.bride.photo
      })
  }
  if (invitation.couple.groom.photo) {
    doc
      .querySelectorAll<HTMLImageElement>('img[src*="crop2.jpeg"]')
      .forEach((img) => {
        img.src = invitation.couple.groom.photo
      })
  }

  // Footer family info
  doc.querySelectorAll(".footer-family").forEach((famBox) => {
    const p = famBox.querySelector("p")
    const combined = [brideInfoText, groomInfoText].filter(Boolean)
    if (combined.length === 0) {
      ; (famBox as HTMLElement).style.display = "none"
    } else {
      ; (famBox as HTMLElement).style.display = ""
      if (p) p.innerHTML = combined.join("<br>serta<br>")
    }
  })

  // =========================================================================
  // 3. COVER PHOTO, PARALLAX, CLOSING/FOOTER PHOTOS & BACKSOUND MUSIC
  // =========================================================================
  const validCoverPhoto =
    invitation.meta.coverPhoto && invitation.meta.coverPhoto !== "placeholder.png"
      ? invitation.meta.coverPhoto
      : ""
  const validGalleryPhotos = (invitation.media.gallery || []).filter(
    (u) => u && u !== "placeholder.png"
  )
  const primaryPhoto = validCoverPhoto || validGalleryPhotos[0] || ""
  const secondaryPhoto = validGalleryPhotos[0] || validCoverPhoto || ""
  const closingPhoto =
    validGalleryPhotos[validGalleryPhotos.length - 1] || validCoverPhoto || ""

  if (primaryPhoto) {
    doc.documentElement.style.setProperty(
      "--wv-cover-photo",
      `url('${primaryPhoto}')`
    )
    doc
      .querySelectorAll<HTMLImageElement>(
        "#cover img, .hero img, .hero-visual img, .hero-tampah img, .hero-photo img"
      )
      .forEach((img) => {
        img.src = primaryPhoto
      })
    doc
      .querySelectorAll<HTMLElement>(
        "#cover, #cover .bgp, header.hero, .hero .bgp"
      )
      .forEach((el) => {
        if (el.style.getPropertyValue("--bg")) {
          el.style.setProperty("--bg", `url('${primaryPhoto}')`)
        }
        if (el.style.getPropertyValue("--bgi")) {
          el.style.setProperty("--bgi", `url('${primaryPhoto}')`)
        }
      })

    // Themes using CSS background-image directly on .hero-bg, .c-photo, .stadium, and #cover
    doc.querySelectorAll<HTMLElement>(".hero-bg, .c-photo, .stadium").forEach((el) => {
      el.style.backgroundImage = `url('${primaryPhoto}')`
    })
    const coverDiv = doc.getElementById("cover")
    if (
      coverDiv &&
      !coverDiv.querySelector("img") &&
      !coverDiv.style.getPropertyValue("--bg") &&
      !coverDiv.style.getPropertyValue("--bgi")
    ) {
      coverDiv.style.backgroundImage = `radial-gradient(ellipse at center, rgba(7, 26, 21, 0.5) 0%, rgba(7, 26, 21, 0.92) 78%), url('${primaryPhoto}')`
    }

    // Golden-hour & full-scene parallax sections using inline --bg
    const sceneEls = Array.from(
      doc.querySelectorAll<HTMLElement>("section.scene[style*='--bg'], footer.scene[style*='--bg']")
    )
    sceneEls.forEach((el, idx) => {
      if (el.tagName === "FOOTER") {
        el.style.setProperty("--bg", `url('${closingPhoto || primaryPhoto}')`)
      } else {
        const pool = validGalleryPhotos.length > 0 ? validGalleryPhotos : [primaryPhoto]
        el.style.setProperty("--bg", `url('${pool[idx % pool.length]}')`)
      }
    })
  }

  if (secondaryPhoto) {
    doc.documentElement.style.setProperty(
      "--wv-parallax-photo",
      `url('${secondaryPhoto}')`
    )
  }

  if (closingPhoto) {
    doc.documentElement.style.setProperty(
      "--wv-footer-photo",
      `url('${closingPhoto}')`
    )
    // Replace ALL closing/footer portrait images across every theme (excluding Invitaa watermark & decorative assets)
    doc
      .querySelectorAll<HTMLImageElement>("footer img:not(.inv-wm-logo)")
      .forEach((img) => {
        if (img.closest("#invitaa-watermark")) return
        const src = (img.getAttribute("src") || "").toLowerCase()
        if (
          src.includes("bca") ||
          src.includes("/brand/") ||
          src.includes("invitaa") ||
          src.includes("assets/")
        ) {
          return
        }
        img.src = closingPhoto
      })
  }

  if (invitation.meta.audio.url) {
    const audioEl = doc.getElementById("myAudio") as HTMLAudioElement | null
    if (audioEl) {
      audioEl.src = invitation.meta.audio.url
      audioEl.currentTime = 0
    }
    if (win?.CONFIG) win.CONFIG.audioStart = 0
  }

  // =========================================================================
  // 3B. QUOTE PRESET (AYAT / KUTIPAN PEMBUKA) & GREETINGS ACROSS ALL 21 THEMES
  // =========================================================================
  const quotePreset = getQuotePreset(invitation.quotePreset)
  const isIslamicPreset = quotePreset.category === "islam"

  // Hide Islamic Bismillah headers (e.g. melati-prada) for non-Islamic presets
  doc
    .querySelectorAll<HTMLElement>(".cover-bismillah, .hero-bismillah")
    .forEach((el) => {
      el.style.display = isIslamicPreset ? "" : "none"
    })

  const arabicEl = doc.querySelector<HTMLElement>(".arabic, .arabic-text")
  const quoteContainer = (arabicEl?.closest(
    ".ayat-card, .ayat-box, .ayat-wrap, .ayat, .deco-card, .paper-card"
  ) || null) as HTMLElement | null

  let quoteHideTarget: HTMLElement | null = quoteContainer
  if (quoteContainer) {
    const parentTile = quoteContainer.closest<HTMLElement>(".tile.dark")
    const parentSec = quoteContainer.closest<HTMLElement>(
      "section, .section-pad"
    )
    if (parentTile) {
      quoteHideTarget = parentTile
    } else if (
      parentSec &&
      parentSec.id !== "mempelai" &&
      parentSec.id !== "salam" &&
      !parentSec.classList.contains("salam") &&
      !parentSec.querySelector("#mempelai, .salam, .salam-title, .lead")
    ) {
      quoteHideTarget = parentSec
    }
  }

  if (quoteHideTarget) {
    quoteHideTarget.style.display = quotePreset.hidden ? "none" : ""
  }

  if (!quotePreset.hidden && quoteContainer) {
    if (arabicEl) {
      if (quotePreset.arabic) {
        arabicEl.textContent = quotePreset.arabic
        arabicEl.style.display = ""
      } else {
        arabicEl.style.display = "none"
      }
    }

    const batikOrb = quoteContainer.querySelector<HTMLElement>(".orb")
    if (batikOrb) {
      batikOrb.style.display = quotePreset.arabic ? "" : "none"
      const orbNum = batikOrb.querySelector<HTMLElement>("b")
      if (orbNum && quotePreset.arabic) {
        const verseMatch = quotePreset.source.match(/(\d+)\s*$/)
        if (verseMatch) {
          const arabicDigits = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"]
          orbNum.textContent = verseMatch[1].replace(
            /\d/g,
            (d) => arabicDigits[Number(d)]
          )
        }
      }
    }

    const crescentIcon = quoteContainer.querySelector<HTMLElement>(
      ".fa-star-and-crescent, .wv-quote-icon"
    )
    if (crescentIcon) {
      crescentIcon.className = quotePreset.arabic
        ? "fas fa-star-and-crescent wv-quote-icon"
        : "fas fa-heart wv-quote-icon"
    }

    if (
      quoteContainer.classList.contains("ayat") &&
      (batikOrb || quoteContainer.closest(".tile.dark"))
    ) {
      quoteContainer.style.gridTemplateColumns = quotePreset.arabic ? "" : "1fr"
      quoteContainer.style.textAlign = quotePreset.arabic ? "" : "center"
    }

    const quoteTextEl = quoteContainer.querySelector<HTMLElement>(
      ".ayat-quote, .ayat-trans, q, .font-serif-italic"
    )
    if (quoteTextEl) {
      quoteTextEl.textContent =
        quoteTextEl.tagName === "Q"
          ? quotePreset.translation
          : `“${quotePreset.translation}”`
    }

    const sourceEl =
      quoteContainer.querySelector<HTMLElement>(
        '[data-wv-role="quote-source"], .ayat-src, cite'
      ) ||
      Array.from(
        quoteContainer.querySelectorAll<HTMLElement>("p, span, small")
      ).find((el) =>
        /ar-?rum|an-?nisa|dzariyat|matius|pengkhotbah|korintus|kolose|rgveda|atharvaveda|anguttara|sabbe|saint-exup|gibran|janji pernikahan/i.test(
          el.textContent || ""
        )
      )
    if (sourceEl) {
      sourceEl.dataset.wvRole = "quote-source"
      sourceEl.textContent = quotePreset.source
    }
  }

  // Adapt opening/closing greetings & intro sentence for selected quote preset
  // IMPORTANT: skip container elements (like <section class="section salam">)
  // so only leaf greeting text nodes are replaced.
  doc
    .querySelectorAll<HTMLElement>(
      ".salam, .salam-title, .wassalam, .footer-wassalam, footer .script, section.salam em, #salam em"
    )
    .forEach((el) => {
      if (el.tagName === "SECTION" || el.children.length > 0) return
      const txt = (el.textContent || "").trim()
      if (/^wassalam/i.test(txt) || el.dataset.wvRole === "closing-salam") {
        el.dataset.wvRole = "closing-salam"
        el.textContent = quotePreset.closingGreeting
      } else if (/^assalam/i.test(txt) || el.dataset.wvRole === "opening-salam") {
        el.dataset.wvRole = "opening-salam"
        el.textContent = quotePreset.openingGreeting
      }
    })

  doc.querySelectorAll<HTMLElement>("p").forEach((p) => {
    const txt = (p.textContent || "").trim()
    if (
      p.dataset.wvRole === "couple-intro" ||
      /dengan memohon rahmat dan ridho allah swt/i.test(txt)
    ) {
      p.dataset.wvRole = "couple-intro"
      p.textContent = quotePreset.introText
    }
  })

  // =========================================================================
  // 4. EVENTS (#acara), DATES, ADDRESS, GOOGLE MAPS, CALENDAR & COUNTDOWN
  // =========================================================================
  const rawEvents: EventItem[] =
    invitation.eventList && invitation.eventList.length > 0
      ? invitation.eventList
      : [
        {
          name: invitation.events.akad.title || "Akad Nikah",
          date: invitation.events.akad.date,
          startTime: invitation.events.akad.startTime,
          endTime: invitation.events.akad.endTime,
          locationName: invitation.events.akad.locationName || "",
          locationAddress: invitation.events.akad.address,
          locationUrl: invitation.events.akad.mapsUrl,
          sortOrder: 1,
        },
        {
          name: invitation.events.resepsi.title || "Resepsi",
          date: invitation.events.resepsi.date,
          startTime: invitation.events.resepsi.startTime,
          endTime: invitation.events.resepsi.endTime,
          locationName: invitation.events.resepsi.locationName || "",
          locationAddress: invitation.events.resepsi.address,
          locationUrl: invitation.events.resepsi.mapsUrl,
          sortOrder: 2,
        },
      ]

  const filledEvents = rawEvents.filter(
    (ev) =>
      ev.date ||
      ev.locationName.trim() ||
      ev.locationAddress.trim() ||
      ev.name.trim()
  )
  const primaryEvent =
    filledEvents.find((ev) => ev.date || ev.locationAddress.trim()) ||
    filledEvents[0]
  const dateParts = formatIndonesianDateParts(primaryEvent?.date)

  // Always update or clear hardcoded "14 / Minggu / Juni 2026" date widgets
  const setDateWidgetText = (selector: string, text: string) => {
    doc.querySelectorAll(selector).forEach((el) => {
      el.textContent = text
    })
  }

  setDateWidgetText(
    ".date-big, .stub-date, .bigday, .bigd b, .big-date b, .dateb b, .tgl b, .dateline b, .plaque b, .sun b, .acara-side .big-date, .hero-date strong, .hero-date .d-mid, .stadium .badge b, #acara .big",
    dateParts ? dateParts.dayNum : "--"
  )

  // Emerald .hero-date .d-side (left: dayName, right: MM · YYYY)
  const heroDateSides = doc.querySelectorAll(".hero-date .d-side")
  if (heroDateSides.length >= 1) {
    heroDateSides[0].textContent = dateParts ? dateParts.dayName : "Tanggal"
  }
  if (heroDateSides.length >= 2) {
    heroDateSides[1].textContent = dateParts
      ? `${dateParts.monthNum} · ${dateParts.yearNum}`
      : "-- · ----"
  }

  // Botanica .hero-date (<strong>14</strong><span>Juni 2026<br>Minggu</span>) & .ticket-stub
  doc.querySelectorAll(".hero-date").forEach((hd) => {
    const strongEl = hd.querySelector("strong")
    const spans = hd.querySelectorAll(":scope > span")
    if (strongEl && spans.length === 1) {
      spans[0].innerHTML = dateParts
        ? `${dateParts.monthYear}<br>${dateParts.dayName}`
        : "Belum Diatur"
    } else if (
      !strongEl &&
      !hd.querySelector(".d-mid") &&
      !hd.querySelector("b") &&
      hd.querySelector("small")
    ) {
      // Kraton: <div class="hero-date">Tanggal belum diatur<small>Minggu Pahing</small></div>
      hd.innerHTML = dateParts
        ? `${dateParts.dayNumShort} ${dateParts.monthYear}<small>${dateParts.dayName}</small>`
        : "Tanggal belum diatur"
    }
  })

  setDateWidgetText(".stub-day", dateParts ? dateParts.dayName : "Tanggal")
  setDateWidgetText(".stub-month", dateParts ? dateParts.monthName : "")
  setDateWidgetText(".stub-year", dateParts ? dateParts.yearNum : "")

  // Sketchbook Doodle stacked heart date (DD / MM / YY)
  setDateWidgetText(".doodle-date-d", dateParts ? dateParts.dayNum : "--")
  setDateWidgetText(".doodle-date-m", dateParts ? dateParts.monthNum : "--")
  setDateWidgetText(
    ".doodle-date-y",
    dateParts ? dateParts.yearNum.slice(-2) : "--"
  )

  // Pantai-frangipani .invite .big & .invite .day
  setDateWidgetText(
    ".invite .big",
    dateParts ? `${dateParts.dayNumShort} ${dateParts.monthYear}` : "Tanggal belum diatur"
  )
  setDateWidgetText(".invite .day", dateParts ? dateParts.dayName : "")

  // Emerald .event-date-block (.day-name, .big, .month-year)
  setDateWidgetText(
    ".event-date-block .day-name",
    dateParts ? dateParts.dayName : "Tanggal"
  )
  setDateWidgetText(
    ".event-date-block .month-year",
    dateParts ? dateParts.monthYear : "Belum Diatur"
  )

  doc
    .querySelectorAll(
      ".bigd, .big-date, .dateb, .tgl, .dateline, .plaque, .sun, #acara .date, #acara .bento > .tile.dark"
    )
    .forEach((box) => {
      const smalls = box.querySelectorAll("small, span")
      if (smalls.length >= 2) {
        smalls[0].textContent = dateParts ? dateParts.dayName : "Tanggal"
        smalls[1].textContent = dateParts ? dateParts.monthYear : "Segera Hadir"
        if (box.classList.contains("tgl") && smalls.length >= 3) {
          smalls[2].textContent = ""
        }
      }
    })

  setDateWidgetText(
    ".date-meta, #acara .mo",
    dateParts ? `${dateParts.dayName} · ${dateParts.monthYear}` : ""
  )
  setDateWidgetText(
    ".hero .date, .hero .chip, #acara .section-head .sub, .acara-bg .section-sub, .pink-scallop-date, .cover-date-line",
    dateParts ? dateParts.fullDateComma : ""
  )
  setDateWidgetText(
    ".hero-date b",
    dateParts ? dateParts.dotDate : "--.--.----"
  )
  const heroDateFirstSpan = doc.querySelector(".hero-date > span:first-child")
  if (heroDateFirstSpan && !heroDateFirstSpan.classList.contains("sep")) {
    heroDateFirstSpan.textContent = dateParts ? dateParts.dayName : ""
  }
  doc.querySelectorAll(".stadium .badge span").forEach((el) => {
    el.textContent = dateParts ? dateParts.monthYear : ""
  })
  doc.querySelectorAll(".acara-side .m").forEach((el) => {
    el.innerHTML = dateParts
      ? `${dateParts.dayName},<br>${dateParts.monthName} <i>${dateParts.yearNum}</i>`
      : ""
  })
  setDateWidgetText(
    ".footer-date, .letter small:last-child",
    dateParts ? dateParts.spacedDotDate : ""
  )
  setDateWidgetText(
    ".footer-sign",
    dateParts
      ? `${coupleShort.toUpperCase()} · ${dateParts.spacedDotDate}`
      : coupleShort.toUpperCase()
  )
  doc.querySelectorAll("textPath").forEach((tp) => {
    tp.textContent = dateParts
      ? `save the date • ${dateParts.dotDate} •`
      : `save the date • ${coupleShort} •`
  })

  // Update Hero pills (golden-hour)
  const heroPills = doc.querySelectorAll(".hero .pill")
  if (heroPills.length >= 1) {
    heroPills[0].textContent = dateParts ? dateParts.fullDateComma : ""
  }
  if (heroPills.length >= 2) {
    heroPills[1].textContent =
      primaryEvent?.locationName || primaryEvent?.locationAddress || ""
  }
  // Update Hero top location (ungu-senja)
  const heroTopSpans = doc.querySelectorAll(".hero-top span")
  if (heroTopSpans.length >= 2) {
    heroTopSpans[1].textContent =
      primaryEvent?.locationName || primaryEvent?.locationAddress || ""
  }

  // Update Address across ALL 20 themes
  const fullLocation = [
    primaryEvent?.locationName?.trim(),
    primaryEvent?.locationAddress?.trim(),
  ]
    .filter(Boolean)
    .join(" — ")

  const addrParagraphs = new Set<Element>()
  doc
    .querySelectorAll(
      ".addr p, p.addr, .ticket-addr p, .date-loc p, .venue p, .acara-card p, .event-address p, .loc p, .address p"
    )
    .forEach((p) => addrParagraphs.add(p))

  // Also catch any <p> inside #acara that has the default address placeholder
  doc.querySelectorAll("#acara p, .acara-bg p").forEach((p) => {
    const txt = (p.textContent || "").toLowerCase()
    if (
      txt.includes("lokasi acara belum diisi") ||
      txt.includes("lokasi belum diisi") ||
      txt.includes("jl. braga heritage no. 88")
    ) {
      addrParagraphs.add(p)
    }
  })

  addrParagraphs.forEach((p) => {
    const icon = p.querySelector(":scope > i")
    const locText = fullLocation || "Jl. Braga Heritage No. 88, Bandung, Jawa Barat"
    if (icon) {
      p.innerHTML = ""
      p.appendChild(icon)
      p.appendChild(doc.createTextNode(` ${locText}`))
    } else {
      p.textContent = locText
    }
  })

  // Update Maps URL
  const mapsUrl = primaryEvent?.locationUrl?.trim()
  doc
    .querySelectorAll<HTMLAnchorElement>(
      '#btn-maps, a[href*="maps.app.goo.gl"], a[href*="maps.google"]'
    )
    .forEach((a) => {
      if (mapsUrl) {
        a.href = mapsUrl
        a.style.display = ""
      } else {
        a.href = "#acara"
      }
    })

  // Update Event Items across ALL 21 themes
  const eventsToRender = filledEvents.length > 0 ? filledEvents : []
  const eventCardSelectors = [
    "#acara .event-times > div",
    "#acara .event-item",
    "#acara .event-card",
    "#acara .acara-top > .lontar",
    "#acara .evi > .step",
    "#acara .ev-row > .ev",
    "#acara .bento > .tile",
    "#acara .ev2 > div",
    "#acara .ev3 > .ec",
    "#acara .ev > .ec",
    "#acara .tl > div",
    "#acara .ticket-row > div",
  ]
  for (const sel of eventCardSelectors) {
    const rawCards = Array.from(doc.querySelectorAll(sel))
    const cards = rawCards.filter((card) => {
      if (sel === "#acara .ev3 > .ec") {
        return !card.querySelector("#btn-maps, .fa-map-marker-alt")
      }
      if (sel === "#acara .bento > .tile") {
        return Boolean(card.querySelector(".time"))
      }
      return true
    })

    if (cards.length > 0) {
      const parent = cards[0].parentElement
      if (!parent) break
      if (sel === "#acara .event-times > div" && eventsToRender.length === 1) {
        ; (parent as HTMLElement).style.gridTemplateColumns = "1fr"
      } else if (sel === "#acara .event-times > div") {
        ; (parent as HTMLElement).style.gridTemplateColumns = ""
      }
      if (sel === "#acara .ev-row > .ev") {
        ; (parent as HTMLElement).style.gridTemplateColumns =
          eventsToRender.length === 1
            ? "1fr"
            : eventsToRender.length === 2
              ? ""
              : `repeat(${eventsToRender.length}, 1fr)`
      }

      const templateCard = cards[0].cloneNode(true) as HTMLElement
      // Anchor element to insert cloned event cards before (preserving Lokasi / address / actions)
      const lastCard = cards[cards.length - 1]
      const anchorEl =
        lastCard.nextElementSibling ||
        parent.querySelector(".event-actions, p.addr, #btn-maps")

      // Remove old event cards and divider <hr>
      cards.forEach((c) => c.remove())
      parent.querySelectorAll(":scope > hr").forEach((hr) => hr.remove())

      eventsToRender.forEach((ev, idx) => {
        const needsHr =
          idx > 0 &&
          (sel.includes(".ev2") ||
            (sel === "#acara .ev-row > .ev" && eventsToRender.length === 2))
        if (needsHr) {
          const hr = doc.createElement("hr")
          if (anchorEl && anchorEl.parentElement === parent) {
            parent.insertBefore(hr, anchorEl)
          } else {
            parent.appendChild(hr)
          }
        }
        const clone = templateCard.cloneNode(true) as HTMLElement
        clone.classList.add("in", "aos-animate")
        const titleEl =
          clone.querySelector("h4, h3") || clone.querySelector("strong, b")
        if (titleEl) titleEl.textContent = ev.name || `Acara ${idx + 1}`

        const timeText = ev.startTime
          ? `${ev.startTime} WIB${ev.endTime ? ` — ${ev.endTime} WIB` : " — Selesai"}`
          : "-"
        const rangeSuffix = ev.startTime
          ? `WIB${ev.endTime ? ` — ${ev.endTime} WIB` : " — Selesai"}`
          : ""

        if (clone.classList.contains("lontar")) {
          // Kraton: <h4>Title</h4><div class="jw">...</div><b>08.00</b><span>WIB — Selesai</span>
          const bEl = clone.querySelector("b")
          const spanEl = clone.querySelector("span")
          if (bEl) bEl.textContent = ev.startTime || "-"
          if (spanEl) spanEl.textContent = rangeSuffix
        } else if (clone.querySelector(".time") && clone.querySelector("small")) {
          // Batik (.ec) & Tideline-Bento (.tile): <div class="time">08.00</div><small>WIB</small>
          const bigTimeEl = clone.querySelector(".time")
          const smallEl = clone.querySelector("small")
          if (bigTimeEl) bigTimeEl.textContent = ev.startTime || "-"
          if (smallEl) smallEl.textContent = rangeSuffix
        } else {
          const timeEl = clone.querySelector(
            ".t, .time, .event-time, span:not(.corner)"
          )
          if (timeEl) timeEl.textContent = timeText
        }

        const evDateParts = formatIndonesianDateParts(ev.date)
        const dayEl = clone.querySelector(".event-day")
        if (dayEl) {
          dayEl.textContent = evDateParts ? evDateParts.fullDateDot : ""
        }

        const venueEl = clone.querySelector(".event-venue")
        if (venueEl) {
          venueEl.textContent = ev.locationName || ev.name || "Grand Ballroom The Hermitage"
        }
        const addrEl = clone.querySelector(".event-addr")
        if (addrEl) {
          addrEl.textContent =
            ev.locationAddress || ev.locationName || "Jl. Braga Heritage No. 88, Bandung, Jawa Barat"
        }
        const evMapLink = clone.querySelector<HTMLAnchorElement>(
          'a[href*="maps.google"], a[href*="maps.app.goo.gl"], a[href="#acara"]'
        )
        if (evMapLink) {
          if (ev.locationUrl?.trim()) {
            evMapLink.href = ev.locationUrl.trim()
            evMapLink.style.display = ""
          } else if (mapsUrl) {
            evMapLink.href = mapsUrl
          }
        }

        if (anchorEl && anchorEl.parentElement === parent) {
          parent.insertBefore(clone, anchorEl)
        } else {
          parent.appendChild(clone)
        }
      })
      break
    }
  }

  // Update classic-rose combined .acara-card times
  const acaraTimes = doc.querySelectorAll(".acara-card .acara-time")
  if (acaraTimes.length > 0 && eventsToRender.length > 0) {
    const parent = acaraTimes[0].parentElement
    if (parent) {
      const tpl = acaraTimes[0].cloneNode(true) as HTMLElement
      acaraTimes.forEach((el) => el.remove())
      eventsToRender.forEach((ev) => {
        const clone = tpl.cloneNode(true) as HTMLElement
        clone.textContent = `${ev.name} · ${ev.startTime || ""}${ev.endTime ? ` — ${ev.endTime}` : ""
          }`
        parent.appendChild(clone)
      })
    }
  }

  // Clear ALL hardcoded June 14, 2026 countdown intervals and replace with real date
  if (win) {
    const sentinel = win.setInterval(() => { }, 999999)
    for (let id = 1; id <= sentinel; id++) {
      win.clearInterval(id)
    }

    const dEl = doc.getElementById("cd-days")
    const hEl = doc.getElementById("cd-hours")
    const mEl = doc.getElementById("cd-min")
    const sEl = doc.getElementById("cd-sec")

    if (primaryEvent?.date) {
      const startIso = `${primaryEvent.date}T${primaryEvent.startTime && primaryEvent.startTime.length >= 5
        ? primaryEvent.startTime.slice(0, 5)
        : "09:00"
        }:00+07:00`
      const endIso = `${primaryEvent.date}T${primaryEvent.endTime && primaryEvent.endTime.length >= 5
        ? primaryEvent.endTime.slice(0, 5)
        : "14:00"
        }:00+07:00`

      if (win.CONFIG) {
        win.CONFIG.eventStart = startIso
        win.CONFIG.eventEnd = endIso
        if (fullLocation) win.CONFIG.location = fullLocation
      }

      // Update Google Calendar anchor links
      const fmtCal = (iso: string) =>
        new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")
      const calUrl =
        "https://calendar.google.com/calendar/render?action=TEMPLATE" +
        "&text=" +
        encodeURIComponent(`Pernikahan ${coupleShort}`) +
        "&dates=" +
        `${fmtCal(startIso)}/${fmtCal(endIso)}` +
        "&location=" +
        encodeURIComponent(fullLocation || "")
        ;["btn-calendar", "btn-calendar-cd", "btn-calendar-hero"].forEach(
          (id) => {
            const a = doc.getElementById(id) as HTMLAnchorElement | null
            if (a) a.href = calUrl
          }
        )

      // Override saveCal (.ics download)
      win.saveCal = () => {
        const dtStart = primaryEvent.date.replace(/-/g, "") + "T080000"
        const dtEnd = primaryEvent.date.replace(/-/g, "") + "T140000"
        const ics = [
          "BEGIN:VCALENDAR",
          "VERSION:2.0",
          "PRODID:-//Invitaa//ID",
          "BEGIN:VEVENT",
          `UID:${activeSlug}@invitaa`,
          `DTSTART;TZID=Asia/Jakarta:${dtStart}`,
          `DTEND;TZID=Asia/Jakarta:${dtEnd}`,
          `SUMMARY:Pernikahan ${coupleShort}`,
          `LOCATION:${fullLocation.replace(/,/g, "\\,")}`,
          "END:VEVENT",
          "END:VCALENDAR",
        ].join("\r\n")
        const blobUrl = URL.createObjectURL(
          new Blob([ics], { type: "text/calendar" })
        )
        const a = doc.createElement("a")
        a.href = blobUrl
        a.download = `pernikahan-${activeSlug}.ics`
        doc.body.appendChild(a)
        a.click()
        a.remove()
        URL.revokeObjectURL(blobUrl)
        if (typeof win.showToast === "function") {
          win.showToast("Acara disimpan ke kalender")
        }
      }

      const targetMs = new Date(startIso).getTime()
      if (!isNaN(targetMs) && dEl && hEl && mEl && sEl) {
        const tickReal = () => {
          const diff = Math.max(0, targetMs - Date.now())
          const pad = (n: number) => String(n).padStart(2, "0")
          dEl.textContent = pad(Math.floor(diff / 86400000))
          hEl.textContent = pad(Math.floor((diff % 86400000) / 3600000))
          mEl.textContent = pad(Math.floor((diff % 3600000) / 60000))
          sEl.textContent = pad(Math.floor((diff % 60000) / 1000))
        }
        tickReal()
        win.setInterval(tickReal, 1000)
      }
    } else if (dEl && hEl && mEl && sEl) {
      dEl.textContent = "00"
      hEl.textContent = "00"
      mEl.textContent = "00"
      sEl.textContent = "00"
    }
  }

  // =========================================================================
  // 5. LOVE STORY (#story / .timeline) — ALL 20 THEMES + HIDE WHEN EMPTY
  // =========================================================================
  const storySection = (doc.getElementById("story") ||
    doc.querySelector(".timeline")?.closest("section, .section-pad")) as
    | HTMLElement
    | null

  if (storySection) {
    if (!invitation.stories || invitation.stories.length === 0) {
      storySection.style.display = "none"
    } else {
      storySection.style.display = ""

      // Special case: golden-hour uses .steps buttons + .panel panels
      const stepsWrap = storySection.querySelector(".steps")
      const panels = storySection.querySelectorAll(".panel")
      if (stepsWrap && panels.length > 0) {
        const panelParent = panels[0].parentElement
        const panelTpl = panels[0].cloneNode(true) as HTMLElement
        stepsWrap.innerHTML = ""
        panels.forEach((p) => p.remove())

        invitation.stories.forEach((st, idx) => {
          const btn = doc.createElement("button")
          if (idx === 0) btn.className = "on"
          btn.textContent = st.title || `Bab ${idx + 1}`
          btn.onclick = () => {
            stepsWrap
              .querySelectorAll("button")
              .forEach((b, i) => b.classList.toggle("on", i === idx))
            panelParent
              ?.querySelectorAll(".panel")
              .forEach((p, i) => p.classList.toggle("on", i === idx))
          }
          stepsWrap.appendChild(btn)

          const clone = panelTpl.cloneNode(true) as HTMLElement
          clone.classList.toggle("on", idx === 0)
          const nEl = clone.querySelector(".n")
          if (nEl) nEl.textContent = String(idx + 1).padStart(2, "0")
          const hEl = clone.querySelector<HTMLElement>("h4, h3")
          const panelBadgeText = (st.badge || "").trim()
          const existingPanelBadge = clone.querySelector<HTMLElement>("small, .wv-story-badge")
          if (existingPanelBadge) {
            existingPanelBadge.textContent = panelBadgeText
            existingPanelBadge.style.display = panelBadgeText ? "" : "none"
          } else if (panelBadgeText && hEl && hEl.parentElement) {
            const b = doc.createElement("small")
            b.className = "wv-story-badge"
            b.textContent = panelBadgeText
            b.style.cssText =
              "display:block;font-size:0.72rem;letter-spacing:0.18em;text-transform:uppercase;opacity:0.78;margin-bottom:0.35rem;font-weight:600;"
            hEl.parentElement.insertBefore(b, hEl)
          }
          if (hEl) hEl.textContent = st.title
          const pEl = clone.querySelector("p")
          if (pEl) pEl.textContent = st.content
          panelParent?.appendChild(clone)
        })
      } else {
        // Universal item selector across all remaining 19 themes
        const itemSel =
          ".story-item, .s-item, .chapter, .lembar, .timeline-item, .ai, .ti, .tile.st"
        const items = storySection.querySelectorAll(itemSel)
        if (items.length > 0) {
          const firstItem = items[0] as HTMLElement
          const container = firstItem.parentElement
          if (container) {
            const templateItem = firstItem.cloneNode(true) as HTMLElement
            items.forEach((it) => it.remove())

            invitation.stories.forEach((st, idx) => {
              const clone = templateItem.cloneNode(true) as HTMLElement
              clone.classList.add("in", "aos-animate") // ensure reveal-visible if IntersectionObserver/AOS missed it
              if (clone.classList.contains("ai")) {
                clone.classList.toggle("on", idx === 0)
                clone.onclick = () => {
                  container
                    .querySelectorAll(".ai")
                    .forEach((a, i) => a.classList.toggle("on", i === idx))
                }
              }

              const numEl = clone.querySelector(
                ".story-node, .chapter-no, .chapter-num, .lembar-no, .story-step, .n, .no"
              )
              if (numEl) {
                numEl.textContent = String(idx + 1).padStart(2, "0")
              }

              const titleEl = clone.querySelector<HTMLElement>("h4, h3")
              if (titleEl) titleEl.textContent = st.title

              const badgeText = (st.badge || "").trim()
              const badgeEl = clone.querySelector<HTMLElement>(
                "small, .year, .story-date, .eyebrow, .pola .script, .wv-story-badge"
              )
              if (badgeEl) {
                if (badgeText) {
                  badgeEl.textContent = badgeText
                  badgeEl.style.display = ""
                } else {
                  badgeEl.style.display = "none"
                }
              } else if (badgeText && titleEl && titleEl.parentElement) {
                const newBadge = doc.createElement("small")
                newBadge.className = "wv-story-badge"
                newBadge.textContent = badgeText
                newBadge.style.cssText =
                  "display:block;font-size:0.7rem;letter-spacing:0.18em;text-transform:uppercase;opacity:0.76;margin-bottom:0.35rem;font-weight:600;line-height:1.35;"
                titleEl.parentElement.insertBefore(newBadge, titleEl)
              }

              const contentEl = clone.querySelector("p")
              if (contentEl) contentEl.textContent = st.content

              const existingImg = clone.querySelector<HTMLImageElement>("img")
              if (st.photo && st.photo !== "placeholder.png") {
                if (existingImg) {
                  existingImg.src = st.photo
                  existingImg.alt = st.title
                } else {
                  const imgEl = doc.createElement("img")
                  imgEl.src = st.photo
                  imgEl.alt = st.title
                  imgEl.style.cssText =
                    "width:100%;max-height:220px;object-fit:cover;border-radius:12px;margin-top:12px;"
                  const target =
                    clone.querySelector(".story-card, .s-card, .chapter-body") ||
                    clone
                  target.appendChild(imgEl)
                }
              } else if (existingImg) {
                const imgWrap = existingImg.closest(
                  ".chapter-img, .ch-img, .pola"
                )
                if (imgWrap) (imgWrap as HTMLElement).style.display = "none"
                else existingImg.style.display = "none"
              }

              container.appendChild(clone)
            })
          }
        }
      }
    }
  }

  // =========================================================================
  // 6. GALLERY (#galeri / #gallery / #carousel) — HIDE WHEN EMPTY
  // =========================================================================
  const gallerySection = (doc.getElementById("galeri") ||
    doc.querySelector(".gallery-section")) as HTMLElement | null

  if (gallerySection) {
    const galleryUrls = (invitation.media.gallery || []).filter(
      (u) => u && u !== "placeholder.png"
    )

    if (galleryUrls.length === 0) {
      gallerySection.style.display = "none"
    } else {
      gallerySection.style.display = ""
      if (win?.CONFIG) win.CONFIG.gallery = galleryUrls

      // Hook lightbox to real galleryUrls
      let customLbIdx = 0
      const lbEl = doc.getElementById("lb-backdrop")
      const lbImg = doc.getElementById("lb-img") as HTMLImageElement | null
      const lbCounter = doc.getElementById("lb-counter")

      const showCustomLb = (i: number) => {
        customLbIdx = ((i % galleryUrls.length) + galleryUrls.length) % galleryUrls.length
        if (lbImg) {
          lbImg.src = galleryUrls[customLbIdx]
          lbImg.style.opacity = "1"
        }
        if (lbCounter) {
          lbCounter.textContent = `${String(customLbIdx + 1).padStart(2, "0")} / ${String(galleryUrls.length).padStart(2, "0")}`
        }
        if (lbEl) {
          lbEl.classList.add("active")
          doc.body.style.overflow = "hidden"
        }
      }

      if (win) {
        win.openLb = showCustomLb
        win.lbNav = (dir: number) => showCustomLb(customLbIdx + dir)
      }

      const carouselEl = doc.getElementById("carousel")
      const galleryEl = doc.getElementById("gallery")
      const masonryEl = doc.querySelector(".gallery-masonry")

      if (carouselEl) {
        carouselEl.innerHTML = ""
        galleryUrls.forEach((src, i) => {
          const s = doc.createElement("div")
          s.className = "slide"
          s.dataset.i = String(i)
          s.onclick = () => showCustomLb(i)
          s.innerHTML = `<img src="${src}" alt="Galeri ${i + 1}" loading="lazy" draggable="false"><span>${String(i + 1).padStart(2, "0")}</span>`
          carouselEl.appendChild(s)
        })
      } else if (galleryEl) {
        const existingItemClass =
          galleryEl.querySelector(".g-item")?.className ||
          galleryEl.querySelector(".g")?.className ||
          "g"
        galleryEl.innerHTML = ""
        galleryUrls.forEach((src, i) => {
          const item = doc.createElement("div")
          item.className = existingItemClass
          item.onclick = () => showCustomLb(i)
          item.innerHTML = `<img src="${src}" alt="Galeri ${i + 1}" loading="lazy">`
          galleryEl.appendChild(item)
        })
      } else if (masonryEl) {
        masonryEl.innerHTML = ""
        galleryUrls.forEach((src, i) => {
          const item = doc.createElement("div")
          item.className = "g-item"
          item.onclick = () => showCustomLb(i)
          item.innerHTML = `<img src="${src}" alt="Galeri ${i + 1}" loading="lazy">`
          masonryEl.appendChild(item)
        })
      }
    }
  }

  // =========================================================================
  // 7. GIFTS / AMPLOP DIGITAL (#gift) — ALL 20 THEMES + HIDE WHEN EMPTY
  // =========================================================================
  const giftSection = (doc.getElementById("gift") ||
    doc.querySelector(".gift-card")?.closest("section, .section-pad")) as
    | HTMLElement
    | null

  if (giftSection) {
    const accounts = (invitation.gifts.bankAccounts || []).filter(
      (a) => a.bankName.trim() || a.accountNumber.trim()
    )

    if (accounts.length === 0) {
      giftSection.style.display = "none"
    } else {
      giftSection.style.display = ""
      const cardSel = ".gift-card, .bcard, .gc, .gifts .card, .card"
      const giftCards = giftSection.querySelectorAll(cardSel)

      if (giftCards.length > 0) {
        const firstCard = giftCards[0] as HTMLElement
        const isColWrapped =
          firstCard.parentElement?.className.includes("col-") ?? false
        const unitTemplate = (
          isColWrapped ? firstCard.parentElement! : firstCard
        ).cloneNode(true) as HTMLElement
        const container = isColWrapped
          ? firstCard.parentElement!.parentElement
          : firstCard.parentElement

        // Update tideline-bento tabs if present
        const tabsWrap = giftSection.querySelector(".tabs")
        if (tabsWrap) tabsWrap.innerHTML = ""

        if (container) {
          giftCards.forEach((c) => {
            if (isColWrapped && c.parentElement) c.parentElement.remove()
            else c.remove()
          })

          accounts.forEach((acc, idx) => {
            if (tabsWrap) {
              const tBtn = doc.createElement("button")
              if (idx === 0) tBtn.className = "on"
              tBtn.textContent = acc.bankName || `Rekening ${idx + 1}`
              tBtn.onclick = () => {
                tabsWrap
                  .querySelectorAll("button")
                  .forEach((b, i) => b.classList.toggle("on", i === idx))
                container
                  .querySelectorAll(".card")
                  .forEach((c, i) => c.classList.toggle("on", i === idx))
              }
              tabsWrap.appendChild(tBtn)
            }

            const clone = unitTemplate.cloneNode(true) as HTMLElement
            clone.classList.add("in", "aos-animate")
            const cardEl = isColWrapped
              ? (clone.querySelector(".gift-card") as HTMLElement) || clone
              : clone

            if (tabsWrap) {
              cardEl.classList.toggle("on", idx === 0)
            }

            const bankTextEl = cardEl.querySelector<HTMLElement>(".gift-bank")
            if (bankTextEl && acc.bankName) {
              bankTextEl.textContent = acc.bankName
            }

            const bankImg = cardEl.querySelector<HTMLImageElement>("img")
            if (bankImg && acc.bankName) {
              const bankBadge = doc.createElement("span")
              bankBadge.style.cssText =
                "font-weight:700;font-size:1rem;letter-spacing:0.1em;text-transform:uppercase;"
              bankBadge.textContent = acc.bankName
              bankImg.replaceWith(bankBadge)
            }

            const numEl = cardEl.querySelector(".gift-number, .c-no")
            if (numEl) numEl.textContent = acc.accountNumber

            const ownerEl = cardEl.querySelector(
              ".gift-bot b, .gift-bottom b, .c-bot b, .gift-owner, p"
            )
            if (ownerEl) {
              ownerEl.textContent = ownerEl.classList.contains("gift-owner")
                ? `a.n. ${acc.accountHolder}`
                : acc.accountHolder
            }

            const copyBtn = cardEl.querySelector<HTMLButtonElement>(
              'button[onclick*="copyText"], button'
            )
            if (copyBtn) {
              copyBtn.setAttribute(
                "onclick",
                `copyText('${acc.accountNumber.replace(/\s+/g, "")}', this)`
              )
            }

            container.appendChild(clone)
          })
        }
      }
    }
  }

  // =========================================================================
  // 7B. FAQ / INFORMASI TAMBAHAN (#faq / .faq-section / .faq-list) — ALL 24 THEMES + HIDE WHEN EMPTY
  // =========================================================================
  const faqSection: HTMLElement | null =
    doc.getElementById("faq") ||
    doc.querySelector<HTMLElement>(".faq-section") ||
    (doc.querySelector<HTMLElement>(".faq-list")?.closest("section") as HTMLElement | null)

  if (faqSection) {
    const visibleFaqs = (invitation.faqs || [])
      .filter(
        (f) =>
          (f.question?.trim() || f.answer?.trim()) && f.isPublished !== false
      )
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))

    if (visibleFaqs.length === 0) {
      faqSection.style.display = "none"
    } else {
      faqSection.style.display = ""

      const faqItems = Array.from(
        faqSection.querySelectorAll<HTMLElement>(".faq-item")
      )
      const detailsEls = Array.from(
        faqSection.querySelectorAll<HTMLElement>("details")
      )

      if (faqItems.length > 0) {
        const template = faqItems[0]
        const listParent = template.parentElement
        if (listParent) {
          faqItems.forEach((el) => el.remove())
          visibleFaqs.forEach((fq, idx) => {
            const clone = template.cloneNode(true) as HTMLElement
            clone.classList.remove("open", "active")
            if (clone.classList.contains("rv")) {
              clone.classList.add("in", "show", "visible")
            }

            const qBtn = clone.querySelector<HTMLElement>(".faq-q")
            if (qBtn) {
              qBtn.id = `faq-${idx + 1}`
              const textSpan = qBtn.querySelector<HTMLElement>(
                "span:not(.faq-icon)"
              )
              if (textSpan) {
                textSpan.textContent = fq.question || ""
              } else {
                const icon = qBtn.querySelector<HTMLElement>(
                  ".faq-icon, i, svg"
                )
                qBtn.textContent = fq.question || ""
                if (icon) qBtn.appendChild(icon)
              }
            }

            const aEl = clone.querySelector<HTMLElement>(".faq-a")
            if (aEl) {
              const aP = aEl.querySelector<HTMLElement>("p")
              if (aP) {
                aP.textContent = fq.answer || ""
              } else {
                aEl.textContent = fq.answer || ""
              }
            }

            listParent.appendChild(clone)
          })
        }
      } else if (detailsEls.length > 0) {
        const firstDetails = detailsEls[0]
        const detailsParent = firstDetails.parentElement
        const isTileWrapped = Boolean(
          detailsParent &&
            detailsParent !== faqSection &&
            detailsParent.parentElement &&
            (detailsParent.classList.contains("tile") ||
              detailsParent.parentElement.hasAttribute("data-wv-faq-wrapped") ||
              (detailsEls.length > 1 &&
                detailsEls[0].parentElement !== detailsEls[1].parentElement))
        )

        if (isTileWrapped && detailsParent && detailsParent.parentElement) {
          const listParent = detailsParent.parentElement
          listParent.setAttribute("data-wv-faq-wrapped", "1")
          const tileTemplate = detailsParent
          const allTiles = detailsEls
            .map((d) => d.parentElement)
            .filter((el): el is HTMLElement =>
              Boolean(el && el.parentElement === listParent)
            )
          allTiles.forEach((el) => el.remove())

          visibleFaqs.forEach((fq, idx) => {
            const tileClone = tileTemplate.cloneNode(true) as HTMLElement
            if (tileClone.classList.contains("rv")) {
              tileClone.classList.add("in", "show", "visible")
            }
            const dEl = tileClone.querySelector<HTMLElement>("details")
            if (dEl) {
              dEl.removeAttribute("open")
              const sumEl = dEl.querySelector<HTMLElement>("summary")
              if (sumEl) {
                sumEl.id = `faq-${idx + 1}`
                sumEl.textContent = fq.question || ""
              }
              const pEl = dEl.querySelector<HTMLElement>("p")
              if (pEl) {
                pEl.textContent = fq.answer || ""
              }
            }
            listParent.appendChild(tileClone)
          })
        } else if (detailsParent) {
          detailsEls.forEach((el) => el.remove())
          visibleFaqs.forEach((fq, idx) => {
            const clone = firstDetails.cloneNode(true) as HTMLElement
            clone.removeAttribute("open")
            if (clone.id) clone.id = `faq-${idx + 1}`
            const sumEl = clone.querySelector<HTMLElement>("summary")
            if (sumEl) {
              if (sumEl.id || !clone.id) sumEl.id = `faq-${idx + 1}`
              sumEl.textContent = fq.question || ""
            }
            const pEl = clone.querySelector<HTMLElement>("p")
            if (pEl) {
              pEl.textContent = fq.answer || ""
            }
            detailsParent.appendChild(clone)
          })
        }
      }
    }
  }

  // =========================================================================
  // 8. HOOK UP BUILT-IN #ucapan TO BACKEND WISHES API (WITH MANDATORY ATTENDANCE_STATUS)
  // =========================================================================
  if (!doc.getElementById("wv-wishes-simple-style")) {
    const wishStyle = doc.createElement("style")
    wishStyle.id = "wv-wishes-simple-style"
    wishStyle.textContent = `
      #uc-attend,
      #uc-pax,
      label[for="uc-attend"],
      label[for="uc-pax"],
      .attend-opts,
      #ucapan .stats,
      #ucapan-list .wish-attend,
      #ucapan-list .uc-attend,
      #ucapan-list .tag {
        display: none !important;
      }
      #ucapan .compose .two {
        grid-template-columns: 1fr !important;
      }
      .wv-attend-box {
        margin: 0.25rem 0 0.75rem;
        text-align: left;
      }
      .wv-attend-label {
        display: block;
        font-size: 0.75rem;
        font-weight: 600;
        opacity: 0.82;
        margin-bottom: 0.4rem;
      }
      .wv-attend-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 0.5rem;
      }
      .wv-attend-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 0.4rem;
        padding: 0.62rem 0.75rem;
        border-radius: 12px;
        border: 1.5px solid rgba(148, 128, 108, 0.38);
        background: rgba(255, 255, 255, 0.88);
        color: #2C2018;
        font-family: inherit;
        font-size: 0.8rem;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.18s ease;
      }
      .wv-attend-btn:hover {
        border-color: #C89B57;
      }
      .wv-attend-btn.is-active[data-status="attending"] {
        background: #ecfdf5;
        border-color: #10b981;
        color: #065f46;
        box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.18);
      }
      .wv-attend-btn.is-active[data-status="not_attending"] {
        background: #fff1f2;
        border-color: #f43f5e;
        color: #9f1239;
        box-shadow: 0 0 0 2px rgba(244, 63, 94, 0.16);
      }
      .wv-attend-box.is-error .wv-attend-btn {
        border-color: #ef4444;
      }
      .wv-rsvp-summary {
        display: flex;
        flex-wrap: wrap;
        gap: 0.45rem;
        margin-bottom: 0.75rem;
      }
      .wv-rsvp-pill {
        display: inline-flex;
        align-items: center;
        gap: 0.3rem;
        padding: 0.24rem 0.65rem;
        border-radius: 999px;
        font-size: 0.72rem;
        font-weight: 700;
      }
      .wv-rsvp-pill.attending {
        background: rgba(16, 185, 129, 0.14);
        color: #047857;
        border: 1px solid rgba(16, 185, 129, 0.35);
      }
      .wv-rsvp-pill.not-attending {
        background: rgba(244, 63, 94, 0.12);
        color: #be123c;
        border: 1px solid rgba(244, 63, 94, 0.32);
      }
      .wv-wish-badge {
        display: inline-flex;
        align-items: center;
        margin-left: 0.45rem;
        padding: 0.14rem 0.5rem;
        border-radius: 999px;
        font-size: 0.68rem;
        font-weight: 700;
        letter-spacing: 0.02em;
        vertical-align: middle;
      }
      .wv-wish-badge.attending {
        background: rgba(16, 185, 129, 0.15);
        color: #047857;
        border: 1px solid rgba(16, 185, 129, 0.32);
      }
      .wv-wish-badge.not-attending {
        background: rgba(244, 63, 94, 0.12);
        color: #be123c;
        border: 1px solid rgba(244, 63, 94, 0.28);
      }
    `
    doc.head?.appendChild(wishStyle)
  }

  // Hide legacy "Jumlah Tamu" / old 3-option labels inside #ucapan
  const ucapanSection = doc.getElementById("ucapan")
  if (ucapanSection) {
    ucapanSection
      .querySelectorAll<HTMLElement>(".field-label, label, span")
      .forEach((el) => {
        if (el.closest("#wv-attendance-picker")) return
        const txt = (el.textContent || "").trim().toLowerCase()
        if (txt === "kehadiran" || txt.startsWith("jumlah tamu")) {
          el.style.display = "none"
        }
      })
  }

  // Inject mandatory 2-option attendance picker right after #uc-name
  const ucNameInput = doc.getElementById("uc-name") as HTMLInputElement | null
  if (ucNameInput && !doc.getElementById("wv-attendance-picker")) {
    const picker = doc.createElement("div")
    picker.id = "wv-attendance-picker"
    picker.className = "wv-attend-box"
    picker.innerHTML = `
      <span class="wv-attend-label">Konfirmasi Kehadiran <span style="color:#ef4444;">*</span></span>
      <input type="hidden" id="wv-attend-value" value="" />
      <div class="wv-attend-grid" role="radiogroup" aria-label="Konfirmasi Kehadiran">
        <button type="button" class="wv-attend-btn" data-status="attending" aria-pressed="false">&#10003; Hadir</button>
        <button type="button" class="wv-attend-btn" data-status="not_attending" aria-pressed="false">&#10005; Tidak Hadir</button>
      </div>
    `
    const anchor = ucNameInput.closest(".field, .form-group") || ucNameInput
    anchor.insertAdjacentElement("afterend", picker)

    const hiddenVal = picker.querySelector("#wv-attend-value") as HTMLInputElement | null
    const buttons = picker.querySelectorAll<HTMLButtonElement>(".wv-attend-btn")
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const status = btn.getAttribute("data-status") || ""
        if (hiddenVal) hiddenVal.value = status
        picker.classList.remove("is-error")
        buttons.forEach((b) => {
          const active = b === btn
          b.classList.toggle("is-active", active)
          b.setAttribute("aria-pressed", active ? "true" : "false")
        })
      })
    })
  }

  // Pre-fill default wish sender name (#uc-name) from guest parameter (?to=...) across ALL themes
  let defaultGuestWishName = ""
  try {
    const rawTo =
      new URLSearchParams(win?.location?.search || "").get("to") ||
      new URLSearchParams(window.location.search).get("to") ||
      ""
    const cleanedTo = rawTo.trim()
    const lowerTo = cleanedTo.toLowerCase()
    const isGenericPlaceholder =
      !cleanedTo ||
      lowerTo === "bapak / ibu / saudara/i" ||
      lowerTo === "bapak/ibu/saudara/i" ||
      lowerTo === "tamu undangan"
    if (!isGenericPlaceholder) {
      defaultGuestWishName = cleanedTo
    }
  } catch {
    // ignore URL parse error
  }

  if (ucNameInput && defaultGuestWishName && !ucNameInput.value.trim()) {
    ucNameInput.value = defaultGuestWishName
  }

  if (win) {
    if (!win.__origRenderUcapan && typeof win.renderUcapan === "function") {
      win.__origRenderUcapan = win.renderUcapan
      // Block any late-resolving stray fetch from the theme's old demo API
      win.renderUcapan = (data: any, fromBackend?: boolean) => {
        if (!fromBackend) return
        win.__origRenderUcapan(data)
      }
    }

    const decorateWishesAttendance = (list: any[]) => {
      const listEl = doc.getElementById("ucapan-list")
      if (!listEl) return

      const attendingCount = list.filter(
        (w) => w?.attendance_status === "attending"
      ).length
      const notAttendingCount = list.filter(
        (w) => w?.attendance_status === "not_attending"
      ).length

      let summaryEl = doc.getElementById("wv-rsvp-summary")
      if (attendingCount > 0 || notAttendingCount > 0) {
        if (!summaryEl) {
          summaryEl = doc.createElement("div")
          summaryEl.id = "wv-rsvp-summary"
          summaryEl.className = "wv-rsvp-summary"
          listEl.insertAdjacentElement("beforebegin", summaryEl)
        }
        summaryEl.innerHTML = `
          <span class="wv-rsvp-pill attending">&#10003; ${attendingCount} Hadir</span>
          <span class="wv-rsvp-pill not-attending">&#10005; ${notAttendingCount} Tidak Hadir</span>
        `
      } else if (summaryEl) {
        summaryEl.remove()
      }

      const itemNodes = Array.from(listEl.children).filter(
        (child) => !child.id.includes("uc-empty") && !child.classList.contains("ucapan-empty")
      )
      itemNodes.forEach((node, idx) => {
        const status = list[idx]?.attendance_status
        if (status !== "attending" && status !== "not_attending") return
        if (node.querySelector(".wv-wish-badge")) return

        const badge = doc.createElement("span")
        badge.className = `wv-wish-badge ${
          status === "attending" ? "attending" : "not-attending"
        }`
        badge.textContent = status === "attending" ? "Hadir" : "Tidak Hadir"

        const nameHost =
          node.querySelector(
            ".uc-name, .wish-name, .ucapan-name, strong, h4, h5, b"
          ) || node.firstElementChild
        if (nameHost) {
          nameHost.appendChild(badge)
        }
      })
    }

    const syncWishesToIframe = async () => {
      try {
        const res: any = await getWishesBySlugApi(activeSlug)
        const list = Array.isArray(res)
          ? res
          : res?.items || res?.wishes || res?.data || []
        if (Array.isArray(list)) {
          onWishesLoaded?.(list)
          if (typeof win.__origRenderUcapan === "function") {
            win.__origRenderUcapan(
              list.map((w: any) => ({
                nama: w.guest_name || "Tamu",
                kehadiran:
                  w.attendance_status === "not_attending"
                    ? "tidak"
                    : w.attendance_status === "attending"
                      ? "hadir"
                      : "",
                pesan: w.message || "",
              }))
            )
            decorateWishesAttendance(list)
          }
        }
      } catch {
        if (typeof win.__origRenderUcapan === "function") {
          win.__origRenderUcapan([])
        }
      }
    }

    win.fetchUcapan = syncWishesToIframe
    syncWishesToIframe()

    win.kirimUcapan = async () => {
      const nameInput = doc.getElementById(
        "uc-name"
      ) as HTMLInputElement | null
      const msgInput = doc.getElementById(
        "uc-msg"
      ) as HTMLTextAreaElement | null
      const attendHidden = doc.getElementById(
        "wv-attend-value"
      ) as HTMLInputElement | null
      const attendPicker = doc.getElementById("wv-attendance-picker")

      const guestNameVal = nameInput?.value?.trim() || ""
      const msgVal = msgInput?.value?.trim() || ""
      const rawAttend = attendHidden?.value?.trim() || ""
      const attendanceStatus =
        rawAttend === "attending" || rawAttend === "not_attending"
          ? rawAttend
          : null

      if (!guestNameVal || !msgVal) {
        if (typeof win.showToast === "function") {
          win.showToast("Mohon lengkapi nama dan ucapan")
        }
        return
      }

      if (!attendanceStatus) {
        attendPicker?.classList.add("is-error")
        if (typeof win.showToast === "function") {
          win.showToast("Mohon pilih konfirmasi kehadiran terlebih dahulu")
        }
        return
      }

      const btn = doc.getElementById("btn-kirim") as HTMLButtonElement | null
      if (btn) btn.disabled = true

      try {
        await createWishApi({
          slug: activeSlug,
          guest_name: guestNameVal,
          message: msgVal,
          attendance_status: attendanceStatus,
        })

        if (nameInput) nameInput.value = defaultGuestWishName
        if (msgInput) msgInput.value = ""
        if (attendHidden) attendHidden.value = ""
        attendPicker?.classList.remove("is-error")
        attendPicker
          ?.querySelectorAll<HTMLButtonElement>(".wv-attend-btn")
          .forEach((b) => {
            b.classList.remove("is-active")
            b.setAttribute("aria-pressed", "false")
          })

        await syncWishesToIframe()
        if (typeof win.showToast === "function") {
          win.showToast("Terima kasih atas ucapan & doanya")
        }
      } catch (err: any) {
        if (typeof win.showToast === "function") {
          win.showToast(err?.message || "Gagal mengirim ucapan")
        }
      } finally {
        if (btn) btn.disabled = false
      }
    }
  }

  // =========================================================================
  // 9. FINAL SWEEPING PLACEHOLDER REPLACEMENT (DUMMY / DEFAULT STRINGS)
  // =========================================================================
  const replacements: Array<[RegExp, string]> = [
    [/Unnamed\s*&\s*Unnamed/gi, coupleShort],
    [/Rangga\s*&\s*Andini/gi, coupleShort],
    [/Unnamed\s*\(Mempelai Wanita\)/gi, displayBrideFull],
    [/Andini Prameswari Putri/gi, displayBrideFull],
    [/Unnamed\s*\(Mempelai Pria\)/gi, displayGroomFull],
    [/Rangga Pratama Wijaya/gi, displayGroomFull],
    [/Info orang tua mempelai wanita belum diisi/gi, brideInfoText],
    [/Putri pertama dari Bapak Hendra Kusuma\s*&\s*Ibu Ratna Sari/gi, brideInfoText],
    [/Info orang tua mempelai pria belum diisi/gi, groomInfoText],
    [/Putra pertama dari Bapak Suryo Wijaya\s*&\s*Ibu Kartika Dewi/gi, groomInfoText],
    [/Lokasi acara belum diisi/gi, fullLocation || "Jl. Braga Heritage No. 88, Bandung, Jawa Barat"],
    [/Lokasi belum diisi/gi, primaryEvent?.locationName || "Grand Ballroom The Hermitage"],
    [
      /Tanggal acara belum diatur/gi,
      dateParts ? dateParts.fullDateComma : "Sabtu, 19 Juni 2027",
    ],
    [
      /Tanggal belum diatur/gi,
      dateParts ? `${dateParts.dayNumShort} ${dateParts.monthYear}` : "19 Juni 2027",
    ],
    [/--\.--\.----/g, dateParts ? dateParts.dotDate : "19.06.2027"],
    [/--\s*·\s*--\s*·\s*----/g, dateParts ? dateParts.spacedDotDate : "19 · 06 · 2027"],
  ]

  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT)
  const textNodes: Text[] = []
  let node = walker.nextNode()
  while (node) {
    const tag = node.parentElement?.tagName
    if (tag !== "SCRIPT" && tag !== "STYLE") {
      textNodes.push(node as Text)
    }
    node = walker.nextNode()
  }

  textNodes.forEach((tNode) => {
    let val = tNode.nodeValue || ""
    let changed = false
    for (const [regex, rep] of replacements) {
      if (regex.test(val)) {
        val = val.replace(regex, rep)
        changed = true
      }
    }
    if (changed) {
      tNode.nodeValue = val
    }
  })

  // Refresh AOS in iframe so dynamically cloned elements reveal cleanly
  if (typeof win?.AOS?.refreshHard === "function") {
    win.AOS.refreshHard()
  } else if (typeof win?.AOS?.refresh === "function") {
    win.AOS.refresh()
  }
}
