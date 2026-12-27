"use client";

import { Toggle, useDoublePress } from "glowyx-ui";
import { Heart } from "lucide-react";
import { useId, useState } from "react";

export default function UseDoublePressBasic() {
  const hint = useId();
  const [liked, setLiked] = useState(false);
  const press = useDoublePress({ onDouble: () => setLiked(true) });

  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-2">
      <button
        type="button"
        {...press}
        aria-describedby={hint}
        className="flex aspect-4/3 w-full items-center justify-center rounded-lg border border-border bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
      >
        Harbour at dawn
      </button>
      <p id={hint} className="text-muted-foreground text-sm">
        Press twice to like it, or press Shift and Enter.
      </p>
      <Toggle variant="outline" pressed={liked} onPressedChange={setLiked}>
        <Heart aria-hidden="true" className={liked ? "fill-current" : undefined} />
        Like
      </Toggle>
    </div>
  );
}
