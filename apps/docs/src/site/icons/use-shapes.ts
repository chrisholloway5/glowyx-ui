"use client";

import { useEffect, useState } from "react";
import type { Art, IconStyle, Shapes } from "./art";
import { loadShapes, shapesHere } from "./load";
import type { IconEntry } from "./rows";

/** A drawing and the style that it is in, which may still be the last one. */
export interface Drawn {
  art: Art;
  style: IconStyle;
}

/**
 * The shapes of icons in a style. Those of the categories in `near` are fetched, each category a file
 * of its own. Until an icon has come in another style, it stays as it was: `waiting`. `failed` when
 * some don't come.
 */
export function useShapes({
  style,
  near,
  first,
  whole,
  rest,
}: {
  style: IconStyle;
  near: readonly string[];
  /** Outline shapes that the page has already. */
  first: Shapes;
  /** A category of which `first` has every icon. */
  whole: string | undefined;
  /** Milliseconds in which nothing else may become near before files are fetched. */
  rest: number;
}): {
  drawnOf: (entry: IconEntry) => Drawn | undefined;
  waiting: boolean;
  failed: boolean;
  retry: () => void;
} {
  /** The last style that was there for everything near. */
  const [shown, setShown] = useState<IconStyle>("outline");
  const [failed, setFailed] = useState(false);
  const [, setCome] = useState(0);
  const [turn, setTurn] = useState(0);

  const isHere = (category: string) =>
    (style === "outline" && category === whole) || shapesHere(style, category) !== undefined;
  const missing = near.filter((category) => !isHere(category)).join();
  if (near.length > 0 && !missing && shown !== style) setShown(style);

  // biome-ignore lint/correctness/useExhaustiveDependencies: another style and another turn begin anew
  useEffect(() => setFailed(false), [style, turn]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `turn` asks again after a failure
  useEffect(() => {
    if (!missing) return;
    let current = true;
    const fetchAll = () => {
      for (const category of missing.split(",")) {
        loadShapes(style, category).then(
          () => {
            if (current) setCome((before) => before + 1);
          },
          () => {
            if (current) setFailed(true);
          },
        );
      }
    };
    const timer = rest > 0 ? setTimeout(fetchAll, rest) : undefined;
    if (rest === 0) fetchAll();
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [style, missing, turn, rest]);

  const drawnOf = ({ icon: [id], category }: IconEntry): Drawn | undefined => {
    for (const each of new Set([style, shown])) {
      const art = shapesHere(each, category)?.[id];
      if (art) return { art, style: each };
    }
    const art = first[id];
    return art && { art, style: "outline" };
  };
  return {
    drawnOf,
    waiting: missing !== "" && shown !== style && !failed,
    failed: failed && missing !== "",
    retry: () => setTurn((before) => before + 1),
  };
}
