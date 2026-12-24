"use client";

import { useInView, usePageVisible, useReducedMotion } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

export function Ticker() {
  const ref = useRef<HTMLParagraphElement>(null);
  const inView = useInView(ref);
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const running = inView && visible && !reduced;
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setCount((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [running]);

  return <p ref={ref}>{count}</p>;
}
