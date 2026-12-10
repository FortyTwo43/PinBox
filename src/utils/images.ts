export const PINBOX_IMAGES_BUCKET = 'pinbox-images'
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024 // 5 MB

export const ALLOWED_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
] as const

const MIME_TO_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

export function validateImageFile(file: Pick<File, 'type' | 'size'>): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
    return 'Formato no compatible. Usa PNG, JPG, WebP o GIF.'
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'La imagen supera el límite de 5 MB.'
  }
  if (file.size === 0) {
    return 'El archivo de imagen está vacío.'
  }
  return null
}

export function buildStoragePath(userId: string, mimeType: string, uniqueId: string): string {
  const ext = MIME_TO_EXT[mimeType] ?? 'png'
  return `${userId}/${uniqueId}.${ext}`
}

export function extractImageFromClipboard(
  clipboardData: DataTransfer | null | undefined,
): File | null {
  if (!clipboardData) return null

  const items = clipboardData.items
  if (items) {
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i]
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const file = item.getAsFile()
        if (file) return file
      }
    }
  }

  const files = clipboardData.files
  if (files) {
    for (let i = 0; i < files.length; i += 1) {
      const file = files[i]
      if (file.type.startsWith('image/')) {
        return file
      }
    }
  }

  return null
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
