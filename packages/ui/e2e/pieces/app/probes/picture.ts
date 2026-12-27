/** Where a piece is on its page and what opens it, for its picture on the docs site (scripts/docs/pictures). */
import type { Box } from "./motion.ts";
import { paints, shows } from "./sight.ts";

export interface Drawn {
  /** Round all that is drawn in the example's place. */
  piece: Box | undefined;
  /** Round what opened over the page. */
  popup: Box | undefined;
  /** Whether something lies over the whole window, as behind a dialog. */
  covered: boolean;
  /** Whether a part of the piece has to be scrolled sideways to see all of it. */
  sideways: boolean;
  /** Whether what opened is too long for the window, and scrolls. */
  long: boolean;
}

type Edges = [left: number, top: number, right: number, bottom: number];

const boxOf = ([x, y, right, bottom]: Edges): Box | undefined =>
  right > x && bottom > y ? { x, y, width: right - x, height: bottom - y } : undefined;

/** What is left of an element once each part round it has cut off what sticks out. */
function seen(el: Element): Edges {
  const { left, top, right, bottom } = el.getBoundingClientRect();
  const edges: Edges = [left, top, right, bottom];
  if (getComputedStyle(el).position === "fixed") return edges;
  // A drawing cuts its parts to a shape inside it, such as a glass with a wave in it.
  const drawing = el.closest("svg [clip-path]") && el.closest("svg")?.getBoundingClientRect();
  if (drawing) {
    edges[0] = Math.max(edges[0], drawing.left);
    edges[1] = Math.max(edges[1], drawing.top);
    edges[2] = Math.min(edges[2], drawing.right);
    edges[3] = Math.min(edges[3], drawing.bottom);
  }
  for (let up = el.parentElement; up && up !== document.body; up = up.parentElement) {
    const { overflowX, overflowY, position } = getComputedStyle(up);
    const box = up.getBoundingClientRect();
    if (overflowX !== "visible") {
      edges[0] = Math.max(edges[0], box.left);
      edges[2] = Math.min(edges[2], box.right);
    }
    if (overflowY !== "visible") {
      edges[1] = Math.max(edges[1], box.top);
      edges[3] = Math.min(edges[3], box.bottom);
    }
    if (position === "fixed") break;
  }
  return edges;
}

const coversAll = (el: Element) => {
  const { left, top, right, bottom } = el.getBoundingClientRect();
  return left <= 0 && top <= 0 && right >= innerWidth && bottom >= innerHeight;
};

/** Round all that these hold and people can see. */
function around(roots: readonly Element[]): { box: Box | undefined; covered: boolean } {
  const all: Edges = [Infinity, Infinity, -Infinity, -Infinity];
  let covered = false;
  for (const el of roots.flatMap((root) => [root, ...root.querySelectorAll("*")])) {
    if (el.matches("script, style, main, defs, defs *, title, desc") || !shows(el)) continue;
    if (!paints(el)) continue;
    if (coversAll(el)) {
      covered = true;
      continue;
    }
    const [left, top, right, bottom] = seen(el);
    if (right <= left || bottom <= top) continue;
    all[0] = Math.min(all[0], left);
    all[1] = Math.min(all[1], top);
    all[2] = Math.max(all[2], right);
    all[3] = Math.max(all[3], bottom);
  }
  return { box: boxOf(all), covered };
}

const scrolls = (roots: readonly Element[], axis: "x" | "y") =>
  roots
    .flatMap((root) => [root, ...root.querySelectorAll("*")])
    .some((el) => {
      const { overflowX, overflowY } = getComputedStyle(el);
      const [overflow, hidden] =
        axis === "x"
          ? [overflowX, el.scrollWidth - el.clientWidth]
          : [overflowY, el.scrollHeight - el.clientHeight];
      return hidden > 1 && /auto|scroll/.test(overflow) && shows(el);
    });

/** What there is to see now. */
export function drawn(): Drawn {
  const root = document.getElementById("root");
  const main = Array.from(document.querySelectorAll("main"));
  const over = Array.from(document.body.children).filter((el) => el !== root);
  const [piece, popup] = [around(main), around(over)];
  return {
    piece: piece.box,
    popup: popup.box,
    covered: popup.covered,
    sideways: scrolls(main, "x"),
    long: scrolls(over, "y"),
  };
}

const OPENS =
  "[aria-haspopup]:not([aria-haspopup=false]), [aria-expanded=false], [data-slot$=-trigger]";
/** Parts that show another part in the same place: nothing opens over the page. */
const SWITCHES = "[role=tab], [data-slot=tabs-trigger], [data-slot=accordion-trigger]";

/**
 * Marks what opens the piece with `data-picture` and says how: "press", "hover", or "menu" for the
 * right mouse button. Gives `undefined` when nothing has to be opened: there is no such part, there
 * are several, or it belongs to another piece and there is more to see than that.
 */
export function opener(id: string): "press" | "hover" | "menu" | undefined {
  const main = document.querySelector("main");
  if (!main) return undefined;
  const parts = Array.from(main.querySelectorAll<HTMLElement>(OPENS)).filter(
    (el) => shows(el) && !el.matches(SWITCHES) && !el.matches(":disabled, [aria-disabled=true]"),
  );
  // An input and the button beside it open the same list.
  const field = parts.find((el) => el.matches("input[role=combobox]"));
  const [part, second] = field ? [field] : parts.filter((el) => !el.parentElement?.closest(OPENS));
  if (!part || second) return undefined;
  const slot = part.dataset.slot ?? "";
  if (!slot.startsWith(`${id}-`)) {
    const all = around([main]).box;
    const own = part.getBoundingClientRect();
    if (all && own.width * own.height < 0.6 * all.width * all.height) return undefined;
  }
  part.dataset.picture = "";
  if (slot === "context-menu-trigger") return "menu";
  return /^(tooltip|hover-card|preview-card)-trigger$/.test(slot) ? "hover" : "press";
}
