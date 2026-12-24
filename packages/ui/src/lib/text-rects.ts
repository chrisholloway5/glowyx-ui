import { rightToLeft, textPieces } from "./text-pieces.js";

/** Where one piece of a text stands, in px from the padding box of the element that was measured. */
export interface TextRect {
  /** The piece as it is written, without the spaces around it. */
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** The line it stands on, from 0. */
  line: number;
  /** The same piece in the page. It follows the text's nodes, and is empty once they are gone. */
  range: Range;
}

/** Text that runs on without a break between its nodes, so that a word may go from one to the next. */
interface Run {
  nodes: { node: Text; start: number }[];
  text: string;
  /** Where it begins in the text of all runs. */
  at: number;
  /** Whether it begins a block, and with it a line. */
  block: boolean;
}

interface Edges {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface Fragment extends Edges {
  run: Run;
  start: number;
  end: number;
  line: number;
}

/** The texts that are drawn, in reading order. */
function runsOf(root: HTMLElement): Run[] {
  const runs: Run[] = [];
  let open = false;
  let block = true;

  const visit = (parent: Element) => {
    const shown = getComputedStyle(parent).visibility === "visible";
    // A walker for each level: what an element does to the text around it is known when it is left.
    for (const node of parent.childNodes) {
      if (node.nodeType === 3) {
        const { data } = node as Text;
        if (!data || !shown) continue;
        if (!open) runs.push({ nodes: [], text: "", at: 0, block });
        open = true;
        block = false;
        const run = runs[runs.length - 1] as Run;
        run.nodes.push({ node: node as Text, start: run.text.length });
        run.text += data;
      } else if (node.nodeType === 1) {
        const element = node as Element;
        const { display } = getComputedStyle(element);
        // What <rt> says stands above the text and repeats it.
        if (display === "none" || element.localName === "rt") continue;
        const flows = /^(contents|inline|ruby)$/.test(display);
        // A <br>, a <wbr> and a picture have nothing in them and end the word before them.
        const joined = flows && element.firstChild !== null && element.localName !== "svg";
        const ownLine = !flows && !display.startsWith("inline");
        if (!joined) open = false;
        if (ownLine) block = true;
        if (element.localName !== "svg") visit(element);
        if (!joined) open = false;
        if (ownLine) block = true;
      }
    }
  };
  visit(root);
  return runs;
}

/** Where the pieces of a run begin and end, without the spaces between them. */
function cut(text: string, letters: boolean): [start: number, end: number][] {
  const pieces: [number, number][] = [];
  let at = 0;
  const add = (length: number) => {
    pieces.push([at, at + length]);
    at += length;
  };
  for (const part of textPieces(text).parts) {
    if (typeof part === "string") at += part.length;
    else if (!letters) add(part.text.length);
    else if (!part.text.includes("\u00ad")) for (const letter of part.letters) add(letter.length);
    else {
      // textPieces keeps a word with soft hyphens whole. Nothing is cut out of the page here, so its
      // letters can be had, each with the hyphen that follows it.
      for (const [syllable] of part.text.matchAll(/[^\u00ad]*\u00ad*/g)) {
        const bare = syllable.replaceAll("\u00ad", "");
        const inner = textPieces(bare).parts.flatMap((word) =>
          typeof word === "string" ? [word] : word.letters,
        );
        inner.forEach((letter, i) => {
          add(letter.length + (i === inner.length - 1 ? syllable.length - bare.length : 0));
        });
        if (!bare) at += syllable.length;
      }
    }
  }
  return pieces;
}

const grown = (a: Edges, b: Edges): Edges => ({
  left: Math.min(a.left, b.left),
  top: Math.min(a.top, b.top),
  right: Math.max(a.right, b.right),
  bottom: Math.max(a.bottom, b.bottom),
});

/** Whether two boxes share more than half the height of the smaller: bold words and superscripts sit a little off, so equal tops would be too much to ask. */
function overlap(a: Edges, b: Edges): boolean {
  const shared = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return shared > Math.min(a.bottom - a.top, b.bottom - b.top) / 2;
}

/** Where a run's text stands between two places in it: one box for each stretch of a line. */
function boxesOf(run: Run, start: number, end: number, probe: Range): Edges[] {
  const boxes: Edges[] = [];
  for (const { node, start: first } of run.nodes) {
    const from = Math.max(start, first) - first;
    const to = Math.min(end, first + node.length) - first;
    // Each node alone: a range over a whole element also gives the element's box, padding and all.
    if (from >= to) continue;
    probe.setStart(node, from);
    probe.setEnd(node, to);
    boxes.push(...probe.getClientRects());
  }
  // At a break some browsers add an empty box at the end of the line before.
  return boxes.filter(({ left, right }) => right > left);
}

/** A piece as it stands: in one fragment, or in one for each line when it is broken. */
function fragmentsOf(run: Run, start: number, end: number, probe: Range): Omit<Fragment, "line">[] {
  const [first, ...others] = boxesOf(run, start, end, probe);
  if (!first) return [];
  let whole: Edges = first;
  let broken = false;
  for (const box of others) {
    broken ||= !overlap(whole, box);
    whole = grown(whole, box);
  }
  if (!broken) return [{ ...grown(whole, whole), run, start, end }];

  const fragments: Omit<Fragment, "line">[] = [];
  let at = start;
  for (const letter of run.text.slice(start, end)) {
    const next = at + letter.length;
    const last = fragments[fragments.length - 1];
    const boxes = boxesOf(run, at, next, probe);
    // Chrome gives the letter after a drawn hyphen the hyphen's box as well, before its own.
    const box = boxes[boxes.length - 1];
    // What takes no room, such as a soft hyphen, stays with the letter before it.
    if (last && (!box || overlap(last, box))) {
      Object.assign(last, box && grown(last, box), { end: next });
    } else if (box) {
      fragments.push({ ...grown(box, box), run, start: last ? at : start, end: next });
    }
    at = next;
  }
  return fragments;
}

function rangeOf({ run, start, end }: Fragment, page: Document): Range {
  const range = page.createRange();
  for (const { node, start: first } of run.nodes) {
    if (start >= first && start < first + node.length) range.setStart(node, start - first);
    if (end > first && end <= first + node.length) range.setEnd(node, end - first);
  }
  return range;
}

/** The numbers of the padding box, and how much an ancestor's transform has made of a pixel. */
function frameOf(root: HTMLElement, style: CSSStyleDeclaration) {
  const all = root.getBoundingClientRect();
  const scaleOf = (drawn: number, laidOut: number) =>
    // offsetWidth is a whole number: less than a pixel says nothing.
    laidOut > 0 && drawn > 0 && Math.abs(drawn - laidOut) >= 1 ? drawn / laidOut : 1;
  let x = scaleOf(all.width, root.offsetWidth);
  let y = scaleOf(all.height, root.offsetHeight);
  // Mostly both are the same, and the longer side says it more exactly.
  if (Math.abs(x - y) * Math.min(root.offsetWidth, root.offsetHeight) <= 1) {
    if (root.offsetWidth > root.offsetHeight) y = x;
    else x = y;
  }
  const boxes = root.getClientRects();
  // What is placed at the start of an inline element stands at its first line, not at its corner.
  const first = (style.display === "inline" && boxes[0]) || all;
  const last = (style.display === "inline" && boxes[boxes.length - 1]) || all;
  return {
    x,
    y,
    left:
      (style.direction === "rtl" ? last : first).left +
      (Number.parseFloat(style.borderLeftWidth) || 0) * x -
      root.scrollLeft * x,
    top: first.top + (Number.parseFloat(style.borderTopWidth) || 0) * y - root.scrollTop * y,
  };
}

/**
 * Measures where each line, word or letter of the text in `root` stands, in reading order, without
 * changing the page. The pieces are those of `textPieces`: joined scripts and emoji stay whole. A word
 * that is broken over two lines is two pieces. Spaces are none, and neither is hidden text.
 *
 * Vertical writing comes as one piece. The numbers hold until the next layout: measure again after a
 * resize or a late font, and measure before you write.
 */
export function textRects(root: HTMLElement, by: "line" | "word" | "letter"): TextRect[] {
  if (root.getClientRects().length === 0) return [];
  const page = root.ownerDocument;
  const style = getComputedStyle(root);
  const vertical = /^(vertical|sideways)/.test(style.writingMode);
  const frame = frameOf(root, style);
  const probe = page.createRange();
  // Within a line, only text that runs both ways goes back.
  const forward = style.direction !== "rtl";

  const runs = runsOf(root);
  let text = "";
  for (const run of runs) {
    if (run.block) text += "\n";
    run.at = text.length;
    text += run.text;
  }

  const found: Fragment[] = [];
  let line = -1;
  let current: Edges | undefined;
  let left = 0;
  for (const run of runs) {
    if (run.block) current = undefined;
    const onward = forward && !rightToLeft.test(run.text);
    for (const [start, end] of cut(run.text, by === "letter" && !vertical)) {
      for (const fragment of fragmentsOf(run, start, end, probe)) {
        const same = current && overlap(current, fragment) && !(onward && fragment.left < left - 1);
        if (!same) line += 1;
        current = same && current ? grown(current, fragment) : fragment;
        left = fragment.left;
        found.push({ ...fragment, line });
      }
    }
  }

  /** The text of all the parts, with the spaces between two of them as one. */
  const between = (parts: Fragment[]) =>
    parts
      .map(({ run, start, end }, i) => {
        const before = parts[i - 1];
        const gap = before && text.slice(before.run.at + before.end, run.at + start);
        return `${gap && /\s/.test(gap) ? " " : ""}${run.text.slice(start, end)}`;
      })
      .join("");
  const rects: TextRect[] = [];
  const join = (parts: Fragment[], line: number) => {
    const [first] = parts;
    const last = parts[parts.length - 1];
    if (!first || !last) return;
    const box = parts.reduce<Edges>(grown, first);
    const range = rangeOf(first, page);
    const { endContainer, endOffset } = rangeOf(last, page);
    range.setEnd(endContainer, endOffset);
    rects.push({
      text: between(parts),
      x: (box.left - frame.left) / frame.x,
      y: (box.top - frame.top) / frame.y,
      width: (box.right - box.left) / frame.x,
      height: (box.bottom - box.top) / frame.y,
      line,
      range,
    });
  };
  if (vertical) join(found, 0);
  else if (by === "line") {
    for (let i = 0; i <= line; i++) {
      join(
        found.filter((fragment) => fragment.line === i),
        i,
      );
    }
  } else for (const fragment of found) join([fragment], fragment.line);
  return rects;
}
