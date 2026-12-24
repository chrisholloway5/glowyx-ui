"use client";

import { AngleSlider, AngleSliderMark, AngleSliderValue } from "glowyx-ui";

const points = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const names = [
  "North",
  "North-east",
  "East",
  "South-east",
  "South",
  "South-west",
  "West",
  "North-west",
];

export default function AngleSliderCompass() {
  return (
    <AngleSlider
      aria-label="The garden faces"
      size="lg"
      step={45}
      defaultValue={225}
      marks={[]}
      format={(value) => names[value / 45] ?? ""}
    >
      {points.map((point, i) => (
        <AngleSliderMark key={point} value={i * 45}>
          {point}
        </AngleSliderMark>
      ))}
      <AngleSliderValue className="text-center text-sm">
        {(_, value) => points[value / 45]}
      </AngleSliderValue>
    </AngleSlider>
  );
}
