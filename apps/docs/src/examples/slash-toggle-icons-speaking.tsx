"use client";

import { MicToggleIcon, Slider, SliderLabel, Toggle } from "glowyx-ui";
import { useState } from "react";

export default function SlashToggleIconsSpeaking() {
  // In an app, the number comes from the microphone. The note on loudness below has the code.
  const [loudness, setLoudness] = useState(60);
  return (
    <div className="flex w-full max-w-sm items-end gap-6">
      <Toggle size="icon-lg" variant="outline" aria-label="Microphone" defaultPressed>
        <MicToggleIcon size="lg" level={loudness / 100} />
      </Toggle>
      <Slider value={loudness} onValueChange={(value) => setLoudness(Number(value))}>
        <SliderLabel>Loudness</SliderLabel>
      </Slider>
    </div>
  );
}
