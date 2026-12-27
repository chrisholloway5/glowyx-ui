"use client";

import { type RefObject, useEffect, useState } from "react";
import { observeSize } from "../lib/observe-size.js";
import { useStableCallback } from "./use-stable-callback.js";

/** What a data grid knows of the box that its rows scroll in. */
export interface GridBox {
  /** How many px of the page one px at the usual size of text is. */
  unit: number;
  /** How wide the box is, at the usual size of text. */
  room: number;
  /** The height of the header, in px of the page. */
  head: number;
  /** How many rows PageDown goes. */
  page: number;
}

/** Measures the box, again when its size or the header's is another one. `rowHeight` is at the usual size of text. */
export function useGridBox(scroller: RefObject<HTMLElement | null>, rowHeight: number): GridBox {
  // A server has no sizes: all pinned columns fit there.
  const [box, setBox] = useState<GridBox>({
    unit: 1,
    room: Number.POSITIVE_INFINITY,
    head: 0,
    page: 10,
  });
  const measure = useStableCallback(() => {
    const element = scroller.current;
    // Not shown, as in a tab that isn't open.
    if (!element?.clientWidth) return;
    const { clientWidth, clientHeight, ownerDocument } = element;
    const text = Number.parseFloat(getComputedStyle(ownerDocument.documentElement).fontSize);
    const unit = (text || 16) / 16;
    const head = element.querySelector("thead")?.offsetHeight ?? 0;
    // One row stays in view, so that people see where they came from.
    const page = Math.max(1, Math.floor((clientHeight - head) / (rowHeight * unit)) - 1);
    const next = { unit, room: clientWidth / unit, head, page };
    setBox((last) => (JSON.stringify(last) === JSON.stringify(next) ? last : next));
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: other rows heights are another page
  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    measure();
    const head = element.querySelector("thead");
    const stops = [element, head].flatMap((each) => (each ? [observeSize(each, measure)] : []));
    return () => {
      for (const stop of stops) stop();
    };
  }, [scroller, measure, rowHeight]);
  return box;
}
