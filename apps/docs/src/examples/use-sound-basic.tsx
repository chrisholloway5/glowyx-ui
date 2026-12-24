"use client";

import { Button, Label, Switch, useObjectUrl, useSound } from "glowyx-ui";
import { useState } from "react";

const messages = [
  "The van is loaded.",
  "Leaving now, back at four.",
  "Traffic on the bridge, make it five.",
  "Here. Can somebody open the gate?",
];

/** A short chime, made here so that nothing has to be loaded. Yours is a file: useSound("/chime.mp3"). */
function makeChime(...notes: number[]) {
  const rate = 22_050;
  const samples = Int16Array.from({ length: rate * 0.5 }, (_, i) =>
    notes.reduce((sum, note, n) => {
      const time = i / rate - n * 0.09;
      if (time < 0) return sum;
      const wave = Math.sin(2 * Math.PI * note * time);
      return sum + 9000 * wave * Math.min(1, time * 200) * Math.exp(-11 * time);
    }, 0),
  );
  const { byteLength } = samples;
  const head = ["RIFF", Uint32Array.of(36 + byteLength), "WAVEfmt ", Uint32Array.of(16)];
  const format = [Uint16Array.of(1, 1), Uint32Array.of(rate, rate * 2), Uint16Array.of(2, 16)];
  return new Blob([...head, ...format, "data", Uint32Array.of(byteLength), samples], {
    type: "audio/wav",
  });
}

export default function UseSoundBasic() {
  const [chime] = useState(() => makeChime(660, 990));
  const [sound, setSound] = useState(true);
  const [count, setCount] = useState(1);
  const { play } = useSound(useObjectUrl(chime) ?? "", { enabled: sound });

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Label>
        <Switch checked={sound} onCheckedChange={setSound} /> Sound for new messages
      </Label>
      <ul aria-live="polite" className="flex min-h-44 flex-col items-start gap-2 text-sm">
        {messages.slice(0, count).map((message) => (
          <li key={message} className="rounded-lg bg-muted px-3 py-2">
            {message}
          </li>
        ))}
      </ul>
      <Button
        variant="outline"
        className="self-start"
        onClick={() => {
          setCount((count % messages.length) + 1);
          void play();
        }}
      >
        Receive a message
      </Button>
    </div>
  );
}
