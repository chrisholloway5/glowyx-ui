"use client";

import { Button, Countdown, CountdownEnd } from "glowyx-ui";

const saturday = new Date();
saturday.setDate(saturday.getDate() + 14 - ((saturday.getDay() + 1) % 7));
saturday.setHours(10, 0, 0, 0);

export default function CountdownFlip() {
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <div>
        <h3 className="font-medium text-lg">The new reading room</h3>
        <p className="text-muted-foreground text-sm">Opens on a Saturday, at ten in the morning</p>
      </div>
      <Countdown to={saturday} variant="flip" aria-label="Until the reading room opens">
        <CountdownEnd>
          <Button render={<a href="#visit" />}>We are open: plan your visit</Button>
        </CountdownEnd>
      </Countdown>
    </div>
  );
}
