export interface OrderableItem {
  id: string;
  order?: number;
}

/**
 * Reorders an array by moving `draggedId` to the position of `targetId`,
 * then re-indexes `order` sequentially (1..n) and returns both the new
 * array and the subset of items whose `order` value changed.
 */
export function reorderById<T extends OrderableItem>(
  items: T[],
  draggedId: string,
  targetId: string,
): { items: T[]; changed: T[] } {
  if (!draggedId || !targetId || draggedId === targetId) {
    return { items, changed: [] };
  }

  const fromIdx = items.findIndex((item) => item.id === draggedId);
  const toIdx = items.findIndex((item) => item.id === targetId);
  if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) {
    return { items, changed: [] };
  }

  const copy = [...items];
  const [moved] = copy.splice(fromIdx, 1);
  copy.splice(toIdx, 0, moved);

  const changed: T[] = [];
  const reindexed = copy.map((item, idx) => {
    const nextOrder = idx + 1;
    if (item.order !== nextOrder) {
      const updated = { ...item, order: nextOrder };
      changed.push(updated);
      return updated;
    }
    return item;
  });

  return { items: reindexed, changed };
}

export function sortByOrder<T extends OrderableItem>(
  items: T[],
  fallbackCompare: (a: T, b: T) => number,
): T[] {
  return [...items].sort((a, b) => {
    const aHas = typeof a.order === 'number';
    const bHas = typeof b.order === 'number';
    if (aHas && bHas && a.order !== b.order) return a.order! - b.order!;
    if (aHas && !bHas) return -1;
    if (!aHas && bHas) return 1;
    return fallbackCompare(a, b);
  });
}
