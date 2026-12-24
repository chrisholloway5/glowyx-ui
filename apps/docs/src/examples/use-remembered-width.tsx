"use client";

import { Button, Slider, SliderLabel, SliderValue, useRemembered } from "glowyx-ui";

const smallest = 25;
const largest = 60;

export default function UseRememberedWidth() {
  const {
    value: width,
    setValue: setWidth,
    forget,
  } = useRemembered("example-notes-width", {
    defaultValue: 35,
    parse: (raw) =>
      typeof raw === "number" && raw >= smallest && raw <= largest ? raw : undefined,
  });
  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <div className="flex h-40 overflow-hidden rounded-lg border border-border text-sm">
        <div
          className="shrink-0 border-e border-border bg-muted p-3 transition-[width] in-data-restoring:transition-none motion-reduce:transition-none"
          style={{ width: `${width}%` }}
        >
          Notes
        </div>
        <p className="min-w-0 p-3">Call the plumber about the kitchen tap before Friday.</p>
      </div>
      <Slider
        value={width}
        onValueChange={(next) => setWidth(next as number)}
        min={smallest}
        max={largest}
      >
        <SliderLabel>Width of the notes, in per cent</SliderLabel>
        <SliderValue />
      </Slider>
      <Button variant="outline" size="sm" className="self-start" onClick={forget}>
        Back to the usual width
      </Button>
    </div>
  );
}
