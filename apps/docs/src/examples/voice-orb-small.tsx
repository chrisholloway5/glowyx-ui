"use client";

import { Button, VoiceOrb } from "glowyx-ui";
import { useState } from "react";

export default function VoiceOrbSmall() {
  const [reads, setReads] = useState(true);

  return (
    <div className="flex w-full max-w-md gap-3">
      <VoiceOrb size="sm" state={reads ? "speaking" : "idle"} />
      <div className="flex min-w-0 flex-col items-start gap-2 pt-1 text-sm/relaxed">
        <p>
          The last ferry to Saltmere leaves at 22:40. If you miss it, a night bus goes from the
          harbour at ten past every hour.
        </p>
        <Button variant="outline" size="sm" onClick={() => setReads(!reads)}>
          {reads ? "Stop reading" : "Read aloud"}
        </Button>
      </div>
    </div>
  );
}
