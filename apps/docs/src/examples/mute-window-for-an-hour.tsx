"use client";

import { MuteStrip, useNow } from "glowyx-ui";
import { useState } from "react";

export default function MuteWindowForAnHour() {
  // As if muted as the page opened. Yours come from your server.
  const opened = useNow({ paused: true }) ?? 0;
  const [length, setLength] = useState(50);
  return (
    <MuteStrip
      className="w-full max-w-sm"
      from={opened}
      to={opened + length * 60_000}
      by="Ana Silva"
      reason="Planned work on the pumps"
      onEnd={() => setLength(0)}
      onExtend={(minutes) => setLength(length + minutes)}
      locale="en-GB"
      timeZone="UTC"
    />
  );
}
