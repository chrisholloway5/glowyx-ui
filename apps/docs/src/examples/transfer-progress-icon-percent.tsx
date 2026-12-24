"use client";

import { Slider, SliderLabel, TransferProgressIcon } from "glowyx-ui";
import { useState } from "react";

export default function TransferProgressIconPercent() {
  const [percent, setPercent] = useState(62);
  return (
    <div className="flex w-full max-w-sm items-center gap-6">
      <TransferProgressIcon
        size={56}
        weight="light"
        state={percent === 100 ? "done" : "running"}
        value={percent / 100}
        inside="percent"
      />
      <Slider value={percent} onValueChange={(value) => setPercent(Number(value))}>
        <SliderLabel>Uploaded, in percent</SliderLabel>
      </Slider>
    </div>
  );
}
