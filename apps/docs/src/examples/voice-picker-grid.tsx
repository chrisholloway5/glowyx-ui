"use client";

import { VoicePicker } from "glowyx-ui";
import { useState } from "react";

const number = (n: number) =>
  String.fromCharCode(n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >> 24) & 255);

/** Three hummed syllables, made here so that nothing has to be loaded. Yours is a file: "/voices/aria.mp3". */
function hum(pitch: number) {
  const samples = Array.from({ length: 9600 }, (_, i) => {
    const time = i / 8000;
    const syllable = Math.sin(Math.PI * ((time * 2.5) % 1)) ** 0.7;
    const turn = 2 * Math.PI * (pitch * time + Math.sin(time * 9) * 0.8);
    const voice = Math.sin(turn) + Math.sin(turn * 2) * 0.5 + Math.sin(turn * 3) * 0.3;
    return Math.round(128 + 55 * syllable * voice);
  });
  const { length } = samples;
  const format = `${number(16)}\x01\0\x01\0${number(8000)}${number(8000)}\x01\0\x08\0`;
  const head = `RIFF${number(36 + length)}WAVEfmt ${format}data${number(length)}`;
  return `data:audio/wav;base64,${btoa(head + String.fromCharCode(...samples))}`;
}

const voices = [
  {
    id: "aria",
    name: "Aria",
    lang: "en-GB",
    description: "Warm and unhurried",
    tags: ["Stories", "Calm"],
    sampleUrl: hum(210),
  },
  {
    id: "dara",
    name: "Dara",
    lang: "en-IE",
    description: "Friendly, a little quick",
    tags: ["Conversation"],
    sampleUrl: hum(190),
  },
  {
    id: "bruno",
    name: "Bruno",
    lang: "de-DE",
    description: "Deep and even",
    tags: ["Long texts"],
    sampleUrl: hum(105),
  },
  {
    id: "elif",
    name: "Elif",
    lang: "tr-TR",
    description: "Clear and exact",
    tags: ["Instructions", "Calm"],
    sampleUrl: hum(225),
  },
];

export default function VoicePickerGrid() {
  const [saved, setSaved] = useState("");

  return (
    <section aria-labelledby="reading-voice" className="w-full max-w-2xl">
      <h3 id="reading-voice" className="font-semibold">
        Reading voice
      </h3>
      <p className="mb-4 text-muted-foreground text-sm">It reads your articles aloud.</p>
      <VoicePicker
        layout="grid"
        aria-labelledby="reading-voice"
        voices={voices}
        defaultValue="dara"
        onValueChange={(_, { name }) => setSaved(`Saved. ${name} reads from now on.`)}
      />
      <p role="status" className="mt-4 min-h-5 text-muted-foreground text-sm">
        {saved}
      </p>
    </section>
  );
}
