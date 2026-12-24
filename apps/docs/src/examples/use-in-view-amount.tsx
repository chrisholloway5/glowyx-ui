"use client";

import { ScrollArea, useInView } from "glowyx-ui";
import { useRef, useState } from "react";

export default function UseInViewAmount() {
  const page = useRef<HTMLDivElement>(null);
  const advert = useRef<HTMLElement>(null);
  const [views, setViews] = useState(0);
  const inView = useInView(advert, {
    root: page,
    amount: 0.5,
    onInViewChange: (inView) => {
      if (inView) setViews((views) => views + 1);
    },
  });
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <p className="text-muted-foreground text-sm">
        Seen by half: <span className="font-medium text-foreground tabular-nums">{views}</span>{" "}
        {views === 1 ? "time" : "times"}
      </p>
      <ScrollArea
        viewportRef={page}
        aria-label="An article with an advert"
        className="h-48 w-full rounded-lg border border-border"
      >
        <div className="flex flex-col gap-4 p-4 text-sm leading-6">
          <p>
            Tomatoes want warmth at their roots before anything else. Wait until the nights stay
            above ten degrees, then plant them deeper than they stood in the pot.
          </p>
          <p>
            Water in the morning, and only the soil. Wet leaves at night are how the blight gets in.
          </p>
          <aside
            ref={advert}
            aria-label="Advert"
            className={`flex h-28 flex-col justify-center rounded-md border p-4 transition-colors motion-reduce:transition-none ${inView ? "border-primary bg-primary/10 text-foreground" : "border-border bg-muted text-muted-foreground"}`}
          >
            <span className="font-medium">Seeds for a late summer</span>
            <span>Twelve kinds, posted this week.</span>
          </aside>
          <p>
            Pinch out the side shoots once a week. By August the plant should be one stem with six
            trusses, and all its strength in the fruit.
          </p>
        </div>
      </ScrollArea>
    </div>
  );
}
