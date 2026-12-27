"use client";

import { Slider, SliderLabel, SliderValue, useThrottledCallback } from "glowyx-ui";
import { useState } from "react";

const euros = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});
const priceOf = (guests: number) => 180 + guests * 24;

export default function UseThrottledCallbackBasic() {
  const [guests, setGuests] = useState(20);
  const [offer, setOffer] = useState({ guests: 20, asked: 0 });

  // Keeps up while the slider moves, and always ends on the last value.
  const ask = useThrottledCallback((next: number) => {
    setOffer({ guests: next, asked: offer.asked + 1 });
  }, 250);

  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <Slider
        value={guests}
        min={2}
        max={80}
        onValueChange={(next) => {
          setGuests(next);
          ask(next);
        }}
      >
        <SliderLabel>Guests</SliderLabel>
        <SliderValue />
      </Slider>
      <div className="flex items-baseline justify-between gap-4 rounded-lg border border-border p-4">
        <p className="text-sm">Dinner for {offer.guests}</p>
        <p className="font-semibold text-2xl tabular-nums" suppressHydrationWarning>
          {euros.format(priceOf(offer.guests))}
        </p>
      </div>
      <p className="text-muted-foreground text-sm">Prices asked for: {offer.asked}</p>
    </div>
  );
}
