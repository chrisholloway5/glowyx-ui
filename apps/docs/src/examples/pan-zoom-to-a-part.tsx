"use client";

import { Button, PanZoom, type PanZoomActions, PanZoomContent, PanZoomControls } from "glowyx-ui";
import { useRef } from "react";

/** The plan's own size. */
const width = 1200;
const height = 720;

const halls = [
  { name: "Ancient Egypt", from: "3000 BC", x: 40, y: 40, width: 360, height: 300 },
  { name: "Greece and Rome", from: "800 BC", x: 400, y: 40, width: 420, height: 300 },
  { name: "Middle Ages", from: "AD 500", x: 820, y: 40, width: 340, height: 300 },
  { name: "Renaissance", from: "1400", x: 40, y: 340, width: 400, height: 340 },
  { name: "Modern art", from: "1860", x: 440, y: 340, width: 480, height: 340 },
];

export default function PanZoomToAPart() {
  const plan = useRef<PanZoomActions>(null);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <PanZoom label="Halls of the museum" actionsRef={plan}>
        <PanZoomContent width={width} height={height}>
          <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
            {halls.map(({ name, from, ...box }) => (
              <g key={name} direction="ltr" className="fill-foreground">
                <rect {...box} className="fill-card stroke-6 stroke-foreground" />
                <text x={box.x + 28} y={box.y + 56} className="font-medium text-[30px]">
                  {name}
                </text>
                <text
                  x={box.x + 28}
                  y={box.y + 90}
                  className="fill-muted-foreground text-[22px] tabular-nums"
                >
                  {from}
                </text>
              </g>
            ))}
          </svg>
        </PanZoomContent>
        <PanZoomControls />
      </PanZoom>
      <div className="flex flex-wrap gap-2">
        {halls.map((hall) => (
          <Button
            key={hall.name}
            variant="outline"
            size="sm"
            onClick={() =>
              plan.current?.showArea({
                x: (hall.x - 30) / width,
                y: (hall.y - 30) / height,
                width: (hall.width + 60) / width,
                height: (hall.height + 60) / height,
              })
            }
          >
            {hall.name}
          </Button>
        ))}
        <Button variant="ghost" size="sm" onClick={() => plan.current?.fit()}>
          All halls
        </Button>
      </div>
    </div>
  );
}
