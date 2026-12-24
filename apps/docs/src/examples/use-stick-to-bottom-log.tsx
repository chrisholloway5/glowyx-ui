"use client";

import { Button, useInterval, useMergedRefs, useStickToBottom } from "glowyx-ui";
import { ArrowDown } from "lucide-react";
import { useRef, useState } from "react";

const steps = [
  "Reading the configuration",
  "Installing 214 packages",
  "Compiling the styles",
  "Compiling 38 pages",
  "Shrinking 112 pictures",
  "Checking the links",
  "Writing the site map",
];
const lineAt = (index: number) => ({
  time: `14:${String(Math.floor(index / 20) + 2).padStart(2, "0")}:${String((index * 3) % 60).padStart(2, "0")}`,
  text: steps[index % steps.length],
});

export default function UseStickToBottomLog() {
  const [count, setCount] = useState(16);
  const [running, setRunning] = useState(false);
  useInterval(() => setCount(count + 1), running ? 800 : null);

  const { viewportRef, contentRef, following, scrollToEnd } = useStickToBottom();
  const viewport = useRef<HTMLElement>(null);
  const ref = useMergedRefs(viewportRef, viewport);

  // How many lines there were when the reader was last at the end.
  const [read, setRead] = useState(count);
  if (following && read !== count) setRead(count);
  const unread = count - read;

  return (
    <div className="flex w-full max-w-lg flex-col items-start gap-3">
      <div className="relative w-full">
        {/* A section with a name and a Tab stop, so that the keyboard can scroll it. */}
        <section
          ref={ref}
          aria-label="Build log"
          // biome-ignore lint/a11y/noNoninteractiveTabindex: what scrolls must be reachable
          tabIndex={0}
          className="h-56 overflow-y-auto rounded-lg border border-border bg-card focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          <ol ref={contentRef} className="flex flex-col gap-1 p-4 font-mono text-xs">
            {Array.from({ length: count }, (_, index) => {
              const { time, text } = lineAt(index);
              return (
                <li key={`${time} ${text}`} className="flex gap-3">
                  <span className="shrink-0 text-muted-foreground tabular-nums">{time}</span>
                  <span className="min-w-0">{text}</span>
                </li>
              );
            })}
          </ol>
        </section>
        {unread > 0 && (
          <Button
            size="sm"
            className="absolute inset-x-0 bottom-3 mx-auto w-fit rounded-full shadow-md"
            onClick={() => {
              scrollToEnd();
              // The button goes away, and the focus must not go with it.
              viewport.current?.focus({ preventScroll: true });
            }}
          >
            <ArrowDown aria-hidden="true" />
            {unread} new
          </Button>
        )}
      </div>
      <Button variant="outline" size="sm" onClick={() => setRunning(!running)}>
        {running ? "Pause the build" : "Go on with the build"}
      </Button>
    </div>
  );
}
