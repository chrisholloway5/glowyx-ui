"use client";

import { SegmentedControl, SegmentedControlItem, useLoad } from "glowyx-ui";
import { useState } from "react";

const rooms: Record<string, string> = {
  north: "Six seats, a screen and a window to the yard",
  south: "Twelve seats and two whiteboards",
  attic: "Three armchairs and no telephone",
};

export default function UseLoadKey() {
  const [room, setRoom] = useState("north");
  // The key says which room. An answer for a room that was left is dropped.
  const { data, isStale } = useLoad(
    `room:${room}`,
    async () => {
      await new Promise((resolve) => setTimeout(resolve, 800));
      return rooms[room];
    },
    { freshFor: 30_000 },
  );

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <SegmentedControl aria-label="Room" value={room} onValueChange={setRoom}>
        <SegmentedControlItem value="north">North</SegmentedControlItem>
        <SegmentedControlItem value="south">South</SegmentedControlItem>
        <SegmentedControlItem value="attic">Attic</SegmentedControlItem>
      </SegmentedControl>
      <p aria-busy={isStale} aria-live="polite" className="min-h-10 text-sm">
        {data ?? "Loading"}
      </p>
      <p className="min-h-5 text-muted-foreground text-sm">
        {isStale && data ? "Still the room before" : ""}
      </p>
    </div>
  );
}
