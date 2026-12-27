"use client";

import { Prose, ScrollProgress } from "glowyx-ui";
import { useRef } from "react";

const parts = [
  {
    id: "bread-evening",
    title: "In the evening",
    text: "Stir 100 g of flour, 100 g of water and a spoon of the starter in a glass. Put a plate on it and leave it in the kitchen. By morning it has doubled and smells of apples.",
  },
  {
    id: "bread-morning",
    title: "In the morning",
    text: "Add 400 g of flour, 250 g of water and two level teaspoons of salt. Mix until nothing is dry, and no longer. Wait half an hour. Now pull one side of the dough up and fold it over, turn the bowl and do it again, four times round. Do all of that three times, with half an hour between.",
  },
  {
    id: "bread-noon",
    title: "At noon",
    text: "Turn it out on the table, form a ball and lay it into a basket with its seam up. It needs two hours more, or a night in the fridge.",
  },
  {
    id: "bread-oven",
    title: "In the oven",
    text: "Heat a heavy pot to 250 °C. Turn the bread into it, cut it once with a sharp knife and put the lid on. After 25 minutes take the lid off, and after 20 more it is done. It sounds hollow when you knock on it. Let it cool, which is the hardest part.",
  },
];

export default function ScrollProgressSteps() {
  const area = useRef<HTMLElement>(null);
  return (
    <div className="w-full max-w-md rounded-xl border border-border">
      <div className="px-6 pt-4 pb-3">
        <ScrollProgress
          target={area}
          variant="steps"
          sections={parts.map(({ id }) => id)}
          edge="inline"
          size="md"
          label="Recipe read"
        />
      </div>
      <section
        ref={area}
        aria-label="Bread in a day"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keys have to reach it
        tabIndex={0}
        className="h-72 overflow-y-auto rounded-b-xl border-border border-t focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        <Prose className="p-6">
          {parts.map(({ id, title, text }) => (
            <section key={id} id={id}>
              <h2>{title}</h2>
              <p>{text}</p>
            </section>
          ))}
        </Prose>
      </section>
    </div>
  );
}
