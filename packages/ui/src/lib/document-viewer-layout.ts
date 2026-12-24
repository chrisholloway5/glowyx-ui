interface Size {
  width: number;
  height: number;
}

/** What fits: the width of the widest row, all of a page, or 1 for 100%. */
export type DocumentZoom = "width" | "page" | number;

export interface DocumentRow {
  /** Counted from 0. */
  pages: readonly number[];
  top: number;
  width: number;
  height: number;
}

export interface DocumentLayout {
  /** 1 is 100%. */
  scale: number;
  rows: readonly DocumentRow[];
  /** Of all rows with the room round them. */
  width: number;
  height: number;
}

/** A place on a page, and where in the window it stands. */
export interface DocumentPlace {
  /** The first page of its row, counted from 0. */
  page: number;
  /** Parts of the row's box, from 0 to 1. A little beyond them is the room between two rows. */
  x: number;
  y: number;
  /** Parts of the window. */
  atX: number;
  atY: number;
  /** In px, for a page's top that keeps some distance from the window's. */
  inset?: number | undefined;
}

/** In px: round the pages and between two rows, and between two pages that lie side by side. */
export const PAGE_ROOM = 16;
export const PAGE_GAP = 8;

const LEAST = 0.05;

/** Which pages stand beside each other. Facing pages lie as in a book: the first is its cover. */
export function pageRows(
  count: number,
  layout: "scroll" | "single" | "facing",
  current: number,
): number[][] {
  if (count === 0) return [];
  if (layout === "single") return [[current]];
  if (layout === "scroll") return Array.from({ length: count }, (_, page) => [page]);
  const rows = [[0]];
  for (let page = 1; page < count; page += 2) {
    rows.push(page + 1 < count ? [page, page + 1] : [page]);
  }
  return rows;
}

/** A page as it lies once it is turned by quarters. */
export function turnedPage({ width, height }: Size, rotation: number): Size {
  return rotation % 180 === 0 ? { width, height } : { width: height, height: width };
}

/** Where a place on a page is once the page is turned, as parts of the turned page. */
export function turnedPlace(page: Size, x: number, y: number, rotation: number) {
  const [right, down] = [x / page.width, y / page.height];
  if (rotation === 90) return { x: 1 - down, y: right };
  if (rotation === 180) return { x: 1 - right, y: 1 - down };
  if (rotation === 270) return { x: down, y: 1 - right };
  return { x: right, y: down };
}

/** The largest row at 100%, and what stands between its pages at any zoom. */
function largest(pages: readonly Size[], rows: readonly (readonly number[])[], rotation: number) {
  const sizes = rows.map((row) => {
    const turned = row.map((page) => turnedPage(pages[page] as Size, rotation));
    return {
      width: turned.reduce((sum, page) => sum + page.width, 0),
      height: Math.max(...turned.map((page) => page.height)),
    };
  });
  return {
    sizes,
    gap: rows.some((row) => row.length > 1) ? PAGE_GAP : 0,
    width: Math.max(1, ...sizes.map(({ width }) => width)),
    height: Math.max(1, ...sizes.map(({ height }) => height)),
  };
}

/** Where every row stands in a window of this size. */
export function layOutPages(
  pages: readonly Size[],
  rows: readonly (readonly number[])[],
  rotation: number,
  zoom: DocumentZoom,
  room: Size,
): DocumentLayout {
  const { sizes, gap, ...most } = largest(pages, rows, rotation);
  const wide = (room.width - 2 * PAGE_ROOM - gap) / most.width;
  const scale =
    typeof zoom === "number"
      ? zoom
      : Math.max(
          LEAST,
          zoom === "width" ? wide : Math.min(wide, (room.height - 2 * PAGE_ROOM) / most.height),
        );
  let top = PAGE_ROOM;
  let width = 0;
  const placed = rows.map((row, i): DocumentRow => {
    const size = sizes[i] as Size;
    const one = {
      pages: row,
      top,
      width: size.width * scale + (row.length - 1) * PAGE_GAP,
      height: size.height * scale,
    };
    top += one.height + PAGE_ROOM;
    width = Math.max(width, one.width);
    return one;
  });
  return { scale, rows: placed, width: width + 2 * PAGE_ROOM, height: top };
}

