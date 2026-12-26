"use client";

import { ScrollProgress } from "glowyx-ui";
import { useMemo } from "react";

/** A line on top of the window. It is full at the end of the text, whatever stands below that. */
export function ArticlePageProgress({ of }: { of: string }) {
  const target = useMemo(
    () => ({
      get current() {
        return document.getElementById(of);
      },
    }),
    [of],
  );
  return <ScrollProgress target={target} className="print:hidden" />;
}
