"use client";

import { EventStrip } from "glowyx-ui";
import { useState } from "react";

const start = Date.UTC(2026, 4, 4);
// A thousand requests a server, with a pause in the night on the second one.
const requests = (server: number) =>
  Array.from(
    { length: 1000 },
    (_, i) => start + ((i * 7919 + server * 613) % 1440) * 60_000,
  ).filter((time) => server !== 1 || time - start < 7_200_000 || time - start > 18_000_000);

export default function EventStripSources() {
  const [picked, setPicked] = useState<string | null>("2");
  return (
    <EventStrip
      label="Errors by server"
      showLabel
      rows={["Server 1", "Server 2", "Server 3"].map((name, i) => ({
        id: `${i + 1}`,
        label: name,
        events: requests(i).filter((_, n) => n % (i + 3) === 0),
      }))}
      markers={[{ at: start + 36_000_000, label: "Release" }]}
      rowHeight="sm"
      value={picked}
      onValueChange={setPicked}
      locale="en-US"
    />
  );
}
