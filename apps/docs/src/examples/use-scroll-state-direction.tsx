"use client";

import { Button, ScrollArea, useScrollState } from "glowyx-ui";
import { useRef } from "react";

const recipes = [
  "Barley soup",
  "Flat bread",
  "Roast carrots",
  "Lentils with lemon",
  "Pickled onions",
  "Potato cakes",
  "Plum tart",
  "Oat biscuits",
];

export default function UseScrollStateDirection() {
  const viewport = useRef<HTMLDivElement>(null);
  const { direction, atEnd } = useScrollState({ target: viewport });
  // It goes on the way down, and comes back on the way up and at the end.
  const away = direction === "forward" && !atEnd;
  return (
    <div className="relative h-64 w-full max-w-sm overflow-hidden rounded-lg border border-border">
      <ScrollArea
        aria-label="Recipes"
        viewportRef={viewport}
        className="h-full **:data-[slot=scroll-area-viewport]:ring-inset"
      >
        <ul className="divide-y divide-border px-4 pb-16 text-sm">
          {recipes.map((recipe) => (
            <li key={recipe} className="py-3">
              {recipe}
            </li>
          ))}
        </ul>
      </ScrollArea>
      {/* It stays while the focus is in it, so that nobody types into something unseen. */}
      <div
        className={`absolute inset-x-0 bottom-0 border-border border-t bg-background p-3 transition-transform focus-within:translate-y-0 motion-reduce:transition-none ${
          away ? "translate-y-full" : ""
        }`}
      >
        <Button size="sm" className="w-full">
          Add a recipe
        </Button>
      </div>
    </div>
  );
}
