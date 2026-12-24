"use client";

import { Button, useHydrated } from "glowyx-ui";
import { useState } from "react";

export default function UseHydratedDisabled() {
  const hydrated = useHydrated();
  const [seats, setSeats] = useState(0);
  return (
    <div className="flex flex-col items-start gap-3">
      <Button disabled={!hydrated} onClick={() => setSeats(seats + 1)}>
        Reserve a seat
      </Button>
      <p role="status" className="text-muted-foreground text-sm">
        {seats === 0 ? "No seat reserved yet." : `Seats reserved: ${seats}`}
      </p>
    </div>
  );
}
