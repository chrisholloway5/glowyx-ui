"use client";

import { cn } from "cn";
import { LocatorMap, type LocatorMapDrawing, LocatorMapPin } from "glowyx-ui";
import { type CSSProperties, type ReactNode, useMemo } from "react";
import type { StreetPlan } from "./contact-map-data";

/** Where in the frame the door stands: in the middle of what the card leaves free, at every width. */
const place = cn(
  "[--door-x:50%] [--door-y:50%] @2xl/section:[--door-y:calc(50%-2.5rem)]",
  "@4xl/section:[--door-x:calc(50%+var(--facts)/2)] @4xl/section:[--door-y:50%]",
);

/** From the door to where the map ends for the eye on each side: at its edge, or at the card that lies on it. */
const room = cn(
  "[--door:50cqw] [--card:0px] @4xl/section:[--door:calc(50cqw+var(--facts)/2)] @4xl/section:[--card:calc(var(--facts)+1.5rem)]",
  "[--room-left:calc(var(--door)-var(--card))] [--room-right:calc(100cqw-var(--door))]",
  "rtl:[--room-left:calc(100cqw-var(--door))] rtl:[--room-right:calc(var(--door)-var(--card))]",
);

/**
 * The size of a name on the map, in units of the drawing: none where the edge or the card would cut it in two. A
 * letter counts as 0.65 of its height, which is more than one takes on average, also in a wide font.
 */
function nameSize(text: string, fromDoor: number) {
  const half = (text.length * 11 * 0.65) / 2;
  const left = `var(--room-left) - ${(half - fromDoor) / 10}rem`;
  const right = `var(--room-right) - ${(half + fromDoor) / 10}rem`;
  return `clamp(0px, 999 * min(${left}, ${right}), 11px)`;
}

export interface ContactMapPlanProps {
  plan: StreetPlan;
  /** What it shows, in a sentence. */
  label: string;
  title: string;
  description?: string;
  /** What a press on the pin shows. */
  note?: ReactNode;
}

/**
 * The drawn plan: water, parks and names, the blocks of a Locator Map over them, and its pin. It asks nobody for
 * anything. It is larger than its frame, and lies so that the door is where nothing covers it.
 */
export function ContactMapPlan({ plan, label, title, description, note }: ContactMapPlanProps) {
  const {
    size,
    door,
    blocks = "",
    green,
    water,
    waterWidth = 40,
    bridges,
    names = [],
    picture,
  } = plan;
  const [width, height] = size;
  const [x, y] = door;
  const map = useMemo<LocatorMapDrawing>(
    () => ({ viewBox: [0, 0, width, height], path: blocks, project: () => ({ x, y }) }),
    [width, height, blocks, x, y],
  );
  return (
    <div
      className={cn("@container/map absolute inset-0 overflow-hidden", place)}
      style={
        {
          "--plan-width": `${width / 10}rem`,
          "--plan-height": `${height / 10}rem`,
          "--from-left": x / width,
          "--from-top": y / height,
        } as CSSProperties
      }
    >
      <div
        className={cn(
          "absolute top-[calc(var(--door-y)-var(--from-top)*var(--plan-height))] h-(--plan-height) w-(--plan-width)",
          // A map isn't turned round for a language that is written from right to left, but the card changes sides.
          "start-[calc(var(--door-x)-var(--from-start)*var(--plan-width))] [--from-start:var(--from-left)] rtl:[--from-start:calc(1-var(--from-left))]",
          room,
        )}
      >
        {picture ? (
          <div className="absolute inset-0 *:size-full *:object-fill">{picture}</div>
        ) : (
          <svg
            aria-hidden="true"
            viewBox={`0 0 ${width} ${height}`}
            className="absolute inset-0 size-full fill-none [print-color-adjust:exact] forced-colors:hidden"
          >
            {water && (
              <path
                d={water}
                strokeWidth={waterWidth}
                className="stroke-[color-mix(in_oklab,var(--info)_24%,var(--background))]"
              />
            )}
            {bridges && <path d={bridges} strokeWidth={18} className="stroke-background" />}
            {green && (
              <path
                d={green}
                className="fill-[color-mix(in_oklab,var(--success)_22%,var(--background))]"
              />
            )}
          </svg>
        )}
        <LocatorMap label={label} map={map} view="all" className="absolute inset-0 gap-0">
          <LocatorMapPin
            value="door"
            title={title}
            description={description}
            latitude={0}
            longitude={0}
          >
            {note}
          </LocatorMapPin>
        </LocatorMap>
        {!picture && names.length > 0 && (
          <svg
            aria-hidden="true"
            viewBox={`0 0 ${width} ${height}`}
            className="pointer-events-none absolute inset-0 size-full fill-muted-foreground forced-colors:fill-[CanvasText]"
          >
            {names.map(({ text, x: nameX, y: nameY, turn = 0 }) => (
              <text
                key={`${text} ${nameX} ${nameY}`}
                transform={`translate(${nameX} ${nameY}) rotate(${turn})`}
                textAnchor="middle"
                dominantBaseline="central"
                style={{ fontSize: nameSize(text, nameX - x) }}
              >
                {text}
              </text>
            ))}
          </svg>
        )}
      </div>
    </div>
  );
}
