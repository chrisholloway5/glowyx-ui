"use client";

import { Label, Switch, useStableCallback } from "glowyx-ui";
import { type RefObject, useEffect, useRef, useState } from "react";

/** Calls `onPressOutside` for each press that isn't in the element. */
function usePressOutside(ref: RefObject<Element | null>, onPressOutside?: () => void) {
  const report = useStableCallback(onPressOutside);
  useEffect(() => {
    const listen = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) report();
    };
    document.addEventListener("pointerdown", listen);
    return () => document.removeEventListener("pointerdown", listen);
  }, [ref, report]);
}

export default function UseStableCallbackProp() {
  const card = useRef<HTMLDivElement>(null);
  const [counting, setCounting] = useState(true);
  const [presses, setPresses] = useState(0);
  usePressOutside(card, counting ? () => setPresses(presses + 1) : undefined);
  return (
    <div
      ref={card}
      className="flex w-full max-w-sm flex-col gap-4 rounded-lg border border-border bg-card p-4 text-card-foreground"
    >
      <p className="text-sm">
        Presses outside this card: <span className="font-medium tabular-nums">{presses}</span>
      </p>
      <Label>
        <Switch checked={counting} onCheckedChange={setCounting} /> Count them
      </Label>
    </div>
  );
}
