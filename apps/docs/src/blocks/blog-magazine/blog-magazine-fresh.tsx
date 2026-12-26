"use client";

import { Button, useInterval } from "glowyx-ui";
import { type ReactNode, useState } from "react";
import { labels as ourLabels } from "./blog-magazine-data";

/** Every two minutes, and not while the tab is hidden. */
const EVERY = 120_000;

/**
 * How many pieces have come out since then. A sample that finds none: ask your own server, such as
 * `fetch("/api/pieces/count?since=" + since)`.
 */
const countSince: (since: string) => Promise<number> = async () => 0;

export interface BlogMagazineFreshProps {
  /** When the page was put together, and the same as people read it. */
  since: string;
  time: string;
  /** How many there are at the start. */
  count: number;
  ask?: (since: string) => Promise<number>;
  labels?: Partial<typeof ourLabels>;
  /** What stands there as long as there are none. */
  children: ReactNode;
}

/** How old the page is, and once more has come out, how much. Nothing moves before somebody asks for it. */
export function BlogMagazineFresh({
  since,
  time,
  count: atFirst,
  ask = countSince,
  labels: ownLabels,
  children,
}: BlogMagazineFreshProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const [count, setCount] = useState(atFirst);
  useInterval(
    async () => {
      try {
        const found = await ask(since);
        setCount((before) => Math.max(before, found));
      } catch {
        // Without a connection the page is as good as it was. The next turn asks again.
      }
    },
    EVERY,
    { whenHidden: "pause" },
  );

  return (
    // As high as its button from the start, so that the page below stays where it is.
    <div className="flex min-h-9 min-w-0 max-w-full flex-wrap items-center gap-x-3 gap-y-1">
      <p role="status" className="min-w-0 text-muted-foreground text-sm/5 tabular-nums">
        {count > 0 ? labels.fresh(count, time) : children}
      </p>
      {count > 0 && (
        <Button
          size="sm"
          variant="outline"
          className="print:hidden"
          onClick={() => window.location.reload()}
        >
          {labels.show}
        </Button>
      )}
    </div>
  );
}
