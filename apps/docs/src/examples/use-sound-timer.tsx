"use client";

import { Button, useDeadline, useObjectUrl, useSound } from "glowyx-ui";
import { useState } from "react";

const TIME = 5000;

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

export default function UseSoundTimer() {
  const [chime] = useState(() => makeChime(880, 880, 1175));
  const { play } = useSound(useObjectUrl(chime) ?? "", { volume: 0.7 });
  const [end, setEnd] = useState<number | null>(null);
  const { remaining, expired } = useDeadline(end, { onExpire: () => void play() });

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-4 text-center">
      <p role="timer" dir="ltr" className="font-semibold text-4xl tabular-nums">
        {(remaining ?? TIME) / 1000} s
      </p>
      {/* The words say it as well, for everybody who has the sound off. */}
      <p role="status" className="text-muted-foreground text-sm">
        {expired ? "The tea is ready." : "Tea, the very short kind"}
      </p>
      <Button onClick={() => setEnd(Date.now() + TIME)}>
        {end === null ? "Start" : "Start again"}
      </Button>
    </div>
  );
}
