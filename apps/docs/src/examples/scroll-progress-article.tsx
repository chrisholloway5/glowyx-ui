"use client";

import { Prose, ScrollProgress } from "glowyx-ui";
import { useRef } from "react";

const comments = [
  [
    "Ines",
    "We had one of these in the garden. It never kept the slugs away, but the birds loved it.",
  ],
  ["Tomek", "How deep does the ditch have to be where the ground freezes?"],
  ["Hanna", "Eighty centimetres here, and it has held for eleven winters."],
  ["Rui", "Thank you for the drawing. I start on Saturday."],
];

export default function ScrollProgressArticle() {
  const article = useRef<HTMLElement>(null);
  return (
    <section
      aria-label="A page with comments"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keys have to reach it
      tabIndex={0}
      className="h-80 w-full max-w-md overflow-y-auto rounded-xl border border-border focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <ScrollProgress target={article} tone="glow" size="md" />
      <Prose render={<article ref={article} />} className="p-6">
        <h2>A wall without mortar</h2>
        <p>
          Dig a ditch as deep as the frost goes and fill it with rubble. A wall doesn't fall over,
          it sinks, and it does so where the ground was soft.
        </p>
        <p>
          The largest stones go to the bottom, with their longest side into the wall and not along
          it. Each lies on two, and each two under one.
        </p>
        <p>
          Lean both faces inwards, a hand's breadth for every metre. Fill the middle as you go,
          stone by stone. What is thrown in with a shovel comes out again on its own.
        </p>
        <p>Keep the flat ones for the top. You will be glad of them, and so will the cat.</p>
      </Prose>
      <div className="border-border border-t bg-muted/50 p-6">
        <h3 className="font-medium text-sm">Four comments</h3>
        <ul className="mt-4 flex flex-col gap-4 text-sm">
          {comments.map(([name, text]) => (
            <li key={name}>
              <span className="font-medium">{name}</span>
              <p className="text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
