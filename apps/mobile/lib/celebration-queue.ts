/**
 * Puts a celebration next in line: right after the one on screen (the
 * queue's head), so it never replaces a celebration already showing.
 */
export function insertNext<T>(queue: readonly T[], item: T): T[] {
  if (queue.length === 0) return [item];
  return [queue[0] as T, item, ...queue.slice(1)];
}
