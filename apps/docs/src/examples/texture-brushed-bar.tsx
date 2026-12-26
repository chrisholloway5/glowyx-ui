"use client";

import { IconButton, Texture } from "glowyx-ui";
import { Pause, SkipBack, SkipForward } from "lucide-react";

export default function TextureBrushedBar() {
  return (
    <div className="relative isolate flex w-full max-w-lg items-center gap-2 rounded-xl border border-border bg-linear-to-b from-card to-muted p-3 shadow-sm">
      <Texture variant="brushed" strength="strong" />
      <IconButton label="Previous" variant="ghost">
        <SkipBack />
      </IconButton>
      <IconButton label="Pause" variant="ghost">
        <Pause />
      </IconButton>
      <IconButton label="Next" variant="ghost">
        <SkipForward />
      </IconButton>
      <p className="ms-auto pe-2 text-end text-sm">
        <span className="block font-semibold">Tin Roof</span>
        The Late Buses
      </p>
    </div>
  );
}
