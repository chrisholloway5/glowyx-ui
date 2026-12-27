"use client";

import { Button, useTwoFingers } from "glowyx-ui";
import { useRef, useState } from "react";

const start = { x: 0, y: 0, angle: 0 };

export default function UseTwoFingersTurn() {
  const [card, setCard] = useState(start);
  const from = useRef(start);
  const { fingerProps, active } = useTwoFingers({
    onStart: () => {
      from.current = card;
    },
    onMove: ({ dx, dy, turned }) => {
      const { x, y, angle } = from.current;
      setCard({ x: x + dx, y: y + dy, angle: angle + turned });
    },
  });
  const turn = (by: number) => setCard({ ...card, angle: card.angle + by });

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div
        {...fingerProps}
        className="grid h-64 place-items-center overflow-hidden rounded-lg border border-border bg-muted"
      >
        <div
          className={`rounded-lg border border-border bg-card p-5 text-card-foreground ${active ? "shadow-lg" : "shadow-sm"}`}
          style={{ translate: `${card.x}px ${card.y}px`, rotate: `${card.angle}deg` }}
        >
          <p className="font-medium">Milk, bread, stamps</p>
          <p className="text-muted-foreground text-sm">Take me with two fingers.</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => turn(-15)}>
          Turn left
        </Button>
        <Button variant="outline" size="sm" onClick={() => turn(15)}>
          Turn right
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setCard(start)}>
          Put it back
        </Button>
      </div>
    </div>
  );
}
