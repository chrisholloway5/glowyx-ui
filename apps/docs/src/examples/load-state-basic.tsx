"use client";

import { LoadState, type LoadStateProps, SegmentedControl, SegmentedControlItem } from "glowyx-ui";
import { useState } from "react";

const orders = [
  { id: "#1042", customer: "Ana Silva", amount: "$120.00" },
  { id: "#1041", customer: "Ben Okafor", amount: "$64.50" },
  { id: "#1040", customer: "Chloé Martin", amount: "$210.00" },
];

const states: Record<string, Pick<LoadStateProps, "status" | "isEmpty">> = {
  Loading: { status: "pending" },
  Loaded: { status: "success" },
  Empty: { status: "success", isEmpty: true },
  Failed: { status: "error" },
};

export default function LoadStateBasic() {
  const [state, setState] = useState("Loaded");
  const [round, setRound] = useState(0);

  function pick(next: string) {
    setState(next);
    // An error stays while a new try runs. Here the skeleton is to be seen.
    if (next === "Loading") setRound(round + 1);
  }

  /** The button shows that it works until the promise is settled. */
  async function retry() {
    await new Promise((done) => setTimeout(done, 1200));
    setState("Loaded");
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-5">
      <SegmentedControl aria-label="State" value={state} onValueChange={pick}>
        {Object.keys(states).map((name) => (
          <SegmentedControlItem key={name} value={name}>
            {name}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <LoadState
        key={round}
        label="Orders"
        {...(states[state] ?? { status: "success" })}
        rows={3}
        // Or the last orders would stay when a load fails.
        keepContent={false}
        onRetry={retry}
        className="min-h-48"
      >
        <ul className="text-sm">
          {orders.map((order) => (
            <li key={order.id} className="flex gap-4 py-2.5">
              <span className="text-muted-foreground tabular-nums">{order.id}</span>
              <span className="flex-1">{order.customer}</span>
              <span className="tabular-nums">{order.amount}</span>
            </li>
          ))}
        </ul>
      </LoadState>
    </div>
  );
}
