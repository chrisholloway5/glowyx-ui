"use client";

import { BatteryLevelIcon, Label, Slider, SliderLabel, SliderValue, Switch } from "glowyx-ui";
import { useState } from "react";

export default function LevelIconsBattery() {
  const [level, setLevel] = useState(65);
  const [charging, setCharging] = useState(false);
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <div className="flex items-center justify-center gap-10">
        <BatteryLevelIcon level={level / 100} charging={charging} size={80} />
        <BatteryLevelIcon
          level={level / 100}
          charging={charging}
          orientation="vertical"
          size={80}
        />
      </div>
      <Slider value={level} onValueChange={(value) => setLevel(value as number)}>
        <SliderLabel>Charge in %</SliderLabel>
        <SliderValue />
      </Slider>
      <Label>
        <Switch checked={charging} onCheckedChange={setCharging} /> Charging
      </Label>
    </div>
  );
}
