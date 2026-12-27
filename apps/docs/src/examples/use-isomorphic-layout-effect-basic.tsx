"use client";

import { Slider, useIsomorphicLayoutEffect } from "glowyx-ui";
import { useRef, useState } from "react";

const pounds = { style: "currency", currency: "GBP", maximumFractionDigits: 0 } as const;
const prices = new Intl.NumberFormat("en-GB", pounds);

export default function UseIsomorphicLayoutEffectBasic() {
  const [price, setPrice] = useState(900);
  const [width, setWidth] = useState<number | null>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const text = `Up to ${prices.format(price)} a month`;

  // Another text has another width, and the bubble has to be in place before it is painted.
  useIsomorphicLayoutEffect(() => {
    if (bubble.current) setWidth(bubble.current.offsetWidth);
  }, [text]);

  const half = `${(width ?? 0) / 2}px`;
  return (
    <div className="flex w-full max-w-sm flex-col gap-2 pt-1">
      <div aria-hidden="true" className="relative h-8 text-sm">
        <div
          ref={bubble}
          className={`absolute top-0 w-max rounded-md bg-foreground px-2.5 py-1 text-background tabular-nums ${width === null ? "invisible" : ""}`}
          style={{
            // Over the thumb, and never past either end.
            insetInlineStart: `clamp(0px, calc(${price / 20}% - ${half}), calc(100% - ${half} * 2))`,
          }}
          suppressHydrationWarning
        >
          {text}
        </div>
      </div>
      <Slider
        aria-label="Highest rent"
        min={0}
        max={2000}
        step={50}
        locale="en-GB"
        format={pounds}
        value={price}
        onValueChange={(value) => setPrice(value as number)}
      />
    </div>
  );
}
