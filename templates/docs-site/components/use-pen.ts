"use client";

import { type RefObject, useEffect, useRef } from "react";

/** How far the line stands from the edge of the list, and how wide its curls are, in pixels. */
const LEFT = 3;
const CURL = 9;
/** Where it begins, so that the pen has room above its first point. */
const TOP = 14;

/** The line past the headings at these heights, piece by piece: straight down, and once around at each. */
function piecesOf(heights: readonly number[], end: number): string[] {
  let at = 0;
  const pieces = heights.map((y, i) => {
    const piece = `${i === 0 ? `M${LEFT} ${TOP}` : ""}L${LEFT} ${y - 7}C${LEFT} ${y + 7} ${LEFT + CURL} ${y + 7} ${LEFT + CURL} ${y}C${LEFT + CURL} ${y - 7} ${LEFT} ${y - 7} ${LEFT} ${y + 7}`;
    at = y + 7;
    return piece;
  });
  return [...pieces, `L${LEFT} ${Math.max(at, end)}`];
}

/**
 * Draws a line down a table of contents, exactly as far as somebody has read: between two headings of the list as
 * between the same two in the text. It writes to the elements itself, once a frame at most, and renders nothing.
 */
export function usePen(list: RefObject<HTMLElement | null>) {
  const guide = useRef<SVGPathElement>(null);
  const ink = useRef<SVGPathElement>(null);
  const nib = useRef<SVGGElement>(null);

  useEffect(() => {
    const box = list.current;
    const [line, inked, pen] = [guide.current, ink.current, nib.current];
    if (!box || !line || !inked || !pen) return;
    /** How long the line is up to the curl of each heading, and in all. */
    let lengths: number[] = [];
    let height = 0;
    /** The furthest that somebody has read. */
    let furthest = 0;
    let frame = 0;

    const links = () => [...box.querySelectorAll<HTMLAnchorElement>("a[href^='#']")];

    const move = () => {
      frame = 0;
      const all = links();
      const total = lengths.at(-1) ?? 0;
      if (total === 0) return;
      const current = all.findIndex((link) => link.hasAttribute("aria-current"));
      const root = document.documentElement;
      const isOver = scrollY + innerHeight >= root.scrollHeight - 2;
      const tops = all.map((link) => {
        const heading = document.getElementById(decodeURIComponent(link.hash.slice(1)));
        return heading?.getBoundingClientRect().top ?? 0;
      });
      const from = lengths[current] ?? 0;
      const to = lengths[current + 1] ?? total;
      const view = Number.parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
      const [start, end] = [
        current < 0 ? -scrollY : (tops[current] ?? 0),
        tops[current + 1] ?? root.scrollHeight - scrollY - innerHeight + view,
      ];
      // Where the top of the window is between this heading and the next one.
      const share = end > start ? Math.min(1, Math.max(0, (view - start) / (end - start))) : 0;
      const length = isOver && current === all.length - 1 ? total : from + share * (to - from);
      furthest = Math.max(furthest, length);
      inked.style.strokeDasharray = `${furthest} ${total + 1}`;
      const { x, y } = line.getPointAtLength(length);
      pen.style.transform = `translate(${x}px, ${y}px)`;
      pen.style.visibility = "visible";
    };
    const ask = () => {
      frame ||= requestAnimationFrame(move);
    };

    const draw = () => {
      const top = line.ownerSVGElement?.getBoundingClientRect().top ?? 0;
      const rects = links().map((link) => link.getBoundingClientRect());
      // On a narrow screen the list is folded away.
      if (!rects.some((rect) => rect.height > 0)) return;
      const before = lengths.at(-1) ?? 0;
      height = Math.max(...rects.map((rect) => rect.bottom)) - top;
      const pieces = piecesOf(
        rects.map((rect) => Math.round((rect.top + rect.bottom) / 2 - top)),
        height,
      );
      let path = "";
      lengths = pieces.map((piece) => {
        path += piece;
        line.setAttribute("d", path);
        return line.getTotalLength();
      });
      inked.setAttribute("d", path);
      if (before > 0) furthest *= (lengths.at(-1) ?? 0) / before;
      ask();
    };

    draw();
    const sizes = new ResizeObserver(draw);
    sizes.observe(box);
    const current = new MutationObserver(ask);
    current.observe(box, { subtree: true, attributeFilter: ["aria-current"] });
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      current.disconnect();
      removeEventListener("scroll", ask);
      removeEventListener("resize", ask);
    };
  }, [list]);

  return { guide, ink, nib };
}
