/**
 * Keeps the caret where it is while the text around it comes in changed from outside, and a picture
 * that is still on its way too. It goes by the letters: what stands before and after the change stays.
 */
import {
  $createRangeSelection,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isLineBreakNode,
  $isNodeSelection,
  $isRangeSelection,
  $isTextNode,
  $setSelection,
  type ElementNode,
  type LexicalNode,
  type PointType,
} from "lexical";
import { $createPicture, PictureNode } from "./rich-text-format.js";

/** A text, a line break, an object or an empty block, and where it stands among all letters. */
interface Spot {
  node: LexicalNode;
  from: number;
  to: number;
}

/** All letters in a row, with a sign for the start of each block, a line break and an object. */
function $spots(): { letters: string; spots: Spot[] } {
  const spots: Spot[] = [];
  let letters = "";
  const visit = (parent: ElementNode) => {
    for (const node of parent.getChildren()) {
      if ($isElementNode(node) && !node.isInline()) letters += "\n";
      const from = letters.length;
      if ($isElementNode(node) && !node.isEmpty()) {
        visit(node);
        continue;
      }
      if ($isTextNode(node)) letters += node.getTextContent();
      else if ($isLineBreakNode(node)) letters += "\v";
      // The value has nothing of a picture on its way, so it isn't missed there.
      else if (!$isElementNode(node) && !$isOnItsWay(node)) letters += "\ufffc";
      spots.push({ node, from, to: letters.length });
    }
  };
  visit($getRoot());
  return { letters, spots };
}

const $isOnItsWay = (node: LexicalNode): node is PictureNode =>
  node instanceof PictureNode && node.getUpload() !== null;

/** How many letters stand before a point. */
function $lettersBefore(point: PointType, spots: readonly Spot[]): number {
  const node = point.getNode();
  const spotOf = (leaf: LexicalNode | null) => spots.find((spot) => spot.node.is(leaf));
  if (!$isElementNode(node)) return (spotOf(node)?.from ?? 0) + point.offset;
  if (node.isEmpty()) return spotOf(node)?.from ?? 0;
  const before = node.getChildAtIndex(point.offset - 1);
  if (!before) return spotOf(node.getFirstDescendant())?.from ?? 0;
  return spotOf(($isElementNode(before) && before.getLastDescendant()) || before)?.to ?? 0;
}

function $setPoint(point: PointType, letters: number, spots: readonly Spot[]): void {
  const spot =
    spots.find(({ node, from, to }) => from <= letters && letters <= to && $isTextNode(node)) ??
    spots.find(({ to }) => letters <= to) ??
    spots.at(-1);
  if (!spot) return;
  const { node, from, to } = spot;
  const within = Math.min(Math.max(letters, from), to) - from;
  if ($isTextNode(node)) point.set(node.getKey(), within, "text");
  else if ($isElementNode(node)) point.set(node.getKey(), 0, "element");
  else {
    const parent = node.getParentOrThrow();
    point.set(parent.getKey(), node.getIndexWithinParent() + within, "element");
  }
}

/** What stays in its place. */
export interface Place {
  letters: string;
  caret: { anchor: number; focus: number; format: number } | null;
  pictures: { src: string; upload: string | null; at: number }[];
}

/** Where the caret and the pictures on their way are now. */
export function $keepPlace(): Place {
  const { letters, spots } = $spots();
  const selection = $getSelection();
  let caret: Place["caret"] = null;
  if ($isRangeSelection(selection)) {
    const { anchor, focus, format } = selection;
    caret = {
      anchor: $lettersBefore(anchor, spots),
      focus: $lettersBefore(focus, spots),
      format,
    };
  } else if ($isNodeSelection(selection)) {
    // Behind the divider or picture that is selected.
    const at = spots.find(({ node }) => node.is(selection.getNodes()[0]))?.to;
    if (at !== undefined) caret = { anchor: at, focus: at, format: 0 };
  }
  const pictures = spots.flatMap(({ node, from }) =>
    $isOnItsWay(node) ? [{ src: node.getSrc(), upload: node.getUpload(), at: from }] : [],
  );
  return { letters, caret, pictures };
}

/** How many letters on each side of a place are looked for: first on both, then before it alone. */
const nearby = [24, 12, 6, 3]
  .flatMap((near) => [[near, near] as const])
  .concat([24, 12, 6].map((near) => [near, 0] as const));

/** Where a place among the letters of `before` is in `after`. */
function moved(at: number, before: string, after: string): number {
  const most = Math.min(before.length, after.length);
  let start = 0;
  while (start < most && before[start] === after[start]) start += 1;
  let end = 0;
  while (end < most - start && before.at(-1 - end) === after.at(-1 - end)) end += 1;
  if (at <= start) return at;
  if (before.length - at <= end) return after.length - (before.length - at);
  // More than one thing has changed, on both sides of it: it stays between the letters next to it.
  for (const [left, right] of nearby) {
    const from = Math.max(at - left, 0);
    const found = after.indexOf(before.slice(from, at + right), start);
    if (found >= 0) return found + at - from;
  }
  return Math.min(at, after.length - end);
}

/** Puts the pictures back into another text, and the caret if there was one. */
export function $putPlace({ letters, caret, pictures }: Place): void {
  const now = $spots();
  for (const { src, upload, at } of pictures) {
    const picture = $createPicture(src, "", upload);
    const to = moved(at, letters, now.letters);
    const before = to > 0 && now.spots.filter((spot) => spot.to <= to).at(-1);
    if (before) before.node.getTopLevelElementOrThrow().insertAfter(picture);
    else $getRoot().splice(0, 0, [picture]);
  }
  if (!caret) return;
  const selection = $createRangeSelection();
  const { spots } = pictures.length > 0 ? $spots() : now;
  const { anchor, focus } = caret;
  // The value has no space at the end of a line, but the next word needs the one that was just typed.
  const isAfterSpace =
    anchor === focus && letters[focus - 1] === " " && /^\s?$/.test(letters[focus] ?? "");
  const to = moved(isAfterSpace ? focus - 1 : focus, letters, now.letters);
  const misses = isAfterSpace && !/[^\S\n]/.test(now.letters[to] ?? "");
  const end = isAfterSpace && !misses ? to + 1 : to;
  $setPoint(selection.anchor, anchor === focus ? end : moved(anchor, letters, now.letters), spots);
  $setPoint(selection.focus, end, spots);
  selection.format = caret.format;
  $setSelection(selection);
  if (misses) selection.insertText(" ");
}
