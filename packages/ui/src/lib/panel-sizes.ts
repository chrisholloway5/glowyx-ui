/**
 * The sums behind panes that share a row or a column: how they are written in CSS, and what a moved
 * border does to them. Kept free of "use client" so any module can import it.
 */

/**
 * How large a panel is: in px, as a share of the group, or what the others leave. Several that fill
 * share it: `"2fr"` takes twice as much as `"1fr"`, which is the same as `"fill"`.
 */
export type PanelSize = number | "fill" | `${number}%` | `${number}fr`;

/** A panel as it is on the page, in px. */
export interface PanelBox {
  size: number;
  min: number;
  max: number;
  open: boolean;
  collapsible: boolean;
  collapsedSize: number;
}

/** What a panel becomes. */
export type PanelMove = Pick<PanelBox, "size" | "open">;

/** Its share of what is left, or `undefined` for one that has a size of its own. */
export function fillOf(size: PanelSize): number | undefined {
  if (size === "fill") return 1;
  return typeof size === "string" && size.endsWith("fr") ? Number.parseFloat(size) : undefined;
}

/** In px, or `undefined` for one that fills. */
export function toPixels(size: PanelSize, total: number): number | undefined {
  if (typeof size === "number") return size;
  return size.endsWith("%") ? (Number.parseFloat(size) / 100) * total : undefined;
}

/** Whether something that was stored, by whomever, is a size. */
export function isPanelSize(value: unknown): value is PanelSize {
  if (typeof value === "number") return Number.isFinite(value) && value >= 0;
  return typeof value === "string" && /^(fill|\d+(\.\d+)?(%|fr))$/.test(value);
}

/** The CSS `flex` of an open panel. `grows` is for the one that takes the rest when none fills. */
export function flexOf(size: PanelSize, grows = false): string {
  const fill = fillOf(size);
  // Times 100, because shares that add up to less than 1 leave a part of the room empty.
  if (fill !== undefined) return `${Math.max(1, Math.round(fill * 1e5) / 1e3)} 1 0px`;
  return `${grows ? 1 : 0} 1 ${typeof size === "number" ? `${size}px` : size}`;
}

/**
 * Moves the border after the panel `line` by so many px, towards the end when `by` is positive. The
 * panel on one side grows. The one on the other side gives way down to its smallest size, and then
 * the next one behind it. A collapsible panel right beside the border closes below half its smallest
 * size, and one that is closed opens there. What can't be done isn't: the total stays the same.
 */
export function movePanels(
  boxes: readonly PanelBox[],
  line: number,
  by: number,
  { fold = true }: { fold?: boolean } = {},
): PanelMove[] {
  const same = () => boxes.map(({ size, open }) => ({ size, open }));
  const grower = by > 0 ? line : line + 1;
  const step = by > 0 ? 1 : -1;
  const into = boxes[grower];
  if (!into || !boxes[grower + step] || !by) return same();

  let wanted = Math.abs(by);
  const toOpen = into.min - into.collapsedSize;
  if (!into.open) {
    if (wanted < toOpen / 2) return same();
    wanted = Math.max(wanted, toOpen);
  }
  const room = Math.max(0, into.max - into.size);
  wanted = Math.min(wanted, room);

  const take = (mayFold: boolean) => {
    const moves = same();
    let left = wanted;
    let given = 0;
    for (let i = grower + step; left > 0; i += step) {
      const box = boxes[i];
      const move = moves[i];
      if (!box || !move) break;
      if (!box.open) continue;
      if (left <= box.size - box.min) {
        move.size -= left;
      } else if (mayFold && box.collapsible && i === grower + step) {
        if (box.size - left < (box.min + box.collapsedSize) / 2) {
          move.size = box.collapsedSize;
          move.open = false;
        } else {
          // Held at its smallest, and nobody behind it moves either: the next px close it.
          move.size = Math.min(box.size, box.min);
          given += box.size - move.size;
          break;
        }
      } else move.size = Math.min(box.size, box.min);
      given += box.size - move.size;
      left -= box.size - move.size;
    }
    return { moves, given };
  };

  let { moves, given } = take(fold);
  // What a panel frees by closing may be more than the other can hold.
  if (given > room) ({ moves, given } = take(false));
  if (given === 0 || (!into.open && given < toOpen)) return same();
  moves[grower] = { size: into.size + given, open: true };
  return moves;
}

/** How small and how large the panel before the border can get without closing any. */
export function lineLimits(boxes: readonly PanelBox[], line: number): { min: number; max: number } {
  const at = (by: number) => movePanels(boxes, line, by, { fold: false })[line]?.size ?? 0;
  return { min: at(-Infinity), max: at(Infinity) };
}

const round = (value: number, digits: number) => Number(value.toFixed(digits));

/** The sizes that `moves` gives to the panels, each in the unit it had. Only those that change. */
export function changedSizes(
  panels: readonly { id: string; size: PanelSize; box: PanelBox }[],
  moves: readonly PanelMove[],
  total: number,
): Record<string, PanelSize> {
  const changed: Record<string, PanelSize> = {};
  // A border that is back where it was leaves no trace, also when the panels lack room for their sizes.
  if (
    moves.every(({ size, open }, i) => size === panels[i]?.box.size && open === panels[i].box.open)
  ) {
    return changed;
  }
  const open = panels.flatMap((panel, i) => {
    const move = moves[i];
    // One that has closed keeps the size it will open with.
    return move?.open ? [{ ...panel, px: move.size, was: panel.box.size }] : [];
  });
  const filling = open.flatMap((panel) => {
    const fill = fillOf(panel.size);
    return fill === undefined
      ? []
      : [{ ...panel, fill, still: Math.abs(panel.px - panel.was) < 0.01 }];
  });
  // The only one that fills does so at any size.
  if (filling.length > 1 && filling.some(({ still }) => !still)) {
    // Told by one that has stayed, which so keeps its share: a panel that is reset fits in again.
    const stayed = filling.filter(({ still, fill, px }) => still && fill > 0 && px > 0).slice(0, 1);
    const known = stayed.length > 0 ? stayed : filling;
    const px = known.reduce((all, panel) => all + panel.px, 0);
    const share = known.reduce((all, panel) => all + panel.fill, 0) / px;
    for (const panel of filling) {
      const next = panel.px * share;
      // One that is at its smallest or largest has another size than its share says.
      if (!panel.still || Math.abs(next - panel.fill) > 0.01 * panel.fill) {
        changed[panel.id] = `${round(next, 4)}fr`;
      }
    }
  }
  for (const { id, size, px } of open) {
    const now = toPixels(size, total);
    // The borders themselves take a px or so of a share.
    if (now === undefined || Math.abs(px - now) <= 1) continue;
    changed[id] = typeof size === "number" ? Math.round(px) : `${round((px / total) * 100, 2)}%`;
  }
  return changed;
}

/**
 * The smallest sizes when there isn't room for all of them: those at the end give way first, down to
 * nothing. `null` when there is room.
 */
export function squeeze(mins: readonly number[], room: number): number[] | null {
  let over = mins.reduce((sum, min) => sum + min, 0) - room;
  if (over <= 0) return null;
  const small = [...mins];
  for (let i = small.length - 1; i >= 0 && over > 0; i -= 1) {
    const cut = Math.min(small[i] ?? 0, over);
    small[i] = (small[i] ?? 0) - cut;
    over -= cut;
  }
  return small;
}
