"use client";

import { Label, Slider, SliderLabel, SliderValue, Switch, useChangeEffect } from "glowyx-ui";
import { useId, useState } from "react";

export default function UseChangeEffectSave() {
  const id = useId();
  const [isLoud, setIsLoud] = useState(true);
  const [volume, setVolume] = useState(40);
  const [status, setStatus] = useState("Nothing to save.");

  // One place for all settings. It waits until nothing has changed for a moment.
  useChangeEffect(() => {
    setStatus("Saving…");
    const timer = setTimeout(
      () => setStatus(`Saved: sound ${isLoud ? "on" : "off"}, volume ${volume}.`),
      800,
    );
    return () => clearTimeout(timer);
  }, [isLoud, volume]);

  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <div className="flex items-center justify-between">
        <Label htmlFor={id}>Sound</Label>
        <Switch id={id} checked={isLoud} onCheckedChange={setIsLoud} />
      </div>
      <Slider value={volume} onValueChange={setVolume}>
        <SliderLabel>Volume</SliderLabel>
        <SliderValue />
      </Slider>
      <p role="status" className="text-muted-foreground text-sm">
        {status}
      </p>
    </div>
  );
}
