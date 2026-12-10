import { supabase } from './supabase'
import { buildStoragePath, PINBOX_IMAGES_BUCKET, validateImageFile } from '../utils/images'

const signedUrlCache = new Map<string, { url: string; expiresAt: number }>()
const SIGNED_URL_TTL_SECONDS = 3600

export async function uploadNoteImage(
  userId: string,
  file: File,
): Promise<{ path: string | null; error: string | null }> {
  const validationError = validateImageFile(file)
  if (validationError) {
    return { path: null, error: validationError }
  }

  const uniqueId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`

  const storagePath = buildStoragePath(userId, file.type, uniqueId)

  const { error } = await supabase.storage
    .from(PINBOX_IMAGES_BUCKET)
    .upload(storagePath, file, {
      contentType: file.type,
      upsert: false,
    })

  if (error) {
    return { path: null, error: 'No pudimos subir la imagen. Intenta nuevamente.' }
  }

  return { path: storagePath, error: null }
}

export async function getSignedImageUrl(imagePath: string): Promise<string | null> {
  const cached = signedUrlCache.get(imagePath)
  const now = Date.now()
  if (cached && cached.expiresAt > now + 60_000) {
    return cached.url
  }

  const { data, error } = await supabase.storage
    .from(PINBOX_IMAGES_BUCKET)
    .createSignedUrl(imagePath, SIGNED_URL_TTL_SECONDS)

  if (error || !data?.signedUrl) {
    return null
  }

  signedUrlCache.set(imagePath, {
    url: data.signedUrl,
    expiresAt: now + SIGNED_URL_TTL_SECONDS * 1000,
  })
  return data.signedUrl
}

export async function removeNoteImages(paths: string[]): Promise<void> {
  const cleanPaths = paths.filter((p) => Boolean(p))
  if (cleanPaths.length === 0) return

  await supabase.storage.from(PINBOX_IMAGES_BUCKET).remove(cleanPaths)
  for (const path of cleanPaths) {
    signedUrlCache.delete(path)
  }
}
