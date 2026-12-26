"use client";

import { AssistantStateIcon, Slider, SliderLabel, SliderValue } from "glowyx-ui";
import { useState } from "react";

export default function AssistantStateIconLevel() {
  const [loudness, setLoudness] = useState(60);
  return (
    <div className="grid w-full max-w-xs gap-6">
      <div className="grid grid-cols-2 gap-4 text-center text-sm">
        <div className="grid justify-items-center gap-2">
          <AssistantStateIcon state="listening" level={loudness / 100} size={48} />
          It listens
        </div>
        <div className="grid justify-items-center gap-2">
          <AssistantStateIcon state="speaking" level={loudness / 100} size={48} />
          It speaks
        </div>
      </div>
      <Slider value={loudness} onValueChange={(next) => setLoudness(Number(next))}>
        <SliderLabel>Loudness</SliderLabel>
        <SliderValue />
      </Slider>
    </div>
  );
}
