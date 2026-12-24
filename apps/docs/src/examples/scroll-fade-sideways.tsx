"use client";

import { ScrollFade, Toggle } from "glowyx-ui";
import { useState } from "react";

const filters = [
  "All",
  "Vegetarian",
  "Under 30 minutes",
  "One pot",
  "Baking",
  "Soups",
  "For guests",
  "Leftovers",
  "Without an oven",
];

export default function ScrollFadeSideways() {
  const [chosen, setChosen] = useState("All");
  return (
    // The room inside is for the focus rings, which the edge would cut off.
    <ScrollFade
      axis="x"
      size={12}
      role="group"
      aria-label="Recipes to show"
      className="flex w-full max-w-md gap-2 p-1 [scrollbar-width:none]"
    >
      {filters.map((filter) => (
        <Toggle
          key={filter}
          variant="outline"
          size="sm"
          pressed={chosen === filter}
          onPressedChange={() => setChosen(filter)}
          className="shrink-0"
        >
          {filter}
        </Toggle>
      ))}
    </ScrollFade>
  );
}
