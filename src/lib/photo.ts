import { photoSchema } from "@/lib/schema/cv"

const MAX_FILE_BYTES = 5 * 1024 * 1024
const SIDE_PX = 320

export type PhotoResult = { ok: true; dataUrl: string } | { ok: false; message: string }

/**
 * Turns a chosen image into the small square JPEG the CV stores. Everything happens in this browser.
 * Re-encoding through a canvas keeps only the pixels, so camera details and GPS location in the
 * original file are dropped (SECURITY.md 2.1).
 * ponytail: centre crop, no crop editor; add one if people's faces end up off-centre.
 */
export async function preparePhoto(file: File): Promise<PhotoResult> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return { ok: false, message: "Choose a JPEG, PNG or WebP image." }
  if (file.size > MAX_FILE_BYTES) return { ok: false, message: "The image is larger than 5 MB. Choose a smaller one." }

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    return { ok: false, message: "The image couldn't be read. Choose a JPEG, PNG or WebP photo." }
  }
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = SIDE_PX
  const ctx = canvas.getContext("2d")
  if (!ctx) return { ok: false, message: "This browser can't resize images. Try another browser." }
  // White behind transparent PNGs, since JPEG has no transparency.
  ctx.fillStyle = "#ffffff"
  ctx.fillRect(0, 0, SIDE_PX, SIDE_PX)
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, SIDE_PX, SIDE_PX)
  bitmap.close()

  const dataUrl = canvas.toDataURL("image/jpeg", 0.85)
  return photoSchema.safeParse(dataUrl).success ? { ok: true, dataUrl } : { ok: false, message: "The image couldn't be saved. Try a different photo." }
}
