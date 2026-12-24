"use client";

import { Slider, Toggle, VolumeIcon } from "glowyx-ui";
import { useState } from "react";

export default function VolumeIconSlider() {
  const [volume, setVolume] = useState(70);
  const [muted, setMuted] = useState(false);
  return (
    <div className="flex w-full max-w-xs items-center gap-3">
      <Toggle size="icon" aria-label="Mute" pressed={muted} onPressedChange={setMuted}>
        <VolumeIcon size="lg" level={volume / 100} muted={muted} />
      </Toggle>
      <Slider
        aria-label="Volume"
        value={volume}
        onValueChange={(value) => {
          setVolume(Number(value));
          // Whoever moves the slider wants to hear something.
          setMuted(false);
        }}
      />
    </div>
  );
}
