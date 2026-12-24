"use client";

import { Button, LoadState } from "glowyx-ui";
import { useState } from "react";

const rates = [
  ["Euro", "1.00"],
  ["US dollar", "1.09"],
  ["Pound", "0.84"],
];

export default function LoadStateStale() {
  const [status, setStatus] = useState<"success" | "error">("success");
  const [fetching, setFetching] = useState(false);
  const [tries, setTries] = useState(0);

  /** The first try fails here, and the second one works. */
  function refresh() {
    setFetching(true);
    setTimeout(() => {
      setFetching(false);
      setStatus(tries % 2 === 0 ? "error" : "success");
      setTries(tries + 1);
    }, 1200);
  }

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-4">
      <Button variant="outline" size="sm" onClick={refresh}>
        Refresh
      </Button>
      <LoadState
        label="Rates"
        status={status}
        refetching={fetching}
        onRetry={refresh}
        className="w-full pt-2"
      >
        <dl className="divide-y divide-border text-sm">
          {rates.map(([currency, rate]) => (
            <div key={currency} className="flex justify-between py-2.5">
              <dt>{currency}</dt>
              <dd className="tabular-nums">{rate}</dd>
            </div>
          ))}
        </dl>
      </LoadState>
    </div>
  );
}
