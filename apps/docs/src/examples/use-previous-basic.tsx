"use client";

import { Button, Toggle, usePrevious } from "glowyx-ui";
import { ArrowDown, ArrowUp, Minus, Plus, Star } from "lucide-react";
import { useState } from "react";

export default function UsePreviousBasic() {
  const [price, setPrice] = useState(42);
  const [starred, setStarred] = useState(false);
  const before = usePrevious(price);
  const Arrow = before !== undefined && before > price ? ArrowDown : ArrowUp;

  return (
    <div className="flex w-full max-w-xs flex-col gap-4 rounded-lg border border-border bg-card p-4 text-card-foreground">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-muted-foreground text-sm">Ticket to Porto</p>
          <p className="font-semibold text-3xl tabular-nums">€{price}</p>
        </div>
        {/* It renders the card again and leaves the price alone: the line below stays as it is. */}
        <Toggle
          size="icon-sm"
          aria-label="Watch this price"
          pressed={starred}
          onPressedChange={setStarred}
        >
          <Star aria-hidden="true" className={starred ? "fill-current" : ""} />
        </Toggle>
      </div>
      <p role="status" className="flex min-h-5 items-center gap-1 text-muted-foreground text-sm">
        {before === undefined ? (
          "No change yet"
        ) : (
          <>
            <Arrow aria-hidden="true" className="size-4" />
            <span className="tabular-nums">
              {before > price ? "Down" : "Up"} from €{before}
            </span>
          </>
        )}
      </p>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="One euro less"
          onClick={() => setPrice(price - 1)}
        >
          <Minus aria-hidden="true" />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Five euros more"
          onClick={() => setPrice(price + 5)}
        >
          <Plus aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
