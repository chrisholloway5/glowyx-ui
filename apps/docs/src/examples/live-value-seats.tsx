"use client";

import { Button, LiveValue } from "glowyx-ui";
import { useState } from "react";

export default function LiveValueSeats() {
  const [seats, setSeats] = useState(12);

  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
      <p className="text-muted-foreground">
        {/* Fewer seats is neither good nor bad, so both ways have one colour. */}
        <LiveValue
          value={seats}
          mark="arrow"
          good="neither"
          size="lg"
          label="Seats left"
          announce="changes"
          className="text-foreground"
        />{" "}
        seats left in the 19:30 show
      </p>
      <div className="flex gap-2">
        <Button variant="outline" disabled={seats === 0} onClick={() => setSeats(seats - 1)}>
          Book one
        </Button>
        <Button variant="outline" disabled={seats === 12} onClick={() => setSeats(seats + 1)}>
          Give one back
        </Button>
      </div>
    </div>
  );
}
