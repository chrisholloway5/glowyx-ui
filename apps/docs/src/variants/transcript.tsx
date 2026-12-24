"use client";

import { Transcript, TranscriptSearch } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type transcript from "../content/items/transcript.ts";

type Look = CombinationOf<typeof transcript>;

const cues = [
  { id: "1", speaker: "Mara", start: 0, end: 4, text: "How does one get from nets to radios?" },
  { id: "2", speaker: "Joren", start: 4, end: 8, text: "Slowly. The café had one" },
  { id: "3", speaker: "Joren", start: 8, end: 12, text: "that nobody could fix." },
  { id: "4", speaker: "Joren", start: 16, end: 21, text: "In spring it played again." },
];

export default function TranscriptVariant({ grouping, variant, showTimes, state }: Look) {
  return (
    <Transcript
      cues={state === "empty" ? [] : cues}
      grouping={grouping}
      variant={variant}
      showTimes={showTimes === "times"}
      value={state === "playing" ? 9 : undefined}
      onSeek={state === "playing" ? () => {} : undefined}
      actions={state === "searching" ? <TranscriptSearch defaultValue="on" /> : undefined}
      locale="en-US"
      className="w-80 max-w-full"
    />
  );
}
