"use client";

import { useEffect } from "react";

/** Prints a page in its light colours, also at night: a browser leaves the dark ground off the paper, and not the pale words. */
export function LightOnPaper() {
  useEffect(() => {
    const { classList, style } = document.documentElement;
    let scheme: string | undefined;
    const before = () => {
      if (!classList.contains("dark")) return;
      scheme = style.colorScheme;
      classList.remove("dark");
      style.colorScheme = "light";
    };
    const after = () => {
      if (scheme === undefined) return;
      classList.add("dark");
      style.colorScheme = scheme;
      scheme = undefined;
    };
    addEventListener("beforeprint", before);
    addEventListener("afterprint", after);
    return () => {
      removeEventListener("beforeprint", before);
      removeEventListener("afterprint", after);
    };
  }, []);
  return null;
}
