"use client";

import { Slider, SliderLabel, SliderMarks, SliderValue } from "glowyx-ui";

const amounts = [128, 256, 512, 1024, 2048];
const name = (gigabytes: number) =>
  gigabytes < 1024 ? `${gigabytes} GB` : `${gigabytes / 1024} TB`;

export default function SliderScaleSnap() {
  return (
    <Slider defaultValue={256} min={128} max={2048} scale={amounts} className="w-full max-w-sm">
      <SliderLabel>Storage</SliderLabel>
      <SliderValue>{(_, [value = 0]) => name(value)}</SliderValue>
      <SliderMarks values={amounts} labels={name} snap />
    </Slider>
  );
}
