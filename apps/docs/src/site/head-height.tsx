"use client";

import { useEffect, useRef } from "react";

/**
 * Keeps `--head` at the height of the header that holds it, for all that stands under it. The
 * stylesheet has the height of one row already: this is for a second one, with large text.
 */
export function HeadHeight() {
  const marker = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const header = marker.current?.closest("header");
    if (!header) return;
    const root = document.documentElement.style;
    const measure = () => {
      const lets = getComputedStyle(header).position === "static";
      root.setProperty("--head", lets ? "0px" : `${header.getBoundingClientRect().height}px`);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    // A window that gets lower lets go of the header without another size.
    addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      removeEventListener("resize", measure);
      root.removeProperty("--head");
    };
  }, []);
  return <span ref={marker} hidden />;
}
