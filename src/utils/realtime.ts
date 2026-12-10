import type { Category, Item } from '../types/database'
import { sortItems } from './items'

export interface RealtimeChange<T> {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE'
  newRow: Partial<T> | null
  oldRow: Partial<T> | null
}

export function applyCategoryRealtimeEvent(
  current: Category[],
  change: RealtimeChange<Category>,
): Category[] {
  if (change.eventType === 'INSERT' && change.newRow?.id) {
    const incoming = change.newRow as Category
    if (current.some((cat) => cat.id === incoming.id)) {
      return current.map((cat) => (cat.id === incoming.id ? incoming : cat))
    }
    return [...current, incoming]
  }

  if (change.eventType === 'UPDATE' && change.newRow?.id) {
    const updated = change.newRow as Category
    return current.map((cat) => (cat.id === updated.id ? updated : cat))
  }

  if (change.eventType === 'DELETE' && change.oldRow?.id) {
    return current.filter((cat) => cat.id !== change.oldRow?.id)
  }

  return current
}

export function applyItemRealtimeEvent(
  current: Item[],
  change: RealtimeChange<Item>,
): Item[] {
  if (change.eventType === 'INSERT' && change.newRow?.id) {
    const incoming = change.newRow as Item
    const withoutDup = current.filter((item) => item.id !== incoming.id)
    return sortItems([incoming, ...withoutDup])
  }

  if (change.eventType === 'UPDATE' && change.newRow?.id) {
    const updated = change.newRow as Item
    const exists = current.some((item) => item.id === updated.id)
    const next = exists
      ? current.map((item) => (item.id === updated.id ? updated : item))
      : [updated, ...current]
    return sortItems(next)
  }

  if (change.eventType === 'DELETE' && change.oldRow?.id) {
    return current.filter((item) => item.id !== change.oldRow?.id)
  }

  return current
}
