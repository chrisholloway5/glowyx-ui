"use client";

import { LoadMore } from "glowyx-ui";
import { useLayoutEffect, useRef, useState } from "react";

const messages = [
  "Has anyone got the key to the shed?",
  "It hangs behind the door, second hook.",
  "Found it. The mower is out of petrol again.",
  "I'll bring some on Thursday.",
  "Could you also bring the long ladder?",
  "Yes, if it fits on the bike.",
  "Then rather the short one.",
  "The apples on the south side are ripe.",
  "All of them? Last year we had 40 kilos.",
  "More, I think. We need boxes.",
  "The bakery gives them away on Fridays.",
  "Good, I'll ask. Who has time on Saturday?",
  "I do, from ten.",
  "Me too, and I'll bring coffee.",
  "Then Saturday at ten, whatever the weather.",
];

export default function LoadMoreOlder() {
  const [from, setFrom] = useState(9);
  const box = useRef<HTMLElement>(null);

  // A conversation begins at its lower end.
  useLayoutEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, []);

  return (
    <section
      ref={box}
      aria-label="Messages"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls has to be reached by keyboard
      tabIndex={0}
      className="relative h-72 w-full max-w-sm overflow-y-auto rounded-xl border border-border bg-card px-4 pb-4 text-card-foreground focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <LoadMore
        at="start"
        variant="text"
        hasMore={from > 0}
        labels={{ load: "Earlier messages", end: "The conversation begins here" }}
        onLoadMore={async () => {
          await new Promise((done) => setTimeout(done, 800));
          setFrom((from) => Math.max(0, from - 5));
        }}
      />
      <ol className="flex flex-col gap-2">
        {messages.slice(from).map((text, i) => (
          <li
            key={text}
            className="max-w-[85%] rounded-2xl bg-muted px-4 py-2 text-sm"
            style={{ alignSelf: (from + i) % 2 ? "flex-end" : "flex-start" }}
          >
            {text}
          </li>
        ))}
      </ol>
    </section>
  );
}
