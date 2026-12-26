"use client";

import { PieProgressIcon, Slider, SliderLabel, SliderValue } from "glowyx-ui";
import { useState } from "react";

export default function PieProgressIconEnds() {
  const [percent, setPercent] = useState(99);
  return (
    <div className="flex w-full max-w-sm items-center gap-5">
      <PieProgressIcon size={40} value={percent / 100} className="text-primary" />
      <Slider
        value={percent}
        onValueChange={(next) => setPercent(Number(next))}
        className="min-w-0 flex-1"
      >
        <SliderLabel>Pages read, in percent</SliderLabel>
        <SliderValue />
      </Slider>
    </div>
  );
}
