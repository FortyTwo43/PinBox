import { describe, expect, it } from 'vitest'
import type { Item } from '../types/database'
import { sortItems } from './items'

function makeItem(overrides: Partial<Item>): Item {
  return {
    id: 'id-1',
    user_id: 'user-1',
    category_id: 'cat-1',
    content: 'Nota',
    image_path: null,
    is_pinned: false,
    created_at: '2026-12-10T10:00:00.000Z',
    ...overrides,
  }
}

describe('sortItems', () => {
  it('places pinned items first and sorts by created_at descending within each group', () => {
    const oldestUnpinned = makeItem({
      id: '1',
      is_pinned: false,
      created_at: '2026-12-10T08:00:00.000Z',
    })
    const newestUnpinned = makeItem({
      id: '2',
      is_pinned: false,
      created_at: '2026-12-10T12:00:00.000Z',
    })
    const olderPinned = makeItem({
      id: '3',
      is_pinned: true,
      created_at: '2026-12-10T09:00:00.000Z',
    })
    const newerPinned = makeItem({
      id: '4',
      is_pinned: true,
      created_at: '2026-12-10T11:00:00.000Z',
    })

    const input = [oldestUnpinned, newestUnpinned, olderPinned, newerPinned]
    const sorted = sortItems(input)

    expect(sorted.map((item) => item.id)).toEqual(['4', '3', '2', '1'])
    // Ensure input array is not mutated
    expect(input.map((item) => item.id)).toEqual(['1', '2', '3', '4'])
  })
})
