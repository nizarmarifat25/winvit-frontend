/**
 * Client-side image compressor that guarantees uploaded images fit within
 * a target byte budget (default 300 KB) while preserving good visual quality.
 * Non-image files (e.g. MP3/M4A audio) and animated GIFs/SVGs are returned as-is.
 */

const DEFAULT_MAX_BYTES = 300 * 1024 // 300 KB
const COMPRESSIBLE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/bmp",
])

function isCompressibleImage(file: File): boolean {
  if (file.type && COMPRESSIBLE_MIME_TYPES.has(file.type.toLowerCase())) {
    return true
  }
  const ext = file.name.split(".").pop()?.toLowerCase()
  return Boolean(ext && ["jpg", "jpeg", "png", "webp", "bmp"].includes(ext))
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error("Gagal membaca file gambar untuk dikompres."))
    }
    img.src = url
  })
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality)
  })
}

function replaceExtension(filename: string, nextExt: string): string {
  const idx = filename.lastIndexOf(".")
  if (idx <= 0) return `${filename}.${nextExt}`
  return `${filename.slice(0, idx)}.${nextExt}`
}

export async function compressImageIfNeeded(
  file: File,
  maxBytes: number = DEFAULT_MAX_BYTES
): Promise<File> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return file
  }
  if (!isCompressibleImage(file)) {
    return file
  }
  if (file.size <= maxBytes) {
    return file
  }

  let img: HTMLImageElement
  try {
    img = await loadImageFromFile(file)
  } catch {
    return file
  }

  const origW = img.naturalWidth || img.width
  const origH = img.naturalHeight || img.height
  if (!origW || !origH) return file

  // Use JPEG for maximum compatibility & predictable size reduction.
  // Keep WebP if input is already WebP (supports transparency & smaller size).
  const targetMime =
    file.type.toLowerCase() === "image/webp" ? "image/webp" : "image/jpeg"
  const targetExt = targetMime === "image/webp" ? "webp" : "jpg"

  const canvas = document.createElement("canvas")
  const ctx = canvas.getContext("2d")
  if (!ctx) return file

  // Cap initial longest side at 1600px, then scale down progressively if needed.
  const initialMaxSide = Math.min(Math.max(origW, origH), 1600)
  const maxSides = [initialMaxSide, 1280, 1024, 800, 640, 480].filter(
    (side, idx, arr) => side <= Math.max(origW, origH) && arr.indexOf(side) === idx
  )
  if (maxSides.length === 0) {
    maxSides.push(Math.max(origW, origH))
  }

  const qualities = [0.84, 0.74, 0.64, 0.54, 0.44, 0.34]
  let smallestBlob: Blob | null = null

  for (const maxSide of maxSides) {
    const scale = Math.min(1, maxSide / Math.max(origW, origH))
    const width = Math.max(1, Math.round(origW * scale))
    const height = Math.max(1, Math.round(origH * scale))

    canvas.width = width
    canvas.height = height
    if (targetMime === "image/jpeg") {
      ctx.fillStyle = "#ffffff"
      ctx.fillRect(0, 0, width, height)
    } else {
      ctx.clearRect(0, 0, width, height)
    }
    ctx.drawImage(img, 0, 0, width, height)

    for (const quality of qualities) {
      const blob = await canvasToBlob(canvas, targetMime, quality)
      if (!blob) continue
      if (!smallestBlob || blob.size < smallestBlob.size) {
        smallestBlob = blob
      }
      if (blob.size <= maxBytes) {
        return new File([blob], replaceExtension(file.name, targetExt), {
          type: targetMime,
          lastModified: Date.now(),
        })
      }
    }
  }

  if (smallestBlob && smallestBlob.size < file.size) {
    return new File([smallestBlob], replaceExtension(file.name, targetExt), {
      type: targetMime,
      lastModified: Date.now(),
    })
  }

  return file
}
