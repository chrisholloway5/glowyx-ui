"use client";

import { Button, Toggle, useHeldKey } from "glowyx-ui";
import { Hand } from "lucide-react";
import { type KeyboardEvent, type PointerEvent, useRef, useState } from "react";

const notes = [
  { text: "Paint the shed", x: 24, y: 28 },
  { text: "Order seeds", x: 190, y: 96 },
  { text: "Fix the gate", x: 60, y: 168 },
  { text: "Ask Mira about bees", x: 340, y: 40 },
];
const steps: Record<string, readonly [number, number]> = {
  ArrowLeft: [24, 0],
  ArrowRight: [-24, 0],
  ArrowUp: [0, 24],
  ArrowDown: [0, -24],
};

export default function UseHeldKeyPan() {
  const board = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState({ x: 0, y: 0 });
  const last = useRef({ x: 0, y: 0 });
  const [hand, setHand] = useState(false);
  // Only while the board has the focus, so that Space still presses the buttons.
  const pans = useHeldKey("space", { target: board }) || hand;

  const moveBy = (x: number, y: number) =>
    setAt((before) => ({ x: before.x + x, y: before.y + y }));

  function onKeyDown(event: KeyboardEvent) {
    // The hook prevents nothing. Here Space and the arrows would scroll the page.
    const step = steps[event.key];
    if (event.key === " " || step) event.preventDefault();
    if (step) moveBy(...step);
  }

  function onPointerMove(event: PointerEvent) {
    const { clientX: x, clientY: y } = event;
    // Not movementX, which Safari leaves at 0 for a finger.
    if (pans && event.buttons === 1) moveBy(x - last.current.x, y - last.current.y);
    last.current = { x, y };
  }

  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset is for a form. */}
      <div
        ref={board}
        role="group"
        aria-label="Notes. The arrow keys move the board."
        // biome-ignore lint/a11y/noNoninteractiveTabindex: it is moved with the keyboard.
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          last.current = { x: event.clientX, y: event.clientY };
          if (pans) event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={onPointerMove}
        className={`relative h-64 select-none overflow-hidden rounded-xl border border-border bg-[radial-gradient(var(--border)_1px,transparent_1px)] bg-size-[20px_20px] focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring ${
          pans ? "cursor-grab touch-none active:cursor-grabbing" : ""
        }`}
      >
        <ul dir="ltr" style={{ translate: `${at.x}px ${at.y}px` }}>
          {notes.map(({ text, x, y }) => (
            <li
              key={text}
              style={{ left: `${x / 16}rem`, top: `${y / 16}rem` }}
              className="absolute w-32 rounded-md border border-border bg-card p-3 text-card-foreground text-sm shadow-sm"
            >
              {text}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Toggle pressed={hand} onPressedChange={setHand}>
          <Hand aria-hidden="true" />
          Move the board
        </Toggle>
        <Button variant="ghost" onClick={() => setAt({ x: 0, y: 0 })}>
          Back to the start
        </Button>
      </div>
      <p className="text-muted-foreground text-sm">Press the board, hold Space and drag.</p>
    </div>
  );
}
