"use client";

import { useScrollSync } from "glowyx-ui";
import { useRef } from "react";

const parts = [
  ["Rye bread", "Two loaves, a day and a night of waiting, and ten minutes of work."],
  ["The evening before", "Stir 200 g of rye flour, 200 g of water and a spoon of sourdough."],
  ["In the morning", "Add 400 g of rye flour, 300 g of water, 12 g of salt and the seeds."],
  ["The tins", "Butter two tins. Fill them by half, and smooth the tops with a wet spoon."],
  ["Rising", "Leave them under a cloth for three hours, until small cracks show."],
  ["Baking", "Ten minutes at 240 degrees, then fifty at 190. Turn the tins once."],
  ["Cooling", "Take the loaves out of the tins, and wait until the next day to cut them."],
  ["Keeping", "In a paper bag a loaf keeps for a week. Sliced, it freezes well."],
];

const box =
  "h-72 min-w-0 flex-1 overflow-y-auto rounded-lg border border-border p-4 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring";

export default function UseScrollSyncBasic() {
  const source = useRef<HTMLTextAreaElement>(null);
  const preview = useRef<HTMLElement>(null);
  useScrollSync([source, preview]);

  return (
    <div className="flex w-full max-w-2xl gap-3">
      <textarea
        ref={source}
        aria-label="Text"
        readOnly
        className={`${box} resize-none bg-muted font-mono text-xs leading-5`}
        value={parts.map(([title, text]) => `## ${title}\n\n${text}`).join("\n\n")}
      />
      <section
        ref={preview}
        aria-label="Preview"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keys have to reach it
        tabIndex={0}
        className={`${box} flex flex-col gap-6 bg-card text-card-foreground`}
      >
        {parts.map(([title, text]) => (
          <div key={title}>
            <h3 className="mb-2 font-semibold text-xl">{title}</h3>
            <p className="leading-7">{text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
