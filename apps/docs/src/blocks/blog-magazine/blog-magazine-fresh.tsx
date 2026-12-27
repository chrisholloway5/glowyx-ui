"use client";

import { cn } from "cn";
import { Button, buttonVariants, useInterval } from "glowyx-ui";
import { type ReactNode, useState } from "react";
import { countSince } from "./blog-magazine-sample";
import { labels as ourLabels } from "./blog-magazine-words";

/** Every two minutes, and not while the tab is hidden. */
const EVERY = 120_000;
/** So many are likely when the first are offered: their words get this much room. */
const FEW = 12;

export interface BlogMagazineFreshProps {
  /** When the page was put together, and the same as people read it. */
  since: string;
  time: string;
  /** How many the server knows of. */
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
  // What was found belongs to one state of the page. After a refresh without a new load it is out of date.
  const [found, setFound] = useState({ since, count: 0 });
  const count = Math.max(atFirst, found.since === since ? found.count : 0);
  useInterval(
    async () => {
      try {
        setFound({ since, count: await ask(since) });
      } catch {
        // Without a connection the page is as good as it was. The next turn asks again.
      }
    },
    EVERY,
    { whenHidden: "pause" },
  );

  const row = "flex min-h-9 min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm/5 tabular-nums";
  return (
    // What isn't said now lies unseen in the same place: the page below stays where it is in any font and language.
    <div className="grid min-w-0 max-w-full grid-cols-1 *:col-start-1 *:row-start-1">
      <div aria-hidden="true" className={cn(row, "invisible print:hidden")}>
        <span className="min-w-0" suppressHydrationWarning>
          {count > 0 ? children : labels.fresh(FEW, time)}
        </span>
        {count === 0 && (
          <span className={buttonVariants({ size: "sm", variant: "outline" })}>{labels.show}</span>
        )}
      </div>
      <div className={cn(row, "@2xl:justify-self-end")}>
        <p role="status" className="min-w-0 text-muted-foreground" suppressHydrationWarning>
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
    </div>
  );
}
