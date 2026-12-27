import { LogViewer } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/log-viewer.ts";

const lines = [
  "2026-12-24T10:00:01.000Z INFO [web] ready",
  "2026-12-24T10:00:02.000Z WARN [web] slow answer",
  "2026-12-24T10:00:03.000Z ERROR [pay] no answer",
];

export default function LogViewerVariant({ size, surface, text }: CombinationOf<typeof entry>) {
  return (
    <LogViewer
      className="w-full max-w-sm"
      label="Sample log"
      size={size}
      surface={surface}
      wrap={text === "wrapped"}
      showTime={text !== "untimed"}
      lines={text === "empty" ? [] : lines}
      height="auto"
      locale="en-US"
      timeZone="UTC"
    />
  );
}
