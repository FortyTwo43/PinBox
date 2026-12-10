import { describe, expect, it } from 'vitest'
import type { Category, Item } from '../types/database'
import { applyCategoryRealtimeEvent, applyItemRealtimeEvent } from './realtime'

const catGeneral: Category = {
  id: 'cat-1',
  user_id: 'user-1',
  name: 'General',
  color: '#3b82f6',
  created_at: '2026-12-10T10:00:00.000Z',
}

const catBank: Category = {
  id: 'cat-2',
  user_id: 'user-1',
  name: 'Datos Bancarios',
  color: '#d95d39',
  created_at: '2026-12-10T10:05:00.000Z',
}

const itemOlder: Item = {
  id: 'item-1',
  user_id: 'user-1',
  category_id: 'cat-1',
  content: 'CLABE 123',
  image_path: null,
  is_pinned: false,
  created_at: '2026-12-10T10:00:00.000Z',
}

const itemNewer: Item = {
  id: 'item-2',
  user_id: 'user-1',
  category_id: 'cat-1',
  content: 'https://supabase.com',
  image_path: null,
  is_pinned: false,
  created_at: '2026-12-10T11:00:00.000Z',
}

describe('applyCategoryRealtimeEvent', () => {
  it('inserts a new category and avoids duplicates on repeated INSERT', () => {
    const afterInsert = applyCategoryRealtimeEvent([catGeneral], {
      eventType: 'INSERT',
      newRow: catBank,
      oldRow: null,
    })
    expect(afterInsert).toHaveLength(2)

    const afterDuplicate = applyCategoryRealtimeEvent(afterInsert, {
      eventType: 'INSERT',
      newRow: catBank,
      oldRow: null,
    })
    expect(afterDuplicate).toHaveLength(2)
  })

  it('updates and deletes categories by id', () => {
    const renamed = { ...catBank, name: 'Bancos' }
    const afterUpdate = applyCategoryRealtimeEvent([catGeneral, catBank], {
      eventType: 'UPDATE',
      newRow: renamed,
      oldRow: catBank,
    })
    expect(afterUpdate.find((c) => c.id === 'cat-2')?.name).toBe('Bancos')

    const afterDelete = applyCategoryRealtimeEvent(afterUpdate, {
      eventType: 'DELETE',
      newRow: null,
      oldRow: { id: 'cat-2' },
    })
    expect(afterDelete.map((c) => c.id)).toEqual(['cat-1'])
  })
})

describe('applyItemRealtimeEvent', () => {
  it('deduplicates INSERT, re-sorts on pin UPDATE, and removes on DELETE', () => {
    const afterInsert = applyItemRealtimeEvent([itemOlder], {
      eventType: 'INSERT',
      newRow: itemNewer,
      oldRow: null,
    })
    expect(afterInsert.map((i) => i.id)).toEqual(['item-2', 'item-1'])

    const afterDup = applyItemRealtimeEvent(afterInsert, {
      eventType: 'INSERT',
      newRow: itemNewer,
      oldRow: null,
    })
    expect(afterDup).toHaveLength(2)

    const pinnedOlder: Item = { ...itemOlder, is_pinned: true }
    const afterPinUpdate = applyItemRealtimeEvent(afterDup, {
      eventType: 'UPDATE',
      newRow: pinnedOlder,
      oldRow: itemOlder,
    })
    expect(afterPinUpdate.map((i) => i.id)).toEqual(['item-1', 'item-2'])

    const afterDelete = applyItemRealtimeEvent(afterPinUpdate, {
      eventType: 'DELETE',
      newRow: null,
      oldRow: { id: 'item-1' },
    })
    expect(afterDelete.map((i) => i.id)).toEqual(['item-2'])
  })
})
