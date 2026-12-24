"use client";

import { type ComponentPropsWithoutRef, useEffect, useRef, useState } from "react";
import { loadFace } from "./load-face";
import { useNear } from "./near";

export type FaceState = "waiting" | "ready" | "failed";

/** Loads a font for a text once `wanted`, and again for another text or weight. `weight` is the one that is there. */
export function useFace(id: string, text: string, wanted: boolean, weight = 400) {
  const [state, setState] = useState<{ state: FaceState; weight: number }>({
    state: "waiting",
    weight: 400,
  });
  useEffect(() => {
    if (!wanted) return;
    let current = true;
    const now = (state: FaceState) => () => {
      // The same again draws nothing anew.
      if (current)
        setState((last) =>
          last.state === state && last.weight === weight ? last : { state, weight },
        );
    };
    loadFace(id, text, weight).then(now("ready"), now("failed"));
    return () => {
      current = false;
    };
  }, [id, text, wanted, weight]);
  return state;
}

/** Loads fonts when this part of the page comes near. Its text stands there from the start, in what stands in for them. */
export function Faced({
  fonts,
  ...props
}: { fonts: readonly string[] } & ComponentPropsWithoutRef<"div">) {
  const ref = useRef<HTMLDivElement>(null);
  const { near } = useNear(ref);
  const names = fonts.join();
  useEffect(() => {
    // The words are readable without them, so a font that can't be had needs no message here.
    if (near) for (const id of names.split(",")) loadFace(id).catch(() => {});
  }, [near, names]);
  return <div ref={ref} {...props} />;
}
