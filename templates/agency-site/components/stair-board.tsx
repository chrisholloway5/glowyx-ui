"use client";

import { buttonVariants, Slider, SliderLabel, SliderValue } from "glowyx-ui";
import { useState } from "react";
import { board as words } from "@/content/board";
import { locale } from "@/content/words";
import { addressOfSketch, limits, profileOf, type Sketch, sketchOf, strideOf } from "@/lib/stair";
import { Figure } from "./figure";

/** The drawing, in centimetres: the floor above on the left, and the longest room to its right. */
const ABOVE = 150;
const WIDE = ABOVE + limits.room.max + 30;
const HEAD = 185;
const FLOOR = 24;
const HIGH = HEAD + limits.height.max + FLOOR;

const metre = { style: "unit", unit: "meter", minimumFractionDigits: 2 } as const;
const inMetres = new Intl.NumberFormat(locale, { ...metre, maximumFractionDigits: 2 });
const inCm = new Intl.NumberFormat(locale, {
  style: "unit",
  unit: "centimeter",
  maximumFractionDigits: 1,
});

/** Two sliders and a stair: how many steps it takes, how long it gets, and whether it can run straight. */
export function StairBoard({ contact }: { contact: string }) {
  const [height, setHeight] = useState(words.start.height);
  const [room, setRoom] = useState(words.start.room);
  const sketch = sketchOf(height, room);
  const { steps, rise, going, length, fits } = sketch;
  const facts = [
    [words.steps, String(steps)],
    [words.step, `${inCm.format(rise)} × ${inCm.format(going)}`],
    [words.length, inMetres.format(length / 100)],
    [words.stride, inCm.format(strideOf(sketch))],
  ];
  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-8 @4xl/section:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] @4xl/section:items-end">
      <Drawing sketch={sketch} />
      <div className="min-w-0">
        <div className="grid gap-6 noscript:hidden">
          <Measure label={words.height} value={height} onChange={setHeight} {...limits.height} />
          <Measure label={words.room} value={room} onChange={setRoom} {...limits.room} />
        </div>
        <p className="hidden noscript:block">{words.noScript}</p>
        <dl className="mt-8 border-border border-b">
          {facts.map(([term, value]) => (
            <div
              key={term}
              className="flex flex-wrap items-baseline justify-between gap-x-6 border-border border-t py-2.5"
            >
              <dt className="min-w-0 text-muted-foreground text-sm">{term}</dt>
              <dd className="font-[family-name:var(--font-heading)] font-semibold tabular-nums">
                {value}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 min-h-14 text-pretty" aria-live="polite">
          {fits
            ? words.fits(inMetres.format((room - length) / 100))
            : words.turns(inMetres.format((length - room) / 100))}
        </p>
        <a
          href={`${contact}?stair=${addressOfSketch(sketch)}`}
          className={buttonVariants({ size: "lg", className: "mt-4 print:hidden" })}
        >
          {words.take}
        </a>
      </div>
    </div>
  );
}

function Measure({
  label,
  value,
  onChange,
  min,
  max,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
}) {
  return (
    <Slider
      value={value / 100}
      onValueChange={(metres) => onChange(Math.round(metres * 100))}
      min={min / 100}
      max={max / 100}
      step={0.01}
      largeStep={0.1}
      format={metre}
      locale={locale}
    >
      <SliderLabel>{label}</SliderLabel>
      <SliderValue />
    </Slider>
  );
}

function Drawing({ sketch }: { sketch: Sketch }) {
  const { height, room, rise, length, fits } = sketch;
  const top = HIGH - FLOOR - height;
  // The floor above is its first step, so there is one tread less than there are rises.
  const treads = profileOf({ ...sketch, steps: sketch.steps - 1 });
  return (
    <svg viewBox={`0 0 ${WIDE} ${HIGH}`} aria-hidden="true" className="w-full rtl:-scale-x-100">
      <g className="fill-foreground">
        <path d={`M0 ${top}h${ABOVE}v${FLOOR}H0z`} />
        <path d={`M0 ${HIGH - FLOOR}h${WIDE}v${FLOOR}H0z`} />
        <Figure x={ABOVE * 0.45} y={top} />
      </g>
      <path
        d={treads}
        transform={`translate(${ABOVE} ${top + rise})`}
        className={fits ? "fill-(--lime)" : "fill-none stroke-(--lime)"}
        strokeWidth={fits ? 0 : 3}
      />
      {!fits && (
        <svg x={ABOVE} y="0" width={room} height={HIGH} aria-hidden="true">
          <path d={treads} transform={`translate(0 ${top + rise})`} className="fill-(--lime)" />
        </svg>
      )}
      {/* The wall at the end of the room, and how far the stair comes. */}
      <path
        d={`M${ABOVE + room} ${HIGH - FLOOR}V${HIGH - FLOOR - 210}`}
        className="stroke-foreground"
        strokeWidth="5"
        strokeDasharray="14 10"
      />
      {fits && (
        <path
          d={`M${ABOVE + length} ${HIGH - FLOOR - 12}H${ABOVE + room}`}
          className="stroke-foreground"
          strokeWidth="2"
        />
      )}
    </svg>
  );
}
