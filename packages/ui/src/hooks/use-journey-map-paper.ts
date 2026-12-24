"use client";

import { useEffect, useState } from "react";
import { flushSync } from "react-dom";

/** True for as long as the browser prints. The page is drawn anew before the browser looks at it. */
export function useJourneyMapPaper(): boolean {
  const [paper, setPaper] = useState(false);
  useEffect(() => {
    const turn = ({ type }: Event) => flushSync(() => setPaper(type === "beforeprint"));
    window.addEventListener("beforeprint", turn);
    window.addEventListener("afterprint", turn);
    return () => {
      window.removeEventListener("beforeprint", turn);
      window.removeEventListener("afterprint", turn);
    };
  }, []);
  return paper;
}
