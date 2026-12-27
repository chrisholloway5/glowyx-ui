"use client";

import { useStuck } from "glowyx-ui";
import { useRef } from "react";

const shelves = [
  { name: "By the window", plants: ["Aloe", "Jade plant", "String of pearls", "Haworthia"] },
  { name: "In the hall", plants: ["Cast iron plant", "Snake plant", "Maidenhair fern"] },
  { name: "In the bathroom", plants: ["Boston fern", "Orchid", "Calathea", "Air plant"] },
  { name: "On the stairs", plants: ["Pothos", "Spider plant", "Swiss cheese plant"] },
];

function Shelf({ name, plants }: { name: string; plants: string[] }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const stuck = useStuck(heading);

  return (
    <section>
      <h3
        ref={heading}
        className={`sticky top-0 border-b bg-card px-4 py-2 font-medium text-sm transition-shadow ${stuck ? "border-border shadow-md" : "border-transparent"}`}
      >
        {name}
      </h3>
      <ul className="px-4 pb-4 text-sm">
        {plants.map((plant) => (
          <li key={plant} className="py-2 text-muted-foreground">
            {plant}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function UseStuckBasic() {
  return (
    <section
      aria-label="Plants to water"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keys have to reach it
      tabIndex={0}
      className="h-72 w-full max-w-xs overflow-y-auto rounded-xl border border-border bg-card text-card-foreground focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      {shelves.map((shelf) => (
        <Shelf key={shelf.name} {...shelf} />
      ))}
    </section>
  );
}
