/** A sign of Chinese, Japanese or Korean, which is about twice as wide as a letter. */
const WIDE =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u303f\uff01-\uff60]/u;

/** How wide a text is, in letters of a usual width. */
export function lettersIn(text: string): number {
  let sum = 0;
  for (const sign of text) sum += WIDE.test(sign) ? 1.9 : /\p{M}/u.test(sign) ? 0 : 1;
  return sum;
}

/** How much smaller a text has to be so that its signs stay in their row: Nastaliq hangs far below its line. */
export function shrinkOf(
  { baseline, up, down, height }: Record<"baseline" | "up" | "down" | "height", number>,
  room = 8,
) {
  const above = up - baseline;
  return Math.max(1, (baseline + down) / (height + room), above > 0 ? above / room : 1);
}

let pen: CanvasRenderingContext2D | null | undefined;

/** The same for a line on the page, which has its font. */
function tooHigh(element: HTMLElement, words: string) {
  pen ??= document.createElement("canvas").getContext("2d");
  if (!pen) return 1;
  const { fontFamily, fontSize, fontWeight, direction } = getComputedStyle(element);
  pen.font = `${fontWeight} ${fontSize} ${fontFamily}`;
  pen.direction = direction === "rtl" ? "rtl" : "ltr";
  const size = pen.measureText(words);
  const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = size;
  const height = element.clientHeight;
  return shrinkOf({
    baseline: (height - ascent - descent) / 2 + ascent,
    up: size.actualBoundingBoxAscent,
    down: size.actualBoundingBoxDescent,
    height,
  });
}

function shrinkFor(element: HTMLElement, words: string) {
  const wide = element.scrollWidth / element.clientWidth;
  return Math.max(wide > 1 ? wide * 1.01 : 1, tooHigh(element, words));
}

const waiting = new Map<HTMLElement, string>();

function fitAll() {
  const lines = [...waiting];
  waiting.clear();
  // First every size is set, then all are measured: one by one, each line would lay out the whole page.
  for (const [element] of lines) element.style.fontSize = "";
  const sizes = lines.map(([element, words]) => shrinkFor(element, words));
  for (const [i, [element]] of lines.entries()) {
    const by = sizes[i] ?? 1;
    if (by > 1) element.style.fontSize = `calc(var(--line) / ${by.toFixed(3)})`;
  }
}

/**
 * Makes a line smaller until its words fit, so that it can be read whole. All lines that ask in one go
 * are measured together, before the next frame.
 */
export function fitLine(element: HTMLElement, words: string): void {
  if (waiting.size === 0) queueMicrotask(fitAll);
  waiting.set(element, words);
}
