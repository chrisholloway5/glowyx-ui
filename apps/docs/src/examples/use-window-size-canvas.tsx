"use client";

import { Label, Switch, useWindowSize } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

function Stars() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const size = useWindowSize();

  useEffect(() => {
    const element = canvas.current;
    const pen = element?.getContext("2d");
    if (!size || !element || !pen) return;
    // As many pixels as the screen really has. Setting the size also empties the canvas.
    element.width = size.width * devicePixelRatio;
    element.height = size.height * devicePixelRatio;
    pen.scale(devicePixelRatio, devicePixelRatio);
    pen.fillStyle = getComputedStyle(element).color;
    // One star for each square of 90 px, moved from its corner by numbers that only look random.
    for (let x = 0; x < size.width; x += 90) {
      for (let y = 0; y < size.height; y += 90) {
        const chance = Math.abs(Math.sin(x * 12.9 + y * 78.2) * 43758.5) % 1;
        pen.globalAlpha = 0.25 + chance / 2;
        pen.beginPath();
        pen.arc(x + chance * 90, y + ((chance * 7) % 1) * 90, 1 + chance * 1.5, 0, Math.PI * 2);
        pen.fill();
      }
    }
  }, [size]);

  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden text-primary"
    >
      <canvas ref={canvas} className="max-w-none" style={size} />
    </div>,
    document.body,
  );
}

export default function UseWindowSizeCanvas() {
  const [shown, setShown] = useState(false);
  return (
    <>
      <Label>
        <Switch checked={shown} onCheckedChange={setShown} /> Stars over the whole window
      </Label>
      {shown && <Stars />}
    </>
  );
}
