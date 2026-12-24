"use client";

import { FullscreenToggleIcon, Toggle, useFullscreen } from "glowyx-ui";
import { useRef } from "react";

export default function LayoutToggleIconsFullscreen() {
  const stage = useRef<HTMLDivElement>(null);
  // It follows the browser, so the icon is right after Escape too.
  const { active, toggle } = useFullscreen(stage);
  return (
    <div
      ref={stage}
      className="flex w-full max-w-md items-center justify-between gap-4 rounded-lg border border-border bg-card p-4 text-card-foreground"
    >
      <p className="min-w-0 text-sm">Floor plan, second storey</p>
      <Toggle size="icon" aria-label="Full screen" pressed={active} onPressedChange={toggle}>
        <FullscreenToggleIcon />
      </Toggle>
    </div>
  );
}
