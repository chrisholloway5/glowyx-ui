"use client";

import { BackToTop, Button } from "glowyx-ui";
import { useRef, useState } from "react";

export default function BackToTopLabel() {
  const area = useRef<HTMLElement>(null);
  const [count, setCount] = useState(20);
  return (
    <section
      ref={area}
      aria-label="Deliveries"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keys have to reach it
      tabIndex={0}
      className="h-80 w-full max-w-md overflow-y-auto rounded-xl border border-border focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <ul className="divide-y divide-border px-5">
        {Array.from({ length: count }, (_, i) => `Delivery ${1240 - i}`).map((name) => (
          <li key={name} className="flex justify-between py-3 text-sm">
            {name}
            <span className="text-muted-foreground">Signed for</span>
          </li>
        ))}
      </ul>
      <div className="flex justify-center py-4">
        <Button variant="outline" size="sm" onClick={() => setCount((now) => now + 20)}>
          Show older ones
        </Button>
      </div>
      <BackToTop
        target={area}
        variant="label"
        align="center"
        size="sm"
        showAfter={1}
        label="Newest first"
      />
    </section>
  );
}
