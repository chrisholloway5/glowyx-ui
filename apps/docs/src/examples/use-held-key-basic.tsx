"use client";

import { Button, Toggle, useHeldKey } from "glowyx-ui";
import { Copy, MoveRight } from "lucide-react";
import { useState } from "react";

const PLACES = 6;

export default function UseHeldKeyBasic() {
  const [cards, setCards] = useState([0]);
  const [keep, setKeep] = useState(false);
  // The toggle does the same for whoever can't hold a key, or has no keyboard.
  const copies = useHeldKey("alt") || keep;

  const last = cards.at(-1) ?? 0;
  const next = () => {
    if (last === PLACES - 1) setCards([0]);
    else setCards(copies ? [...cards, last + 1] : [...cards.slice(0, -1), last + 1]);
  };

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <ol className="grid grid-cols-6 gap-2" aria-label="Places">
        {Array.from({ length: PLACES }, (_, place) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: a place is its number.
            key={place}
            className="aspect-3/4 rounded-md border border-border border-dashed p-1"
          >
            {cards.includes(place) && (
              <span className="block size-full rounded-sm bg-primary shadow-sm forced-colors:bg-[Highlight]">
                <span className="sr-only">Card</span>
              </span>
            )}
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-2">
        <Button className="min-w-32" onClick={next}>
          {copies ? (
            <Copy aria-hidden="true" />
          ) : (
            <MoveRight aria-hidden="true" className="rtl:rotate-180" />
          )}
          {copies ? "Duplicate" : "Move"}
        </Button>
        <Toggle pressed={keep} onPressedChange={setKeep}>
          Leave a copy
        </Toggle>
      </div>
      <p className="text-muted-foreground text-sm">Hold Alt, or Option on a Mac, to duplicate.</p>
    </div>
  );
}