/**
 * How many px one of a page's own takes, as CSS counts it from the box that scrolls. So a server
 * draws every page as large as it will be, and nothing jumps once a script has measured.
 */
export function pageScaleCss(
  pages: readonly Size[],
  rows: readonly (readonly number[])[],
  rotation: number,
  zoom: DocumentZoom,
): string {
  if (typeof zoom === "number") return `${zoom}px`;
  const { gap, width, height } = largest(pages, rows, rotation);
  const wide = `(100cqw - ${2 * PAGE_ROOM + gap}px) / ${width}`;
  return zoom === "width"
    ? `max(${LEAST}px, ${wide})`
    : `max(${LEAST}px, min(${wide}, (100cqh - ${2 * PAGE_ROOM}px) / ${height}))`;
}

/** The first and last row of which something shows. */
export function rowsInView(
  { rows }: DocumentLayout,
  top: number,
  height: number,
): [first: number, last: number] {
  let first = rows.findIndex((row) => row.top + row.height > top);
  if (first < 0) first = rows.length - 1;
  let last = first;
  while (last + 1 < rows.length && (rows[last + 1] as DocumentRow).top < top + height) last++;
  return [first, last];
}

/** The row that fills most of the window, and of equals the first. */
export function mainRow(layout: DocumentLayout, top: number, height: number): number {
  const [first, last] = rowsInView(layout, top, height);
  let best = first;
  let most = 0;
  for (let i = first; i <= last; i++) {
    const row = layout.rows[i] as DocumentRow;
    const shown = Math.min(row.top + row.height, top + height) - Math.max(row.top, top);
    // Half a pixel more is no more: it comes from rounding.
    if (shown > most + 0.5) {
      best = i;
      most = shown;
    }
  }
  return best;
}

/** The row that holds a page, counted from 0. */
export const rowOf = ({ rows }: DocumentLayout, page: number) =>
  Math.max(
    0,
    rows.findIndex(({ pages }) => pages.includes(page)),
  );

/** Which place of the document stands at a place of the window. `left` counts from the left. */
export function placeAt(
  layout: DocumentLayout,
  room: Size,
  { left, top }: { left: number; top: number },
  atX = 0.5,
  atY = 0.5,
): DocumentPlace {
  const y = top + atY * room.height;
  const at = layout.rows.findIndex((row) => row.top + row.height + PAGE_ROOM / 2 > y);
  const row = layout.rows.at(at) as DocumentRow;
  const start = (Math.max(room.width, layout.width) - row.width) / 2;
  return {
    page: row.pages[0] as number,
    x: (left + atX * room.width - start) / row.width,
    y: (y - row.top) / row.height,
    atX,
    atY,
  };
}

/** How far to scroll for a place to stand where it says. */
export function scrollFor(
  layout: DocumentLayout,
  room: Size,
  { page, x, y, atX, atY, inset = 0 }: DocumentPlace,
): { left: number; top: number } {
  const row = layout.rows[rowOf(layout, page)] as DocumentRow;
  const start = (Math.max(room.width, layout.width) - row.width) / 2;
  return {
    left: Math.max(0, start + x * row.width - atX * room.width),
    top: Math.max(0, row.top + y * row.height - atY * room.height - inset),
  };
}

/** What the buttons go through. */
export const ZOOM_STEPS = [
  0.25, 0.33, 0.5, 0.67, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5,
];

export const LEAST_ZOOM = ZOOM_STEPS[0] as number;
export const MOST_ZOOM = ZOOM_STEPS.at(-1) as number;

/** The next step up (1) or down (-1) from a scale between two of them, or `null` at the end. */
export function nextZoom(scale: number, way: 1 | -1): number | null {
  // One percent apart is the same step for people.
  const steps = ZOOM_STEPS.filter((step) => (step - scale) * way > 0.01);
  return (way > 0 ? steps[0] : steps.at(-1)) ?? null;
}
