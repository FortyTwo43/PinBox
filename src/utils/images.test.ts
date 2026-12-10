import { describe, expect, it } from 'vitest'
import {
  buildStoragePath,
  extractImageFromClipboard,
  formatBytes,
  MAX_IMAGE_BYTES,
  validateImageFile,
} from './images'

describe('validateImageFile', () => {
  it('accepts supported image formats within the 5 MB limit', () => {
    expect(validateImageFile({ type: 'image/png', size: 250_000 })).toBeNull()
    expect(validateImageFile({ type: 'image/jpeg', size: MAX_IMAGE_BYTES })).toBeNull()
    expect(validateImageFile({ type: 'image/webp', size: 12_000 })).toBeNull()
  })

  it('rejects unsupported formats, empty files, and oversized images', () => {
    expect(validateImageFile({ type: 'application/pdf', size: 1000 })).toMatch(/Formato/)
    expect(validateImageFile({ type: 'image/png', size: 0 })).toMatch(/vacío/)
    expect(validateImageFile({ type: 'image/png', size: MAX_IMAGE_BYTES + 1 })).toMatch(/5 MB/)
  })
})

describe('buildStoragePath', () => {
  it('scopes the file under the user id folder with the right extension', () => {
    expect(buildStoragePath('user-abc', 'image/jpeg', '1234')).toBe('user-abc/1234.jpg')
    expect(buildStoragePath('user-abc', 'image/png', '5678')).toBe('user-abc/5678.png')
  })
})

describe('extractImageFromClipboard', () => {
  it('extracts the first image file from clipboardData items', () => {
    const fakeFile = { name: 'pasted.png', type: 'image/png', size: 1024 } as File
    const mockClipboard = {
      items: [
        { kind: 'string', type: 'text/plain', getAsFile: () => null },
        { kind: 'file', type: 'image/png', getAsFile: () => fakeFile },
      ],
      files: [],
    } as unknown as DataTransfer

    expect(extractImageFromClipboard(mockClipboard)).toBe(fakeFile)
  })

  it('returns null when clipboard has only text', () => {
    const mockClipboard = {
      items: [{ kind: 'string', type: 'text/plain', getAsFile: () => null }],
      files: [],
    } as unknown as DataTransfer

    expect(extractImageFromClipboard(mockClipboard)).toBeNull()
  })
})

describe('formatBytes', () => {
  it('formats byte sizes cleanly', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(45 * 1024)).toBe('45 KB')
    expect(formatBytes(1.5 * 1024 * 1024)).toBe('1.5 MB')
  })
})
