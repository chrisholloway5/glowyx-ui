"use client";

import { Button, Input, useTextFinder } from "glowyx-ui";
import { useRef, useState } from "react";

const events = [
  "Order 1042 was paid by card",
  "Order 1043 was cancelled",
  "Order 1042 left the warehouse",
  "Refund for order 1043 was sent",
  "Order 1044 was paid by invoice",
  "Order 1042 arrived",
];

export default function UseTextFinderLive() {
  const log = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState("paid");
  const [shown, setShown] = useState(4);
  const { count, supported } = useTextFinder(log, query);

  const lines = Array.from({ length: shown }, (_, i) => ({
    time: `09:${String(10 + i * 3).padStart(2, "0")}`,
    text: events[i % events.length],
  }));

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="search"
          aria-label="Mark in the log"
          className="min-w-0 flex-[1_1_8rem]"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <Button
          variant="outline"
          disabled={shown === 16}
          focusableWhenDisabled
          onClick={() => setShown(shown + 1)}
        >
          Add a line
        </Button>
      </div>
      <ul
        ref={log}
        className="flex flex-col gap-1 rounded-lg border border-border px-4 py-3 text-sm"
      >
        {lines.map(({ time, text }) => (
          <li key={time}>
            <span className="text-muted-foreground tabular-nums">{time}</span> {text}
          </li>
        ))}
      </ul>
      <output className="text-muted-foreground text-sm">
        {query.trim() && `${count} ${count === 1 ? "place" : "places"}`}
        {query.trim() && !supported && ", which this browser can't mark"}
      </output>
    </div>
  );
}
