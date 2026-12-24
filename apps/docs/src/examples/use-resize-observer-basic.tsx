"use client";

import { Slider, SliderLabel, SliderValue, useResizeObserver } from "glowyx-ui";
import { useRef, useState } from "react";

function Waves() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  // The box is watched and not the canvas, whose size is written here.
  useResizeObserver(box, ({ width, height }) => {
    const element = canvas.current;
    const pen = element?.getContext("2d");
    if (!element || !pen) return;
    // As many pixels as the screen really has. This empties the canvas as well.
    element.width = width * devicePixelRatio;
    element.height = height * devicePixelRatio;
    pen.scale(devicePixelRatio, devicePixelRatio);
    pen.strokeStyle = getComputedStyle(element).color;
    for (let line = 0; line < 14; line++) {
      pen.globalAlpha = 0.2 + line / 18;
      pen.beginPath();
      for (let x = 0; x <= width; x += 2) {
        const swing = Math.sin(x / 38 + line / 3) * Math.sin((x / width) * Math.PI);
        pen.lineTo(x, height / 2 + swing * (height / 2 - 12) * (1 - line / 16));
      }
      pen.stroke();
    }
  });

  return (
    <div
      ref={box}
      aria-hidden="true"
      className="relative h-40 overflow-hidden rounded-lg border border-border bg-card"
    >
      <canvas ref={canvas} className="absolute size-full text-primary" />
    </div>
  );
}

export default function UseResizeObserverBasic() {
  const [width, setWidth] = useState(100);
  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <Slider value={width} onValueChange={setWidth} min={30}>
        <SliderLabel>Width of the drawing</SliderLabel>
        <SliderValue />
      </Slider>
      <div style={{ width: `${width}%` }}>
        <Waves />
      </div>
    </div>
  );
}
