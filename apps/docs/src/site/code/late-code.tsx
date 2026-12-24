"use client";

import { cn } from "cn";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { LoadFailed } from "../load-failed";
import { TextLink } from "../prose";
import { CodeBox } from "./code-box";
import type { CodeFile } from "./code-file";
import { loadCode } from "./load-code";
import { htmlOf } from "./runs";

export interface LateCodeProps {
  file: CodeFile;
  title: string;
  /** The file on GitHub: what is there before the code has loaded, when it can't, and without script. */
  source: string;
  /** How many lines it has: so much room is kept, and nothing moves when the code arrives. */
  lines?: number;
  /** `false` where a Copy button stands beside the box already. */
  copy?: boolean;
  className?: string;
}

/**
 * Code that is fetched when it first shows, and kept for the visit. In a tab or a list that is closed
 * it isn't shown, so nothing is fetched.
 */
export function LateCode({ file, title, source, lines, copy = true, className }: LateCodeProps) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [state, setState] = useState<{ file: CodeFile; html?: string }>();
  // A box that was given another file shows nothing of the one before.
  const now = state?.file === file ? state : undefined;

  useEffect(() => {
    if (!box.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        setNear(true);
      },
      { rootMargin: "300px" },
    );
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!near || now) return;
    let wanted = true;
    const show = (next: { file: CodeFile; html?: string }) => {
      if (!wanted) return;
      // What had the focus, the link or "Try again", goes away: Tab then goes on from the box.
      if (box.current?.contains(document.activeElement)) box.current.focus();
      setState(next);
    };
    loadCode(file).then(
      (runs) => show({ file, html: htmlOf(runs) }),
      () => show({ file }),
    );
    return () => {
      wanted = false;
    };
  }, [near, now, file]);

  const link = <TextLink href={source}>{title} on GitHub</TextLink>;
  return (
    <div
      ref={box}
      tabIndex={-1}
      className={cn("min-w-0 outline-none", className)}
      aria-busy={near && !now}
    >
      {now?.html !== undefined ? (
        <CodeBox html={now.html} {...(!copy && { copy: null })} />
      ) : now ? (
        <div className="flex flex-col gap-3">
          <LoadFailed what="code" retry={() => setState(undefined)} />
          <p className="text-sm">It is also at {link}.</p>
        </div>
      ) : (
        <div
          className="late-room rounded-lg border border-border bg-muted px-4 py-3 text-code leading-relaxed"
          style={lines ? ({ "--lines": lines } as CSSProperties) : undefined}
        >
          <p className="late-link">{link}</p>
        </div>
      )}
    </div>
  );
}
