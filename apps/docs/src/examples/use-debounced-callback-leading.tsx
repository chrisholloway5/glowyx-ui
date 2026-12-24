"use client";

import { Button, useDebouncedCallback } from "glowyx-ui";
import { useState } from "react";

export default function UseDebouncedCallbackLeading() {
  const [presses, setPresses] = useState(0);
  const [rings, setRings] = useState(0);

  const ring = useDebouncedCallback(() => setRings(rings + 1), 1000, {
    leading: true,
    trailing: false,
  });

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <Button
        onClick={() => {
          setPresses(presses + 1);
          ring();
        }}
      >
        Ring the bell
      </Button>
      <p className="text-muted-foreground text-sm">
        Presses: {presses}. The bell rang: {rings}
      </p>
      <p className="max-w-xs text-sm">
        It rings on the first press, and again only after a second without one.
      </p>
    </div>
  );
}
