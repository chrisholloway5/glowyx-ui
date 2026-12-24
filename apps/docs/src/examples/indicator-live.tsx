"use client";

import { Button, Indicator } from "glowyx-ui";
import { ShoppingBagIcon } from "lucide-react";
import { useState } from "react";

export default function IndicatorLive() {
  const [count, setCount] = useState(9);

  return (
    <div className="flex flex-wrap items-center gap-6">
      {/* live: a screen reader hears of the new number, ten seconds apart at least. */}
      <Indicator live count={count} tone="brand" label={`${count} things in your bag`}>
        <Button variant="secondary" size="icon-lg" aria-label="Bag">
          <ShoppingBagIcon />
        </Button>
      </Indicator>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => setCount(count + 1)}>
          Add one
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setCount(0)}>
          Empty the bag
        </Button>
      </div>
    </div>
  );
}
