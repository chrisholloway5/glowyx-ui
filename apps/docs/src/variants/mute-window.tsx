"use client";

import { MuteStrip, useNow } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/mute-window.ts";

export default function MuteWindowVariant({ state }: CombinationOf<typeof entry>) {
  const opened = useNow({ paused: true }) ?? 0;
  return (
    <MuteStrip
      className="w-72"
      from={opened + (state === "running" ? 0 : 3_600_000)}
      to={opened + 7_200_000}
      timeZone="UTC"
    />
  );
}
