"use client";

import { cn } from "cn";
import { type ReactNode, useEffect, useRef, useState } from "react";

/**
 * A name in code that copies itself, or `code` in its place. What it did is said where it stands, in
 * the same space, so nothing moves.
 */
export function CopyName({
  code,
  children,
  className,
}: {
  code: string;
  /** What is seen of it: the name alone. */
  children: ReactNode;
  className?: string;
}) {
  const [said, setSaid] = useState("");
  const reset = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(reset.current), []);

  async function copy() {
    clearTimeout(reset.current);
    try {
      await navigator.clipboard.writeText(code);
      setSaid("Copied");
    } catch {
      setSaid("Couldn't copy");
    }
    reset.current = setTimeout(() => setSaid(""), 2000);
  }

  return (
    <span className={cn("relative inline-flex max-w-full", className)}>
      <button
        type="button"
        onClick={copy}
        aria-label={`Copy ${code}`}
        className="wrap-anywhere cursor-copy rounded-sm text-start font-medium font-mono text-code underline decoration-transparent underline-offset-4 focus-visible:outline-hidden hover:decoration-current focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        {children}
      </button>
      <span
        role="status"
        className="pointer-events-none absolute start-0 top-0 z-10 whitespace-nowrap rounded-sm bg-foreground px-1.5 font-medium text-background text-code empty:hidden"
      >
        {said}
      </span>
    </span>
  );
}
