import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, LogOut, Plus } from 'lucide-react'
import { BrandMark } from '../components/BrandMark'
import { CategoryDrawer } from '../components/CategoryDrawer'
import { NewCategoryModal } from '../components/NewCategoryModal'
import { QuickCaptureBar } from '../components/QuickCaptureBar'
import { StickyCategoryCard } from '../components/StickyCategoryCard'
import { DEFAULT_CATEGORY_COLOR } from '../constants/colors'
import { useAuth } from '../context/AuthContext'
import { removeNoteImages, uploadNoteImage } from '../lib/storage'
import { supabase } from '../lib/supabase'
import type { Category, Item } from '../types/database'
import { extractImageFromClipboard } from '../utils/images'
import { sortItems } from '../utils/items'
import { applyCategoryRealtimeEvent, applyItemRealtimeEvent } from '../utils/realtime'

export function BoardPage() {
  const { user, signOut } = useAuth()

  const [categories, setCategories] = useState<Category[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null)
  const [showNewCategory, setShowNewCategory] = useState(false)
  const [realtimeConnected, setRealtimeConnected] = useState(false)
  const [quickCapturePastedFile, setQuickCapturePastedFile] = useState<File | null>(null)
  const [drawerPastedFile, setDrawerPastedFile] = useState<File | null>(null)

  const loadBoard = useCallback(async () => {
    if (!user) return
    setLoading(true)
    setError(null)

    const [catRes, itemRes] = await Promise.all([
      supabase.from('categories').select('*').order('created_at', { ascending: true }),
      supabase
        .from('items')
        .select('*')
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false }),
    ])

    if (catRes.error || itemRes.error) {
      setError('No pudimos cargar tu pizarrón. Intenta recargar la página.')
      setLoading(false)
      return
    }

    let loadedCategories = catRes.data ?? []

    // Garantizar que el usuario siempre tenga la categoría base "General" en su primer ingreso
    if (loadedCategories.length === 0) {
      const { data: createdGeneral } = await supabase
        .from('categories')
        .insert({
          user_id: user.id,
          name: 'General',
          color: DEFAULT_CATEGORY_COLOR,
        })
        .select()
        .single()

      if (createdGeneral) {
        loadedCategories = [createdGeneral]
      }
    }

    setCategories(loadedCategories)
    setItems(sortItems(itemRes.data ?? []))
    setLoading(false)
  }, [user])

  useEffect(() => {
    void loadBoard()
  }, [loadBoard])

  // Atajo global Ctrl+V en cualquier parte del pizarrón para pegar imágenes al instante
  useEffect(() => {
    function handleWindowPaste(event: globalThis.ClipboardEvent) {
      if (showNewCategory) return
      const file = extractImageFromClipboard(event.clipboardData)
      if (!file) return

      event.preventDefault()
      if (selectedCategoryId) {
        setDrawerPastedFile(file)
      } else {
        setQuickCapturePastedFile(file)
      }
    }

    window.addEventListener('paste', handleWindowPaste)
    return () => window.removeEventListener('paste', handleWindowPaste)
  }, [selectedCategoryId, showNewCategory])

  // Suscripción en tiempo real a cambios en categories e items
  useEffect(() => {
    if (!user) return

    const channel = supabase
      .channel(`pinbox-board-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'categories',
        },
        (payload) => {
          const eventType = payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE'
          const newRow = (payload.new ?? null) as Partial<Category> | null
          const oldRow = (payload.old ?? null) as Partial<Category> | null

          if (newRow?.user_id && newRow.user_id !== user.id) return

          setCategories((prev) =>
            applyCategoryRealtimeEvent(prev, { eventType, newRow, oldRow }),
          )

          if (eventType === 'DELETE' && oldRow?.id) {
            const deletedCategoryId = oldRow.id
            setItems((prev) => prev.filter((item) => item.category_id !== deletedCategoryId))
            setSelectedCategoryId((prev) => (prev === deletedCategoryId ? null : prev))
          }
        },
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'items',
        },
        (payload) => {
          const eventType = payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE'
          const newRow = (payload.new ?? null) as Partial<Item> | null
          const oldRow = (payload.old ?? null) as Partial<Item> | null

          if (newRow?.user_id && newRow.user_id !== user.id) return

          setItems((prev) => applyItemRealtimeEvent(prev, { eventType, newRow, oldRow }))
        },
      )
      .subscribe((status) => {
        setRealtimeConnected(status === 'SUBSCRIBED')
      })

    return () => {
      setRealtimeConnected(false)
      void supabase.removeChannel(channel)
    }
  }, [user])

  const itemsByCategory = useMemo(() => {
    const map = new Map<string, Item[]>()
    for (const item of items) {
      const list = map.get(item.category_id)
      if (list) {
        list.push(item)
      } else {
        map.set(item.category_id, [item])
      }
    }
    for (const [catId, list] of map.entries()) {
      map.set(catId, sortItems(list))
    }
    return map
  }, [items])

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === selectedCategoryId) ?? null,
    [categories, selectedCategoryId],
  )

  const clearQuickCapturePastedFile = useCallback(() => {
    setQuickCapturePastedFile(null)
  }, [])

  const clearDrawerPastedFile = useCallback(() => {
    setDrawerPastedFile(null)
  }, [])

  async function handleAddItem(
    categoryId: string,
    content: string,
    imageFile?: File | null,
  ): Promise<string | null> {
    if (!user) return 'Sesión no válida.'
    setError(null)

    let uploadedPath: string | null = null
    if (imageFile) {
      const uploadRes = await uploadNoteImage(user.id, imageFile)
      if (uploadRes.error || !uploadRes.path) {
        return uploadRes.error ?? 'No se pudo subir la imagen.'
      }
      uploadedPath = uploadRes.path
    }

    const { data, error: insertError } = await supabase
      .from('items')
      .insert({
        user_id: user.id,
        category_id: categoryId,
        content,
        image_path: uploadedPath,
      })
      .select()
      .single()

    if (insertError || !data) {
      if (uploadedPath) {
        await removeNoteImages([uploadedPath])
      }
      return 'No se pudo guardar la nota. Intenta de nuevo.'
    }

    setItems((prev) => sortItems([data, ...prev.filter((row) => row.id !== data.id)]))
    return null
  }

  async function handleQuickCapture(
    content: string,
    categoryId: string,
    imageFile?: File | null,
  ): Promise<string | null> {
    return handleAddItem(categoryId, content, imageFile)
  }

  async function handleCreateCategory(name: string, color: string): Promise<string | null> {
    if (!user) return 'Sesión no válida.'
    setError(null)

    const { data, error: insertError } = await supabase
      .from('categories')
      .insert({
        user_id: user.id,
        name,
        color,
      })
      .select()
      .single()

    if (insertError || !data) {
      return 'No se pudo crear la categoría. Intenta nuevamente.'
    }

    setCategories((prev) => (prev.some((c) => c.id === data.id) ? prev : [...prev, data]))
    return null
  }

  async function handleTogglePin(item: Item): Promise<void> {
    setError(null)
    const nextPinned = !item.is_pinned

    const { data, error: updateError } = await supabase
      .from('items')
      .update({ is_pinned: nextPinned })
      .eq('id', item.id)
      .select()
      .single()

    if (updateError || !data) {
      setError('No se pudo actualizar el estado fijado.')
      return
    }

    setItems((prev) => sortItems(prev.map((row) => (row.id === item.id ? data : row))))
  }

  async function handleDeleteItem(item: Item): Promise<void> {
    setError(null)
    const { error: deleteError } = await supabase.from('items').delete().eq('id', item.id)

    if (deleteError) {
      setError('No se pudo eliminar la nota.')
      return
    }

    if (item.image_path) {
      await removeNoteImages([item.image_path])
    }

    setItems((prev) => prev.filter((row) => row.id !== item.id))
  }

  async function handleDeleteCategory(categoryId: string): Promise<void> {
    setError(null)
    const imagePathsToRemove = items
      .filter((item) => item.category_id === categoryId && item.image_path)
      .map((item) => item.image_path as string)

    const { error: deleteError } = await supabase
      .from('categories')
      .delete()
      .eq('id', categoryId)

    if (deleteError) {
      setError('No se pudo eliminar la categoría.')
      return
    }

    if (imagePathsToRemove.length > 0) {
      await removeNoteImages(imagePathsToRemove)
    }

    setCategories((prev) => prev.filter((c) => c.id !== categoryId))
    setItems((prev) => prev.filter((item) => item.category_id !== categoryId))
    if (selectedCategoryId === categoryId) {
      setSelectedCategoryId(null)
    }
  }

  return (
    <div className="canvas-dot-grid flex min-h-screen flex-col">
      {/* Header del Pizarrón */}
      <header className="sticky top-0 z-30 border-b border-[#E4E4DE] bg-[#F7F7F5]/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <BrandMark size="sm" />

          <div className="flex items-center gap-3">
            {realtimeConnected && (
              <span
                title="Sincronización en tiempo real activa"
                className="hidden items-center gap-1.5 rounded-full border border-[#E4E4DE] bg-white px-2.5 py-1 font-mono-data text-[11px] font-medium text-[#2f855a] md:inline-flex"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#2f855a]" aria-hidden="true" />
                En vivo
              </span>
            )}
            <span className="hidden font-mono-data text-xs text-[#52525B] sm:inline">
              {user?.email}
            </span>
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DDDCD4] bg-white px-3 py-1.5 text-xs font-semibold text-[#3F3F46] transition-colors hover:border-[#A1A19A] hover:text-[#18181B]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Salir
            </button>
          </div>
        </div>
      </header>

      {/* Barra superior de captura rápida */}
      <QuickCaptureBar
        categories={categories}
        externalImageFile={quickCapturePastedFile}
        onExternalImageConsumed={clearQuickCapturePastedFile}
        onSave={handleQuickCapture}
      />

      {/* Lienzo principal de categorías (Notas pegadas) */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#18181B]">Tu pizarrón</h1>
            <p className="mt-1 text-sm text-[#52525B]">
              Haz clic en cualquier nota pegada para verla, o presiona{' '}
              <span className="font-mono-data text-xs text-[#18181B]">Ctrl+V</span> para pegar una
              imagen al instante.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowNewCategory(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#D4D4CC] bg-white px-3.5 py-2 text-sm font-semibold text-[#18181B] shadow-2xs transition-colors hover:border-[#18181B]"
          >
            <Plus className="h-4 w-4" />
            Nueva categoría
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 flex items-center gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[1, 2, 3].map((skeleton) => (
              <div
                key={skeleton}
                className="h-[178px] animate-pulse rounded-sm border border-[#E5E5DF] bg-white/80"
              />
            ))}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {categories.map((category) => (
              <StickyCategoryCard
                key={category.id}
                category={category}
                items={itemsByCategory.get(category.id) ?? []}
                isActive={selectedCategoryId === category.id}
                onSelect={(cat) => setSelectedCategoryId(cat.id)}
              />
            ))}

            {/* Espacio punteado para pegar una nueva categoría */}
            <button
              type="button"
              onClick={() => setShowNewCategory(true)}
              className="group flex min-h-[178px] cursor-pointer flex-col items-center justify-center gap-2 rounded-sm border-2 border-dashed border-[#D4D4CC] bg-[#FAFAF8]/60 p-6 text-center transition-colors hover:border-[#18181B] hover:bg-white"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D4D4CC] bg-white text-[#52525B] transition-colors group-hover:border-[#18181B] group-hover:text-[#18181B]">
                <Plus className="h-5 w-5" />
              </span>
              <span className="font-display text-sm font-semibold text-[#3F3F46] group-hover:text-[#18181B]">
                Pegar nueva categoría
              </span>
            </button>
          </div>
        )}
      </main>

      {/* Panel lateral deslizable de la categoría seleccionada */}
      <CategoryDrawer
        category={selectedCategory}
        items={selectedCategory ? (itemsByCategory.get(selectedCategory.id) ?? []) : []}
        externalImageFile={drawerPastedFile}
        onExternalImageConsumed={clearDrawerPastedFile}
        onClose={() => setSelectedCategoryId(null)}
        onAddItem={handleAddItem}
        onTogglePin={handleTogglePin}
        onDeleteItem={handleDeleteItem}
        onDeleteCategory={handleDeleteCategory}
      />

      {/* Modal para crear nueva categoría */}
      <NewCategoryModal
        open={showNewCategory}
        onClose={() => setShowNewCategory(false)}
        onCreate={handleCreateCategory}
      />
    </div>
  )
}
