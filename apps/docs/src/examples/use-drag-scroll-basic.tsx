"use client";

import { useDragScroll } from "glowyx-ui";
import { useRef } from "react";

const walks = [
  { name: "Along the canal", length: "6 km", from: "from-sky-500/30" },
  { name: "The old quarry", length: "9 km", from: "from-amber-500/30" },
  { name: "Heron marshes", length: "4 km", from: "from-emerald-500/30" },
  { name: "Three hills", length: "14 km", from: "from-rose-500/30" },
  { name: "Lighthouse path", length: "7 km", from: "from-indigo-500/30" },
  { name: "Beech woods", length: "11 km", from: "from-lime-500/30" },
];

export default function UseDragScrollBasic() {
  const row = useRef<HTMLUListElement>(null);
  const dragging = useDragScroll(row);

  return (
    <ul
      ref={row}
      className={`flex w-full max-w-lg snap-x snap-mandatory gap-3 overflow-x-auto p-1 pb-3 ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
    >
      {walks.map(({ name, length, from }) => (
        <li
          key={name}
          className="w-44 shrink-0 snap-start overflow-hidden rounded-xl border border-border bg-card text-card-foreground"
        >
          <div className={`h-24 bg-linear-to-br forced-color-adjust-none ${from} to-transparent`} />
          <div className="p-3 text-sm">
            <a
              href={`#${name.toLowerCase().replaceAll(" ", "-")}`}
              className="font-medium underline-offset-4 hover:underline"
            >
              {name}
            </a>
            <p className="text-muted-foreground">{length}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
