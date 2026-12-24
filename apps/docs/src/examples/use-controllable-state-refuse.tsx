"use client";

import { Button, useControllableState } from "glowyx-ui";
import { MinusIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

interface SeatsProps {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
}

function Seats({ value, defaultValue = 1, onValueChange }: SeatsProps) {
  const [seats, setSeats] = useControllableState({ value, defaultValue, onValueChange });
  return (
    <fieldset aria-label="Seats" className="flex items-center gap-1">
      <Button
        variant="outline"
        size="icon"
        aria-label="One less"
        focusableWhenDisabled
        disabled={seats === 1}
        onClick={() => setSeats((last) => last - 1)}
      >
        <MinusIcon aria-hidden />
      </Button>
      <output className="min-w-9 text-center font-medium tabular-nums">{seats}</output>
      <Button
        variant="outline"
        size="icon"
        aria-label="One more"
        onClick={() => setSeats((last) => last + 1)}
      >
        <PlusIcon aria-hidden />
      </Button>
    </fieldset>
  );
}

export default function UseControllableStateRefuse() {
  const [seats, setSeats] = useState(3);
  const [refused, setRefused] = useState(false);

  function change(next: number) {
    setRefused(next > 4);
    // Not taken over, so the control goes on showing 4.
    if (next <= 4) setSeats(next);
  }

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-medium text-sm">Seats for the concert</p>
        <Seats value={seats} onValueChange={change} />
      </div>
      <p role="status" className="min-h-10 text-muted-foreground text-sm">
        {refused && "Four seats are the most for one order. Call us for a larger group."}
      </p>
    </div>
  );
}
