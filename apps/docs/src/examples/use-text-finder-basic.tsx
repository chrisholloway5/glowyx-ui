"use client";

import { Button, Input, useTextFinder } from "glowyx-ui";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useRef, useState } from "react";

const terms = [
  {
    title: "Borrowing",
    text: [
      "Anyone with a library card may borrow up to thirty items at a time. Loans last six weeks and can be renewed twice, as long as nobody else is waiting for the item.",
      "A card belongs to one person. Bring proof of address to the desk to get one, and tell us when your address changes so that notices reach you.",
    ],
  },
  {
    title: "Late items",
    text: [
      "After six weeks an item is late, and a week later you get a notice. After ten weeks we charge what a new one costs.",
      "You may pay that at any time and keep the item. If you return it later, you get the money back.",
    ],
  },
  {
    title: "Damaged and lost",
    text: [
      "Tell the desk about damage when you hand an item in. Our library repairs most books itself and charges only for the parts.",
      "For a lost item we charge what a new one costs. Bring it in within a month, and you get the money back.",
    ],
  },
];

export default function UseTextFinderBasic() {
  const text = useRef<HTMLElement>(null);
  const [query, setQuery] = useState("item");
  const { count, index, next, previous } = useTextFinder(text, query);
  const found = count === 0 ? "Not found" : `${index + 1} of ${count}`;

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="search"
          aria-label="Find in the terms"
          className="min-w-0 flex-[1_1_10rem]"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            if (event.shiftKey) previous();
            else next();
          }}
        />
        <output className="min-w-16 text-muted-foreground text-sm tabular-nums">
          {query.trim() && found}
        </output>
        <Button size="icon" variant="outline" aria-label="Previous place" onClick={previous}>
          <ChevronUp aria-hidden="true" />
        </Button>
        <Button size="icon" variant="outline" aria-label="Next place" onClick={next}>
          <ChevronDown aria-hidden="true" />
        </Button>
      </div>
      <section
        ref={text}
        aria-label="Terms"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, also with the keyboard
        tabIndex={0}
        className="h-56 overflow-y-auto rounded-lg border border-border px-4 py-3 text-sm focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        {terms.map((part) => (
          <div key={part.title} className="mb-4 flex flex-col gap-2">
            <h3 className="font-medium">{part.title}</h3>
            {part.text.map((each) => (
              <p key={each} className="text-muted-foreground">
                {each}
              </p>
            ))}
          </div>
        ))}
      </section>
    </div>
  );
}
