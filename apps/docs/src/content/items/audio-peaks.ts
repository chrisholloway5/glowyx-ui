import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "audio-peaks",
  title: "Audio Peaks",
  description: "Turns a recording into the few hundred heights a waveform draws.",
  exports: ["audioPeaks", "resamplePeaks"],
} as const satisfies Item;
