"use client";

import { Button, RecordViewers, type Viewer } from "glowyx-ui";
import { useState } from "react";

export default function RecordViewersWriting() {
  const [writing, setWriting] = useState(false);
  const viewers: Viewer[] = [
    { id: "you", name: "You", doing: "reading", part: "prices" },
    { id: "ben", name: "Ben Okafor", doing: writing ? "writing" : "reading", part: "prices" },
  ];
  return (
    <div className="flex flex-col items-start gap-3">
      <RecordViewers viewers={viewers} self="you" parts={{ prices: "Prices" }} announce />
      <Button size="sm" variant="outline" onClick={() => setWriting(!writing)}>
        {writing ? "Ben stops writing" : "Ben starts writing"}
      </Button>
    </div>
  );
}
