"use client";

import { Button, useTwoFingers } from "glowyx-ui";
import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  RotateCcwIcon,
  RotateCwIcon,
} from "lucide-react";
import { useRef, useState } from "react";

const start = { x: 0, y: 0, angle: 0 };

/** What two fingers do in one go, step by step. */
const steps = [
  { name: "Turn left", Icon: RotateCcwIcon, by: { angle: -15 } },
  { name: "Turn right", Icon: RotateCwIcon, by: { angle: 15 } },
  { name: "Move left", Icon: ArrowLeftIcon, by: { x: -20 } },
  { name: "Move right", Icon: ArrowRightIcon, by: { x: 20 } },
  { name: "Move up", Icon: ArrowUpIcon, by: { y: -20 } },
  { name: "Move down", Icon: ArrowDownIcon, by: { y: 20 } },
];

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
        {/* Left stays on the left, also where the writing begins on the right. */}
        <div dir="ltr" className="flex flex-wrap gap-2">
          {steps.map(({ name, Icon, by: { x = 0, y = 0, angle = 0 } }) => (
            <Button
              key={name}
              variant="outline"
              size="icon-sm"
              aria-label={name}
              onClick={() => setCard({ x: card.x + x, y: card.y + y, angle: card.angle + angle })}
            >
              <Icon />
            </Button>
          ))}
        </div>
        <Button variant="ghost" size="sm" onClick={() => setCard(start)}>
          Put it back
        </Button>
      </div>
    </div>
  );
}
