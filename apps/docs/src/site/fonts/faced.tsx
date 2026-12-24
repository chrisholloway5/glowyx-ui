"use client";

import { type ComponentPropsWithoutRef, useEffect, useRef, useState } from "react";
import { loadFace } from "./load-face";
import { useNear } from "./near";

export type FaceState = "waiting" | "ready" | "failed";

/** Loads a font for a text once `wanted`, and again for another text. */
export function useFace(id: string, text: string, wanted: boolean): FaceState {
  const [state, setState] = useState<FaceState>("waiting");
  useEffect(() => {
    if (!wanted) return;
    let current = true;
    loadFace(id, text).then(
      () => current && setState("ready"),
      () => current && setState("failed"),
    );
    return () => {
      current = false;
    };
  }, [id, text, wanted]);
  return state;
}

/** Loads fonts when this part of the page comes near. Its text stands there from the start, in what stands in for them. */
export function Faced({
  fonts,
  ...props
}: { fonts: readonly string[] } & ComponentPropsWithoutRef<"div">) {
  const ref = useRef<HTMLDivElement>(null);
  const near = useNear(ref);
  const names = fonts.join();
  useEffect(() => {
    // The words are readable without them, so a font that can't be had needs no message here.
    if (near) for (const id of names.split(",")) loadFace(id).catch(() => {});
  }, [near, names]);
  return <div ref={ref} {...props} />;
}
