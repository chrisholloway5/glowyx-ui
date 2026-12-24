"use client";

import { BottomNav, BottomNavItem } from "glowyx-ui";
import { Bookmark, Compass, Library } from "lucide-react";
import { useRef } from "react";

const lines = [
  "The ferry leaves at ten past seven. If you miss it, there is a second one at nine, and a cafe by the pier that opens for exactly those who missed the first.",
  "On the island, walk against the clock. The wind comes from the west, and this way you have it in your back on the long stretch over the dunes.",
  "There is one tap for water, behind the church. It looks broken. Turn it further than you think you should.",
  "The lighthouse can be climbed on Sundays. A hundred and twelve steps, a low door, and then all of the coast at once.",
  "Take the last boat but one. The last is full of people who thought the same thing about the view.",
];

export default function BottomNavFloating() {
  const screen = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={screen}
      className="flex h-96 w-full max-w-xs flex-col overflow-y-auto rounded-2xl border border-border bg-background"
    >
      <article className="flex flex-col gap-4 p-5 text-sm leading-6">
        <h3 className="font-semibold text-xl">A day on the island</h3>
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </article>
      <BottomNav
        label="Guide"
        variant="floating"
        showLabels="current"
        defaultValue="discover"
        hideOnScroll
        target={screen}
        hideFrom={null}
      >
        <BottomNavItem value="discover" label="Discover" icon={<Compass />} />
        <BottomNavItem value="saved" label="Saved" icon={<Bookmark />} />
        <BottomNavItem value="library" label="Library" icon={<Library />} />
      </BottomNav>
    </div>
  );
}
