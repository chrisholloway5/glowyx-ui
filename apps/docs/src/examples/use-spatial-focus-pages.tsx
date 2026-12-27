"use client";

import { Button, useSpatialFocus } from "glowyx-ui";
import { useRef, useState } from "react";

const pages = [
  ["Low Tide", "Paper Birds", "Salt"],
  ["Night Ferry", "The Long Field", "Embers"],
  ["Two Kettles", "Fog", "Harbour Lane"],
];

export default function UseSpatialFocusPages() {
  const shelf = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);

  useSpatialFocus(shelf, {
    onLeave: (direction) => {
      const tiles = shelf.current?.querySelectorAll("button");
      if (!tiles || direction === "up" || direction === "down") return false;
      const isRtl = getComputedStyle(tiles[0] as Element).direction === "rtl";
      const isOn = direction === (isRtl ? "left" : "right");
      const next = page + (isOn ? 1 : -1);
      if (!pages[next]) return;
      setPage(next);
      // The buttons stay, and get the films of the next page.
      tiles[isOn ? 0 : tiles.length - 1]?.focus();
    },
  });

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <p className="text-muted-foreground text-sm">
        Go on with the arrow at the end of the row. Page {page + 1} of {pages.length}.
      </p>
      <div ref={shelf} className="grid grid-cols-3 gap-3">
        {pages[page]?.map((film, place) => (
          <Button
            // biome-ignore lint/suspicious/noArrayIndexKey: the place stays, and its film changes
            key={place}
            variant="outline"
            className="h-24 min-w-0 whitespace-normal rounded-lg px-2"
          >
            {film}
          </Button>
        ))}
      </div>
    </div>
  );
}
