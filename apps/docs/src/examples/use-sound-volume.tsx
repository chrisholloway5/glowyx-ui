"use client";

import { Button, Slider, SliderLabel, SliderValue, useObjectUrl, useSound } from "glowyx-ui";
import { useState } from "react";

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

function SoundButton({ name, notes, volume }: { name: string; notes: number[]; volume: number }) {
  const [chime] = useState(() => makeChime(...notes));
  // A press that comes quickly after another adds its sound, as on a piano.
  const { play } = useSound(useObjectUrl(chime) ?? "", { volume, overlap: true });
  return (
    <Button variant="outline" onClick={() => void play()}>
      {name}
    </Button>
  );
}

export default function UseSoundVolume() {
  const [volume, setVolume] = useState(50);
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <div className="flex flex-wrap gap-2">
        <SoundButton name="Sent" notes={[523, 784]} volume={volume / 100} />
        <SoundButton name="Received" notes={[784, 1047]} volume={volume / 100} />
        <SoundButton name="Failed" notes={[330, 262]} volume={volume / 100} />
      </div>
      <Slider value={volume} onValueChange={setVolume}>
        <SliderLabel>Volume</SliderLabel>
        <SliderValue />
      </Slider>
    </div>
  );
}
