/** A field that has a caret. */
export type CaretField = HTMLInputElement | HTMLTextAreaElement;

/** All that moves a letter. */
const COPIED = [
  "direction",
  "fontFamily",
  "fontFeatureSettings",
  "fontKerning",
  "fontOpticalSizing",
  "fontSize",
  "fontSizeAdjust",
  "fontStretch",
  "fontStyle",
  "fontVariant",
  "fontVariationSettings",
  "fontWeight",
  "hyphens",
  "letterSpacing",
  "lineBreak",
  "lineHeight",
  "overflowWrap",
  "tabSize",
  "textAlign",
  "textAlignLast",
  "textIndent",
  "textRendering",
  "textTransform",
  "unicodeBidi",
  "wordBreak",
  "wordSpacing",
] as const;

/** The pixels of a computed length, and 0 for a word such as `auto`. */
export const px = (value: string) => Number.parseFloat(value) || 0;

/** Hebrew, Arabic and their neighbours. */
const RTL = /[\u0590-\u08ff\ufb1d-\ufefc]/;

/**
 * The browser tells nobody where a letter of a field stands. So the same text is laid out once more, in a
 * box that is as wide and is gone again before anything is painted.
 */
export function placeInField(field: CaretField, at: number): DOMRect {
  const { ownerDocument: page, value } = field;
  const style = getComputedStyle(field);
  const isInput = field.localName === "input";
  // Browsers disagree on whether the padding of an input is a part of its clientWidth.
  const inner = (whole: string, ...edges: string[]) =>
    px(whole) -
    (style.boxSizing === "border-box" ? edges.reduce((sum, edge) => sum + px(edge), 0) : 0);
  const { borderLeftWidth, borderRightWidth, paddingLeft, paddingRight } = style;
  // That of a textarea leaves out its scrollbar, and the part of a pixel that it may have.
  const width = isInput
    ? inner(style.width, borderLeftWidth, borderRightWidth, paddingLeft, paddingRight)
    : field.clientWidth -
      px(paddingLeft) -
      px(paddingRight) +
      (style.boxSizing === "border-box" ? px(style.width) - field.offsetWidth : 0);

  const mirror = page.createElement("div");
  // What the page says of its divs isn't meant for this one, and would move the letters.
  mirror.style.all = "initial";
  for (const name of COPIED) mirror.style[name] = style[name];
  Object.assign(mirror.style, {
    display: "block",
    left: "0",
    position: "fixed",
    top: "0",
    visibility: "hidden",
    webkitTextSizeAdjust: "100%",
    // A textarea with wrap="off" breaks no lines.
    whiteSpace: isInput ? "pre" : style.whiteSpace,
    width: `${width}px`,
  });
  // The same letters have other shapes in Japanese and in Chinese.
  mirror.lang = field.closest<HTMLElement>("[lang]")?.lang ?? "";
  // The one line of an input stands in the middle.
  if (isInput) {
    const { borderBottomWidth, borderTopWidth, height, paddingBottom, paddingTop } = style;
    mirror.style.lineHeight = `${inner(height, borderTopWidth, borderBottomWidth, paddingTop, paddingBottom)}px`;
  }

  // The rest of the line is there as well: a word that doesn't fit goes to the next line as a whole, and
  // the caret with it. The end of a line has no place of its own, so it gets a letter without a width.
  const [rest = ""] = value.slice(at).split("\n", 1);
  const letters = page.createTextNode(`${value.slice(0, at)}${rest || "\u200b"}`);
  mirror.append(letters);
  // Beside the field in a shadow root, as its fonts may only be known there.
  const root = field.getRootNode();
  (root instanceof ShadowRoot ? root : page.body).append(mirror);
  const outer = mirror.getBoundingClientRect();
  // Between two letters of one text: an element there would part a ligature, or letters that join.
  const caret = page.createRange();
  caret.setStart(letters, Math.min(at, value.length));
  // Where a line was broken there are two places, and the caret stands at the second.
  let place = [...(caret.getClientRects?.() ?? [])].at(-1) ?? outer;
  // Firefox takes the beginning of a line for the end of the one before.
  const isFirst = at === 0 || value[at - 1] === "\n";
  if (isFirst || style.direction === "rtl" || RTL.test(value)) {
    // Where the two directions meet there are two as well. The caret stands at the one of the line's own
    // direction, and so does an element. It parts letters that join, so a small step doesn't count.
    const mark = page.createElement("span");
    mark.style.unicodeBidi = "isolate";
    caret.insertNode(mark);
    const [other] = mark.getClientRects();
    const isElsewhere =
      other &&
      Math.abs(other.top - place.top) < 1 &&
      Math.abs(other.left - place.left) > place.height * 0.6;
    if (other && (isFirst || isElsewhere)) place = other;
  }
  mirror.remove();

  const x = place.left - outer.left - field.scrollLeft;
  const y = place.top - outer.top - field.scrollTop;
  const left = isInput ? px(borderLeftWidth) : field.clientLeft;
  const top = isInput ? px(style.borderTopWidth) : field.clientTop;
  const box = field.getBoundingClientRect();
  // A page may be drawn larger or smaller by a transform.
  const scale = box.width / field.offsetWidth || 1;
  return new DOMRect(
    box.left + (left + px(paddingLeft) + x) * scale,
    box.top + (top + px(style.paddingTop) + y) * scale,
    0,
    place.height * scale,
  );
}
