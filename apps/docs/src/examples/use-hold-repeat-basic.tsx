"use client";

import { Button, useDebouncedValue, useHoldRepeat } from "glowyx-ui";
import { Minus, Plus } from "lucide-react";
import { useState } from "react";

const least = 1;
const most = 40;

export default function UseHoldRepeatBasic() {
  const [guests, setGuests] = useState(4);
  // Said once it has come to rest: a region that changes ten times a second is noise.
  const settled = useDebouncedValue(guests, 400);

  function step(by: number) {
    const next = guests + by;
    if (next < least || next > most) return false;
    setGuests(next);
  }
  const fewer = useHoldRepeat(() => step(-1));
  const more = useHoldRepeat(() => step(1));

  return (
    <div className="flex flex-col items-center gap-2">
      <p className="text-muted-foreground text-sm">Guests for supper, up to {most}</p>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" aria-label="One guest fewer" {...fewer}>
          <Minus aria-hidden />
        </Button>
        <span className="w-14 text-center font-semibold text-2xl tabular-nums">{guests}</span>
        <Button variant="outline" size="icon" aria-label="One guest more" {...more}>
          <Plus aria-hidden />
        </Button>
      </div>
      <p role="status" className="sr-only">
        {settled} guests
      </p>
    </div>
  );
}
