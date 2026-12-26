"use client";

import { Button, SplitText } from "glowyx-ui";
import { useState } from "react";

const orders = ["start", "center", "end", "edges", "scattered"] as const;

export default function SplitTextOrders() {
  const [plays, setPlays] = useState(0);

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-6">
      <dl className="flex w-full flex-col gap-3">
        {orders.map((order) => (
          <div key={order} className="flex flex-wrap items-baseline justify-between gap-x-4">
            <dt className="text-muted-foreground text-sm">{order}</dt>
            <dd className="font-extrabold font-stretch-expanded text-3xl tracking-tight">
              <SplitText key={plays} order={order} stagger={0.08}>
                Daybreak
              </SplitText>
            </dd>
          </div>
        ))}
      </dl>
      <Button
        variant="outline"
        size="sm"
        className="motion-reduce:hidden"
        onClick={() => setPlays(plays + 1)}
      >
        Play again
      </Button>
    </div>
  );
}
