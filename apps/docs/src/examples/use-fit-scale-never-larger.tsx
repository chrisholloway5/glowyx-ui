"use client";

import { Slider, SliderLabel, useFitScale } from "glowyx-ui";
import { useRef, useState } from "react";

export default function UseFitScaleNeverLarger() {
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(60);
  const scale = useFitScale(box, 320, { max: 1 });

  return (
    <div className="flex w-full max-w-lg flex-col gap-5">
      <div
        ref={box}
        className="h-40 overflow-hidden rounded-lg border border-border bg-muted"
        style={{ width: `${room}%` }}
      >
        <div
          role="img"
          aria-label="A ticket for the ferry at 9:40"
          className="w-[320px] origin-top-left p-4 rtl:origin-top-right"
          style={{ transform: `scale(${scale})` }}
        >
          <div className="rounded-xl bg-primary p-5 text-primary-foreground">
            <p className="text-sm">Ferry to the island</p>
            <p className="mt-1 font-semibold text-4xl tabular-nums">9:40</p>
          </div>
        </div>
      </div>
      <Slider min={20} value={room} onValueChange={(value) => setRoom(value as number)}>
        <SliderLabel>Room for the ticket</SliderLabel>
      </Slider>
      <p className="text-muted-foreground text-sm tabular-nums">
        Drawn at {Math.round(scale * 100)} percent of its size
      </p>
    </div>
  );
}
