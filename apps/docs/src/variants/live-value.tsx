"use client";

import { LiveValue, useInView } from "glowyx-ui";
import { useRef } from "react";
import type { CombinationOf } from "../content/item.ts";
import type liveValue from "../content/items/live-value.ts";

type Look = CombinationOf<typeof liveValue>;

const first: Record<Look["state"], number | null> = {
  still: 104.2,
  up: 96.8,
  down: 112.4,
  stale: 104.2,
  empty: null,
};

export default function LiveValueVariant({ mark, good, size, state }: Look) {
  const ref = useRef<HTMLSpanElement>(null);
  // Only a value that changes while it is seen is marked. It keeps the mark, so that it can be looked at.
  const isSeen = useInView(ref, { once: true });
  const isChanging = state === "up" || state === "down";

  return (
    <LiveValue
      ref={ref}
      // Good and bad differ only once the browser has seen a change, not in the server's HTML.
      data-good={good}
      value={isSeen && isChanging ? 104.2 : first[state]}
      mark={mark}
      good={good}
      size={size}
      hold={3_600_000}
      format={{ style: "currency", currency: "EUR" }}
      locale="en-IE"
      {...(state === "stale" && {
        updatedAt: "2026-12-24T13:00:00Z",
        staleAfter: 30,
        now: "2026-12-24T14:00:00Z",
      })}
    />
  );
}
