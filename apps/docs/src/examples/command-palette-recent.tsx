"use client";

import { CommandPalette, CommandPaletteContent, CommandPaletteTrigger } from "glowyx-ui";
import { useState } from "react";

const rooms = ["Kitchen", "Living room", "Study", "Hall", "Cellar", "Attic", "Garden shed"].map(
  (label) => ({ label }),
);
type Room = (typeof rooms)[number];

export default function CommandPaletteRecent() {
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<Room[]>(rooms.slice(2, 4));

  const visit = (room: Room) =>
    setRecent((rooms) => [room, ...rooms.filter((other) => other !== room)].slice(0, 3));

  return (
    <CommandPalette>
      <CommandPaletteTrigger>Go to a room</CommandPaletteTrigger>
      <CommandPaletteContent
        title="Rooms"
        placeholder="Go to a room"
        // Only while nothing is typed: a search would find each of them twice.
        items={
          query
            ? [{ label: "All rooms", items: rooms }]
            : [
                { label: "Visited last", items: recent },
                { label: "All rooms", items: rooms },
              ]
        }
        query={query}
        onQueryChange={setQuery}
        onItemClick={visit}
      />
    </CommandPalette>
  );
}
