"use client";

import { LiveValue } from "glowyx-ui";
import { useEffect, useState } from "react";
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
  const [value, setValue] = useState(first[state]);

  // Only a value that changes is marked. This one keeps its mark, so that it can be looked at.
  useEffect(() => {
    if (state !== "up" && state !== "down") return;
    const timer = setTimeout(() => setValue(104.2), 50);
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <LiveValue
      value={value}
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
