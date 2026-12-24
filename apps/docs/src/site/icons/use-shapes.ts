"use client";

import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import { type IconStyle, inside, type Shapes } from "./art";
import { loadShapes } from "./load";

/** How far beyond the window icons are drawn, so that scrolling finds them there. */
const BEYOND = "800px 0px";
/** After another word, this many are drawn in the same frame, and the rest when they turn out to be near. */
const AT_ONCE = 80;

/**
 * Draws the icons of a list, those near the window alone: a thousand are names in boxes. The
 * drawings are written into the page past React, which would compare a thousand cells for each
 * change of style.
 *
 * `list` says that other icons are in the list. The last shapes stay until those of another style are
 * there: `waiting`. `failed` when they don't come.
 */
export function useShapes(
  root: RefObject<HTMLElement | null>,
  {
    style,
    category,
    first,
    list,
  }: {
    style: IconStyle;
    /** Fetches the shapes of this category alone. */
    category: string | undefined;
    /** Outline shapes that the page has already. */
    first: Shapes;
    list: unknown;
  },
): { waiting: boolean; failed: boolean; retry: () => void } {
  const shapes = useRef<{ style: IconStyle; of: Shapes }>({ style: "outline", of: first });
  const near = useRef(new Set<Element>());
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState<IconStyle>("outline");
  const [turn, setTurn] = useState(0);

  const draw = useRef((cell: Element) => {
    const svg = cell.querySelector("svg");
    const art = shapes.current.of[(cell as HTMLElement).dataset.icon ?? ""];
    const drawn = `${shapes.current.style} ${(cell as HTMLElement).dataset.icon}`;
    if (!svg || !art || svg.dataset.drawn === drawn) return;
    svg.innerHTML = inside(art);
    svg.dataset.drawn = drawn;
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: `turn` asks again after a failure
  useEffect(() => {
    let current = true;
    setFailed(false);
    loadShapes(style, category).then(
      (of) => {
        if (!current) return;
        shapes.current = { style, of };
        setShown(style);
        for (const cell of near.current) draw.current(cell);
      },
      () => {
        if (current) setFailed(true);
      },
    );
    return () => {
      current = false;
    };
  }, [style, category, turn]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: another list has other cells
  useLayoutEffect(() => {
    const cells = [...(root.current?.querySelectorAll("[data-icon]") ?? [])];
    for (const cell of cells.slice(0, AT_ONCE)) draw.current(cell);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) {
            near.current.add(target);
            draw.current(target);
            continue;
          }
          near.current.delete(target);
          const svg = target.querySelector("svg");
          if (svg?.firstChild) svg.replaceChildren();
          if (svg) delete svg.dataset.drawn;
        }
      },
      { rootMargin: BEYOND },
    );
    for (const cell of cells) observer.observe(cell);
    return () => {
      observer.disconnect();
      near.current.clear();
    };
  }, [root, list]);

  return {
    waiting: shown !== style && !failed,
    failed,
    retry: () => setTurn((before) => before + 1),
  };
}
