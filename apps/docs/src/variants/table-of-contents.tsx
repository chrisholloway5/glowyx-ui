"use client";

import { TableOfContents } from "glowyx-ui";
import { useId, useRef } from "react";
import type { CombinationOf } from "../content/item.ts";
import type tableOfContents from "../content/items/table-of-contents.ts";

const headings = [
  { name: "Plan", level: 2 },
  { name: "Measure", level: 3 },
  { name: "Build", level: 2 },
];

export default function TableOfContentsVariant({
  variant,
  size,
  phone,
}: CombinationOf<typeof tableOfContents>) {
  const id = useId();
  const text = useRef<HTMLDivElement>(null);
  const items = headings.map(({ name, level }) => ({ id: `${id}-${name}`, label: name, level }));
  return (
    <div className="flex w-52 flex-col gap-2">
      <TableOfContents
        items={items}
        variant={variant}
        size={size}
        phone={phone}
        // The table shows each form by itself, whatever the width of the screen.
        wideFrom={phone === "disclosure" ? "never" : "always"}
        target={text}
      />
      {/* What it follows, so that one entry is the current one. The entries say all of it already. */}
      <div
        ref={text}
        aria-hidden="true"
        className="relative h-6 overflow-hidden text-muted-foreground text-xs"
      >
        {items.map((item) => (
          <p key={item.id} id={item.id} className="h-10">
            {item.label}
          </p>
        ))}
      </div>
    </div>
  );
}
