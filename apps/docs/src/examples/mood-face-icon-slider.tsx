"use client";

import { MoodFaceIcon, Slider, SliderLabel, SliderValue } from "glowyx-ui";
import { useState } from "react";

export default function MoodFaceIconSlider() {
  const [mood, setMood] = useState(70);
  return (
    <div className="flex w-full max-w-sm items-center gap-5">
      <MoodFaceIcon size={48} value={mood} max={100} />
      <Slider
        value={mood}
        onValueChange={(next) => setMood(Number(next))}
        className="min-w-0 flex-1"
      >
        <SliderLabel>How was your day?</SliderLabel>
        <SliderValue />
      </Slider>
    </div>
  );
}
