"use client";

import { Button, useTwoFingers } from "glowyx-ui";
import { useRef, useState } from "react";

const clamp = (size: number) => Math.min(4, Math.max(1, size));

export default function UseTwoFingersBasic() {
  const [size, setSize] = useState(1);
  const from = useRef(1);
  const { fingerProps } = useTwoFingers({
    pan: true,
    onStart: () => {
      from.current = size;
    },
    onMove: ({ scale }) => setSize(clamp(from.current * scale)),
  });

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div
        {...fingerProps}
        className="grid h-56 place-items-center overflow-hidden rounded-lg border border-border bg-muted"
      >
        <p className="font-semibold text-4xl" style={{ scale: size }}>
          Aa
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => setSize(clamp(size / 1.25))}>
          Smaller
        </Button>
        <Button variant="outline" size="sm" onClick={() => setSize(clamp(size * 1.25))}>
          Larger
        </Button>
        <p role="status" className="text-muted-foreground text-sm tabular-nums">
          {Math.round(size * 100)}%
        </p>
      </div>
    </div>
  );
}
