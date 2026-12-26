"use client";

import { Button, ViewSwap, ViewSwapPanel } from "glowyx-ui";
import { useState } from "react";
import type { CombinationOf } from "../content/item.ts";
import type viewSwap from "../content/items/view-swap.ts";

/** Slower than usual, so that people can compare them. */
export default function ViewSwapVariant({ variant }: CombinationOf<typeof viewSwap>) {
  const [second, setSecond] = useState(false);
  return (
    <div className="flex w-44 flex-col items-center gap-3">
      <ViewSwap
        value={second ? "second" : "first"}
        variant={variant}
        duration={0.6}
        className="w-full rounded-md bg-muted px-4 py-3 text-center text-sm"
      >
        <ViewSwapPanel value="first">Bring your own cup</ViewSwapPanel>
        <ViewSwapPanel value="second">The coffee is on us</ViewSwapPanel>
      </ViewSwap>
      <Button size="sm" variant="outline" onClick={() => setSecond(!second)}>
        {second ? "Back" : "Next"}
      </Button>
    </div>
  );
}
