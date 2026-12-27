"use client";

import { Button, createSharedState, useSharedState } from "glowyx-ui";

// Outside of components, so a socket's handler or a router may write to the same one.
const seats = createSharedState(2);

function Seats() {
  const [left] = useSharedState(seats);
  return (
    <p role="status" className="rounded-lg border border-border bg-muted px-3 py-2 text-sm">
      <strong>{left}</strong> seats left for the 14:30 ferry.
    </p>
  );
}

function Book() {
  // Only whether one is left: this button isn't drawn again for the other changes.
  const [isFull] = useSharedState(seats, (left) => left === 0);
  return (
    <Button
      disabled={isFull}
      focusableWhenDisabled
      onClick={() => seats.set((left) => Math.max(0, left - 1))}
    >
      {isFull ? "Sold out" : "Book a seat"}
    </Button>
  );
}

export default function UseSharedStateBasic() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Seats />
      <div className="flex gap-2">
        <Book />
        <Button variant="outline" onClick={() => seats.set((left) => left + 1)}>
          Give one back
        </Button>
      </div>
    </div>
  );
}
