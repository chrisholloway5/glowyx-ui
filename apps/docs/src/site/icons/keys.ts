/** Where an icon stands: in which list, and at which place of it. */
export interface Place {
  list: number;
  at: number;
}

/**
 * Where a key leads to from an icon, as in a spreadsheet: the arrows by one, up and down also from
 * category to category, Home and End along the row and with Ctrl to both ends of everything.
 * `undefined` for another key, and at an end. It goes by numbers, since the page has only those icons
 * as buttons that are near the window.
 */
export function placeAt(
  /** How many icons each list has. None is empty. */
  counts: readonly number[],
  columns: number,
  { list, at }: Place,
  { key, ctrlKey, metaKey }: Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey">,
  /** Text runs from right to left. */
  rtl = false,
): Place | undefined {
  const count = counts[list] ?? 0;
  const column = at % columns;
  const start = at - column;
  const end = (of: number): Place | undefined => {
    const many = counts[of];
    return many ? { list: of, at: many - 1 } : undefined;
  };
  const beside = (by: 1 | -1): Place | undefined => {
    const next = at + by;
    if (next >= 0 && next < count) return { list, at: next };
    if (by < 0) return end(list - 1);
    return counts[list + 1] ? { list: list + 1, at: 0 } : undefined;
  };

  if (ctrlKey || metaKey) {
    if (key === "Home") return { list: 0, at: 0 };
    if (key === "End") return end(counts.length - 1);
    return;
  }
  switch (key) {
    case "ArrowRight":
      return beside(rtl ? -1 : 1);
    case "ArrowLeft":
      return beside(rtl ? 1 : -1);
    case "Home":
      return { list, at: start };
    case "End":
      return { list, at: Math.min(start + columns, count) - 1 };
    case "ArrowDown": {
      if (start + columns < count) return { list, at: Math.min(at + columns, count - 1) };
      const next = counts[list + 1];
      return next ? { list: list + 1, at: Math.min(column, next - 1) } : undefined;
    }
    case "ArrowUp": {
      if (at >= columns) return { list, at: at - columns };
      const before = counts[list - 1];
      if (!before) return;
      const last = Math.floor((before - 1) / columns) * columns;
      return { list: list - 1, at: Math.min(last + column, before - 1) };
    }
  }
}
