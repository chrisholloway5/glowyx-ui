"use client";

import { IconButton, Prose, ScrollProgress } from "glowyx-ui";
import { ArrowRightIcon } from "lucide-react";
import { useRef, useState } from "react";

const chapters = [
  {
    title: "The keys",
    text: [
      "Mr Alder had kept the keys of the museum for thirty years, and in all that time he had lost only one, which opened nothing.",
      "It turned up on a Monday, on the floor of the room with the clocks, where he had swept the evening before.",
      "He tried it on every door, from the cellar to the roof. Then he sat down on the stairs, for there was one lock he hadn't thought of, and it was in his own kitchen.",
    ],
  },
  {
    title: "The kitchen",
    text: [
      "The cupboard had been there when he moved in. Its door was painted shut, and he had hung a calendar on it, and another one every year.",
      "Under the calendars the wood was still blue. The key went in without a sound, as if somebody had oiled the lock last week.",
      "Inside was a shelf, and on the shelf a clock, and the clock was going. It was eleven minutes slow. He put it right before he did anything else.",
    ],
  },
];

export default function ScrollProgressRing() {
  const area = useRef<HTMLElement>(null);
  const [number, setNumber] = useState(0);
  const chapter = chapters[number % chapters.length];
  return (
    <div className="w-full max-w-md overflow-hidden rounded-xl border border-border">
      <section
        ref={area}
        aria-label="A story"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keys have to reach it
        tabIndex={0}
        className="h-64 overflow-y-auto focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset"
      >
        <Prose className="p-6">
          <h2>{chapter?.title}</h2>
          {chapter?.text.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </Prose>
      </section>
      <div className="flex items-center justify-between border-border border-t px-6 py-3">
        <span className="text-muted-foreground text-sm">
          Chapter {(number % chapters.length) + 1} of {chapters.length}
        </span>
        <ScrollProgress target={area} variant="ring" label="Chapter read">
          <IconButton
            label="Next chapter"
            variant="ghost"
            className="rounded-full"
            onClick={() => {
              setNumber((now) => now + 1);
              area.current?.scrollTo({ top: 0 });
            }}
          >
            <ArrowRightIcon className="rtl:-scale-x-100" />
          </IconButton>
        </ScrollProgress>
      </div>
    </div>
  );
}
