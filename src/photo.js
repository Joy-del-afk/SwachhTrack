const MAX_SIDE = 900

/** Shrinks a photo to a small JPEG data URL, because browser storage holds only about 5 MB. Throws a message key. */
export async function readPhoto(file) {
  if (file.size > 15 * 1024 * 1024) throw new Error('errPhotoSize')
  let bitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('errPhotoType')
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.7)
}
