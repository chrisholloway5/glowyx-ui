"use client";

import { HoverFill } from "glowyx-ui";
import { useState } from "react";

const pages = ["Overview", "Rooms", "Prices", "Getting here"];

export default function HoverFillCurrent() {
  const [current, setCurrent] = useState("Rooms");
  return (
    <nav aria-label="Guest house">
      <ul className="flex flex-wrap gap-1">
        {pages.map((page) => (
          <li key={page}>
            <a
              href={`#${page.toLowerCase().replaceAll(" ", "-")}`}
              aria-current={page === current ? "page" : undefined}
              onClick={(event) => {
                event.preventDefault();
                setCurrent(page);
              }}
              className="relative isolate block rounded-full px-4 py-2 font-medium text-sm focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-[current=page]:text-primary-foreground forced-colors:aria-[current=page]:underline"
            >
              <HoverFill from="bottom" />
              {page}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
