"use client";

import { CurtainReveal, CurtainRevealBack, CurtainRevealFront, ScrollBox } from "glowyx-ui";
import { useEffect, useRef } from "react";
import type { CombinationOf } from "../content/item.ts";
import type curtainReveal from "../content/items/curtain-reveal.ts";

/** Each in a small box that scrolls, with half of the back uncovered. */
export default function CurtainRevealVariant({
  at,
  edge,
  depth,
}: CombinationOf<typeof curtainReveal>) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    ref.current?.scrollTo({ top: at === "bottom" ? 122 : 48, behavior: "instant" });
  }, [at]);
  const front = (
    <CurtainRevealFront key="front" className="flex h-56 flex-col justify-between p-4 text-sm">
      <span>The page</span>
      <span>Its end</span>
    </CurtainRevealFront>
  );
  const back = (
    <CurtainRevealBack
      key="back"
      className="dark flex h-28 items-center justify-center bg-background font-semibold text-foreground"
    >
      The back
    </CurtainRevealBack>
  );
  return (
    <ScrollBox
      ref={ref}
      axis="y"
      label={`${at}, ${edge}, depth ${depth}`}
      className="h-40 w-60 rounded-md border border-border [--glowyx-curtain-reveal-radius:1.25rem] [--glowyx-sticky-top:0px]"
    >
      <CurtainReveal at={at} edge={edge} depth={depth === "yes"}>
        {at === "bottom" ? [front, back] : [back, front]}
      </CurtainReveal>
    </ScrollBox>
  );
}
