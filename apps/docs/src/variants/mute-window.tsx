"use client";

import { MuteStrip, useNow } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/mute-window.ts";

export default function MuteWindowVariant({ actions }: CombinationOf<typeof entry>) {
  const opened = useNow({ paused: true }) ?? 0;
  return (
    <MuteStrip
      className="w-72"
      from={opened}
      to={opened + 3_600_000}
      onEnd={actions === "none" ? undefined : () => {}}
      onExtend={actions === "end and longer" ? () => {} : undefined}
    />
  );
}
