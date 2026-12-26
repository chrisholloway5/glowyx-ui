"use client";

import { OutlineText } from "glowyx-ui";
import { useState } from "react";

const pages = ["Workshop", "Journal", "Visit us", "Contact"];

export default function OutlineTextMenu() {
  const [current, setCurrent] = useState("Workshop");

  return (
    <nav aria-label="Studio">
      <ul className="grid gap-2 font-extrabold text-5xl md:text-6xl">
        {pages.map((page) => (
          <li key={page}>
            <a
              href={`#${page.toLowerCase().replace(" ", "-")}`}
              aria-current={page === current ? "page" : undefined}
              onClick={() => setCurrent(page)}
              className="inline-block rounded-md px-2 py-1 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              {/* It answers to the whole link, and to the Tab key as well. */}
              <OutlineText fill="hover" filled={page === current} duration={0.5}>
                {page}
              </OutlineText>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
