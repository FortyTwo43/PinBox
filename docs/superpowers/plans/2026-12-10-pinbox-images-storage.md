# PinBox Image Paste & Upload (Supabase Storage) Implementation Plan

**Goal:** Enable users to paste images with `Ctrl+V` (or pick image files) in both the Quick Capture Bar and the Category Drawer, store them securely in a private Supabase Storage bucket (`pinbox-images`), display them with signed URLs and a full-size lightbox, and clean up storage objects on deletion.

**Architecture:**
- **Supabase Storage:** Private bucket `pinbox-images` (5 MB limit, PNG/JPEG/WebP/GIF) with path-scoped RLS policies (`(storage.foldername(name))[1] = (select auth.uid())::text`) for `SELECT`, `INSERT`, `UPDATE`, and `DELETE`.
- **PostgreSQL:** Add nullable `image_path text` column to `public.items` and relax the `content` check constraint so an item is valid when `char_length(trim(content)) > 0 or image_path is not null`.
- **Frontend:**
  - `src/utils/images.ts`: Pure helpers to extract image files from `ClipboardEvent`, validate MIME type & 5 MB size limit, and build safe storage paths (`<userId>/<uuid>.<ext>`), covered by Vitest unit tests.
  - `src/lib/storage.ts`: Upload helper, signed URL fetcher with in-memory cache, and delete helper.
  - `QuickCaptureBar` & `CategoryDrawer`: `Ctrl+V` image paste (plus global board paste routing to open drawer or quick capture bar), `ImagePlus` file picker button, thumbnail preview before saving, and support for image-only or image + caption notes.
  - `ItemRow` & `ImageLightbox`: Render signed image thumbnail inside the item card, zoomable full-size lightbox modal, and clean deletion of both DB row and Storage object.
  - `StickyCategoryCard`: Show a crisp `Image` icon badge in the sticky-note preview when an item includes an image.

---

### Task 1: Supabase Storage Bucket, RLS Policies, and Schema Migration (via MCP)
- Apply migration `add_items_image_storage`:
  - Add `image_path text` to `public.items`.
  - Replace `items_content_check` with `check (char_length(trim(content)) > 0 or image_path is not null)`.
  - Create private bucket `pinbox-images` (`public = false`, `file_size_limit = 5242880`, allowed MIME types `image/png`, `image/jpeg`, `image/webp`, `image/gif`).
  - Add `SELECT`, `INSERT`, `UPDATE`, and `DELETE` RLS policies on `storage.objects` scoped to `bucket_id = 'pinbox-images'` and `(storage.foldername(name))[1] = (select auth.uid())::text`.
- Regenerate `src/types/database.ts` via `generate_typescript_types` and run `get_advisors`.

### Task 2: Image Utilities, Storage Client, and Unit Tests
- Create `src/utils/images.ts` (`MAX_IMAGE_BYTES`, `ALLOWED_IMAGE_TYPES`, `validateImageFile`, `extractImageFromClipboard`, `buildStoragePath`, `formatBytes`).
- Create `src/utils/images.test.ts` testing valid/invalid MIME types, >5 MB rejection, clipboard extraction, and safe path generation.
- Create `src/lib/storage.ts` (`uploadNoteImage`, `getSignedImageUrl`, `removeNoteImage`).

### Task 3: UI — Ctrl+V Paste, File Upload, Previews, Lightbox, and Storage Cleanup
- Update `QuickCaptureBar.tsx` and `CategoryDrawer.tsx` to support `Ctrl+V` image paste, file picker button, image preview strip, and optional text caption.
- Add `ImageLightbox.tsx` and update `ItemRow.tsx` to load signed URLs, render framed previews, and zoom on click.
- Update `StickyCategoryCard.tsx` to show an image icon indicator in previews.
- Update `BoardPage.tsx` to wire image uploads, global `Ctrl+V` routing (to open drawer or quick capture), and Storage object cleanup when deleting an item or a category with image items.

### Task 4: Verification
- Run `npm test` and `npm run build`.
- Run `get_advisors` on Supabase to confirm 0 security issues.
