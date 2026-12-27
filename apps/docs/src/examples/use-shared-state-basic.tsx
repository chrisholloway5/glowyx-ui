"use client";

import { Button, createSharedState, useSharedState } from "glowyx-ui";

// Outside of components, so a socket's handler or a router may write to the same one.
const seats = createSharedState(2);

function Seats() {
  const [left] = useSharedState(seats);
  return (
    <p className="rounded-lg border border-border bg-muted px-3 py-2 text-sm">
      <strong className="text-foreground">{left}</strong> seats left for the 14:30 ferry.
    </p>
  );
}

export default function UseSharedStateBasic() {
  const [, setSeats] = useSharedState(seats);

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Seats />
      <div className="flex gap-2">
        <Button onClick={() => setSeats((now) => Math.max(0, now - 1))}>Book a seat</Button>
        <Button variant="outline" onClick={() => setSeats((now) => now + 1)}>
          Let one go
        </Button>
      </div>
    </div>
  );
}
