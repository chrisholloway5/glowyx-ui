"use client";

import { Button, useTween } from "glowyx-ui";
import { useState } from "react";

interface Line {
  id: number;
  what: string;
  cost: number;
}

const first: Line[] = [
  { id: 1, what: "Design", cost: 1200 },
  { id: 2, what: "Build", cost: 3400 },
];

const money = (amount: number) => `£${amount.toLocaleString("en-GB")}`;

export default function UseTweenBasic() {
  const [lines, setLines] = useState(first);
  const [next, setNext] = useState(3);
  const total = lines.reduce((sum, line) => sum + line.cost, 0);
  const shown = useTween(total, { duration: 600 });

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <ul className="rounded-lg border border-border text-sm">
        {lines.map((line) => (
          <li
            key={line.id}
            className="flex items-center justify-between gap-4 border-border border-t px-4 py-3 first:border-t-0"
          >
            {line.what}
            <span className="tabular-nums" suppressHydrationWarning>
              {money(line.cost)}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setLines([...lines, { id: next, what: `Extra work ${next - 2}`, cost: 500 }]);
            setNext(next + 1);
          }}
        >
          Add a line
        </Button>
        <p role="status" className="flex items-baseline gap-2">
          <span className="text-muted-foreground text-sm">Total</span>
          {/* A screen reader is told the new sum once, and nothing of the way to it. */}
          <span
            aria-hidden="true"
            className="text-2xl font-semibold tabular-nums"
            suppressHydrationWarning
          >
            {money(Math.round(shown))}
          </span>
          <span className="sr-only" suppressHydrationWarning>
            {money(total)}
          </span>
        </p>
      </div>
    </div>
  );
}
