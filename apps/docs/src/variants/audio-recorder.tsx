"use client";

import { AudioRecorder, type UseVoiceRecorderReturn } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type audioRecorder from "../content/items/audio-recorder.ts";

/** Four seconds of a voice, drawn by a formula, as a WAV file of 8 bits. */
function hum() {
  const rate = 4000;
  const count = rate * 4;
  const bytes = new Uint8Array(44 + count);
  const view = new DataView(bytes.buffer);
  const text = (at: number, letters: string) => {
    for (let i = 0; i < letters.length; i++) bytes[at + i] = letters.charCodeAt(i);
  };
  text(0, "RIFF");
  view.setUint32(4, 36 + count, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  text(36, "data");
  view.setUint32(40, count, true);
  for (let i = 0; i < count; i++) {
    const second = i / rate;
    const loud = Math.abs(Math.sin(second * 5) * Math.sin(second * 1.7 + 0.4));
    bytes[44 + i] = 128 + Math.round(100 * loud * Math.sin(second * 2 * Math.PI * 180));
  }
  return bytes;
}
const recording = new File([hum()], "recording.wav", { type: "audio/wav" });

const nothing = () => {};
const resting: UseVoiceRecorderReturn = {
  state: "idle",
  error: null,
  stream: null,
  startedAt: null,
  pausedAt: null,
  start: nothing,
  pause: nothing,
  resume: nothing,
  stop: nothing,
  cancel: nothing,
};

/** Recorders that stand still, so that nobody is asked for their microphone. */
const recorders: Record<string, UseVoiceRecorderReturn> = {
  recording: { ...resting, state: "recording", startedAt: 0, pausedAt: 7000 },
  paused: { ...resting, state: "paused", startedAt: 0, pausedAt: 7000 },
  denied: { ...resting, state: "error", error: "denied" },
};

export default function AudioRecorderVariant({
  layout,
  size,
  state,
}: CombinationOf<typeof audioRecorder>) {
  return (
    <AudioRecorder
      layout={layout}
      size={size}
      recorder={recorders[state] ?? resting}
      defaultValue={state === "recorded" ? recording : null}
      disabled={state === "disabled"}
      className="w-80 max-w-full"
    />
  );
}
