"use client";

import { Input, useKeyboardInset } from "glowyx-ui";
import { useState } from "react";

const walks = ["Cliff path", "Heron lake", "Mill valley", "Old railway", "Three bridges"];

export default function UseKeyboardInsetTabs() {
  const [query, setQuery] = useState("");
  const { open } = useKeyboardInset();
  const found = walks.filter((walk) => walk.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div className="flex h-96 w-full max-w-xs flex-col overflow-hidden rounded-lg border border-border bg-card">
      <div className="p-3">
        <Input
          type="search"
          aria-label="Search walks"
          placeholder="Search walks"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <ul className="flex-1 divide-y divide-border px-3 text-sm">
        {found.map((walk) => (
          <li key={walk} className="py-2.5">
            {walk}
          </li>
        ))}
        {found.length === 0 && <li className="py-2.5 text-muted-foreground">No walk found</li>}
      </ul>
      {/* On a phone the tabs go while the keyboard is open, and the list gets their room. */}
      <nav aria-label="Main" hidden={open} className="border-border border-t">
        <ul className="flex text-sm">
          {["Walks", "Map", "Saved"].map((name, index) => (
            <li key={name} className="flex-1">
              <a
                href={`#${name.toLowerCase()}`}
                aria-current={index === 0 ? "page" : undefined}
                className="block py-3 text-center text-muted-foreground outline-offset-[-3px] focus-visible:outline-3 focus-visible:outline-ring aria-[current=page]:font-medium aria-[current=page]:text-foreground"
              >
                {name}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
