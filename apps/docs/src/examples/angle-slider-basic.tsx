"use client";

import { AngleSlider, AngleSliderValue } from "glowyx-ui";
import { useState } from "react";

export default function AngleSliderBasic() {
  const [angle, setAngle] = useState(135);

  return (
    <div className="flex flex-wrap items-center gap-6">
      <AngleSlider
        aria-label="Direction of the gradient"
        value={angle}
        onValueChange={setAngle}
        snap={[0, 45, 90, 135, 180, 225, 270, 315]}
      >
        <AngleSliderValue />
      </AngleSlider>
      <div
        className="h-28 w-44 rounded-lg border"
        style={{ backgroundImage: `linear-gradient(${angle}deg, var(--chart-1), var(--chart-2))` }}
      />
    </div>
  );
}
