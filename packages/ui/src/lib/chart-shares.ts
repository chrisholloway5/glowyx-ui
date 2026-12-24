// The rows of a chart that shows parts of a whole, such as a ring or a waffle: which ones it draws, and in which colours.

/** The merged row's id: no row of the data has it. */
export const OTHER_SHARE = -1;

export interface ShareRow {
  /** The row's place in the data, which labels can't be: two rows may share one. */
  id: number;
  /** What the row is called when it is picked. Null for Other, which is no row. */
  key: string | null;
  label: string;
  value: number | null;
}

/** Whether a row has a part of the whole. */
export const isPart = (row: ShareRow): row is ShareRow & { value: number } =>
  row.value !== null && row.value > 0;

/**
 * The rows as listed: past `max` positive ones, the largest `max` stay where they are and the rest become one last
 * row. A single row left over goes last under its own name, which "Other" would hide.
 */
export function mergeShares(
  rows: readonly ShareRow[],
  max: number,
  otherLabel: string,
): readonly ShareRow[] {
  const drawn = rows.filter(isPart);
  if (drawn.length <= max) return rows;
  // Sorting is stable, so the earlier of two equal rows stays.
  const rest = drawn.sort((a, b) => b.value - a.value).slice(Math.max(0, max));
  const merged = new Set(rest.map((row) => row.id));
  const last =
    rest.length === 1
      ? rest
      : [
          {
            id: OTHER_SHARE,
            key: null,
            label: otherLabel,
            value: rest.reduce((sum, row) => sum + row.value, 0),
          },
        ];
  return [...rows.filter((row) => !merged.has(row.id)), ...last];
}

/**
 * Each drawn row's colour. With a colour for every row of the data, a row keeps its own whichever
 * others are drawn. A shorter list goes to the segments as drawn, up to `max` of them, and starts
 * again past its end. Where that would give the last segment the first one's colour, which it
 * touches, it takes the next.
 */
export function shareColors(
  drawn: readonly ShareRow[],
  rowCount: number,
  colors: readonly string[],
  max: number,
): string[] {
  return drawn.map(({ id }, i) => {
    if (id !== OTHER_SHARE && colors.length >= rowCount) return colors[id] as string;
    if (id === OTHER_SHARE || i >= max) return "var(--muted-foreground)";
    const meetsFirst = i > 0 && i === drawn.length - 1 && i % colors.length === 0;
    return colors[(meetsFirst ? i + 1 : i) % colors.length] as string;
  });
}
