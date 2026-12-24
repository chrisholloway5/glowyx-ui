/** The icons of a list, each its own button. */
const CELL = "[data-icon]";

const cellsOf = (root: Element) => [...root.querySelectorAll<HTMLElement>(CELL)];

/**
 * The icon that a key leads to from another, as in a spreadsheet: the arrows by one, up and down also
 * from category to category, Home and End along the row and with Ctrl to both ends of everything.
 * `undefined` for another key, and at an end.
 */
export function iconAt(
  root: Element,
  from: HTMLElement,
  { key, ctrlKey, metaKey }: Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey">,
): HTMLElement | undefined {
  const list = from.closest("ul");
  if (!list) return;
  const all = cellsOf(root);
  const row = cellsOf(list);
  const at = row.indexOf(from);
  const { gridTemplateColumns, direction } = getComputedStyle(list);
  const columns = Math.max(1, gridTemplateColumns.split(" ").length);
  const column = at % columns;
  const start = at - column;
  const beside = (by: number) => all[all.indexOf(from) + (direction === "rtl" ? -by : by)];

  if (ctrlKey || metaKey) {
    if (key === "Home") return all[0];
    if (key === "End") return all.at(-1);
    return;
  }
  switch (key) {
    case "ArrowRight":
      return beside(1);
    case "ArrowLeft":
      return beside(-1);
    case "Home":
      return row[start];
    case "End":
      return row[Math.min(start + columns, row.length) - 1];
    case "ArrowDown": {
      if (start + columns < row.length) return row[Math.min(at + columns, row.length - 1)];
      const next = all[all.indexOf(row.at(-1) as HTMLElement) + 1]?.closest("ul");
      const cells = next ? cellsOf(next) : [];
      return cells[Math.min(column, cells.length - 1)];
    }
    case "ArrowUp": {
      if (at >= columns) return row[at - columns];
      const before = all[all.indexOf(row[0] as HTMLElement) - 1]?.closest("ul");
      const cells = before ? cellsOf(before) : [];
      const last = Math.floor((cells.length - 1) / columns) * columns;
      return cells[Math.min(last + column, cells.length - 1)];
    }
  }
}
