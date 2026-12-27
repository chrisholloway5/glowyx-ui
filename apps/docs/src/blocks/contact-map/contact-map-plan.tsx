"use client";

import { cn } from "cn";
import { LocatorMap, type LocatorMapDrawing, LocatorMapPin } from "glowyx-ui";
import { type CSSProperties, type ReactNode, useMemo } from "react";
import type { StreetPlan } from "./contact-map-data";

/** Where in the frame the door stands: in the middle of what the card leaves free, at every width. */
const place = cn(
  "[--card-side:0rem] [--card-foot:0rem] @2xl/section:[--card-foot:5rem] @4xl/section:[--card-foot:0rem] @4xl/section:[--card-side:calc(var(--facts)+1.5rem)]",
  "[--door-x:50cqw] [--door-y:calc(50cqh-var(--card-foot)/2)] @4xl/section:[--door-x:calc(50cqw+var(--facts)/2)]",
);

/** How far it is from the door to the end of what is seen of the map, to each side. */
const room = cn(
  "[--room-top:var(--door-y)] [--room-bottom:calc(100cqh-var(--door-y)-var(--card-foot))]",
  "[--room-left:calc(var(--door-x)-var(--card-side))] [--room-right:calc(100cqw-var(--door-x))]",
  "rtl:[--room-left:calc(100cqw-var(--door-x))] rtl:[--room-right:calc(var(--door-x)-var(--card-side))]",
);

/**
 * The size of a name on the map, in units of the drawing: none where the frame, or what lies on it, would cut the name
 * in two. A letter counts as 0.65 of its height, which is more than one takes on average, also in a wide font.
 */
function nameSize(text: string, right: number, down: number, turn: number) {
  const tilt = (turn * Math.PI) / 180;
  const half = (text.length * 11 * 0.65) / 2;
  const wide = half * Math.cos(tilt) + 2;
  const high = half * Math.abs(Math.sin(tilt)) + 6;
  const rooms = [
    ["left", wide - right],
    ["right", wide + right],
    ["top", high - down],
    ["bottom", high + down],
  ] as const;
  // Rounded, as a browser and your server may reckon the last places otherwise.
  const over = rooms.map(([side, need]) => `var(--room-${side}) - ${(need / 10).toFixed(2)}rem`);
  return `clamp(0px, 999 * min(${over.join(", ")}), 11px)`;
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
      className="absolute inset-0 overflow-hidden [container-type:size]"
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
          place,
          room,
          "absolute top-[calc(var(--door-y)-var(--from-top)*var(--plan-height))] h-(--plan-height) w-(--plan-width)",
          // A map isn't turned round for a language that is written from right to left, but the card changes sides.
          "start-[calc(var(--door-x)-var(--from-start)*var(--plan-width))] [--from-start:var(--from-left)] rtl:[--from-start:calc(1-var(--from-left))]",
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
                style={{ fontSize: nameSize(text, nameX - x, nameY - y, turn) }}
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
