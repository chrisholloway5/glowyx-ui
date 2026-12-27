"use client";

import {
  LocatorMap,
  type LocatorMapDrawing,
  LocatorMapPin,
  OpeningHours,
  type OpeningHoursProps,
  OpeningHoursTable,
} from "glowyx-ui";
import { type CSSProperties, useMemo } from "react";
import { labels as ourLabels, type SmallPlan } from "./site-footer-contact-data";

/** The hours of the week. Some of their words are functions, which only a part that runs in the browser can hand on. */
export function SiteFooterContactHours({
  labels: ownLabels,
  ...props
}: Omit<OpeningHoursProps, "labels"> & { labels: Partial<typeof ourLabels> | undefined }) {
  const labels = { ...ourLabels, ...ownLabels };
  return (
    <OpeningHours weekStartsOn={1} {...props} labels={labels} className="max-w-none">
      <OpeningHoursTable aria-label={labels.hours} />
    </OpeningHours>
  );
}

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

/**
 * The plan of your streets, larger than its frame, with the door in the middle of what is seen. It is drawn with the page
 * and asks nobody for anything.
 */
export function SiteFooterContactPlan({
  plan,
  label,
  title,
  address,
}: {
  plan: SmallPlan;
  label: string;
  title: string;
  address: string;
}) {
  const { size, door, blocks, green, water, waterWidth = 40, bridges, names = [] } = plan;
  const [width, height] = size;
  const [x, y] = door;
  const map = useMemo<LocatorMapDrawing>(
    () => ({ viewBox: [0, 0, width, height], path: blocks, project: () => ({ x, y }) }),
    [width, height, blocks, x, y],
  );
  const whole = `0 0 ${width} ${height}`;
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
      <div className="absolute start-[calc(50%-var(--from-start)*var(--plan-width))] top-[calc(50%-var(--from-top)*var(--plan-height)+0.75rem)] h-(--plan-height) w-(--plan-width) [--from-start:var(--from-left)] rtl:[--from-start:calc(1-var(--from-left))] [--room-bottom:calc(50cqh-0.75rem)] [--room-left:50cqw] [--room-right:50cqw] [--room-top:calc(50cqh+0.75rem)]">
        <svg
          aria-hidden="true"
          viewBox={whole}
          className="absolute inset-0 size-full fill-none [print-color-adjust:exact] forced-colors:hidden"
        >
          <path
            d={water}
            strokeWidth={waterWidth}
            className="stroke-[color-mix(in_oklab,var(--info)_24%,var(--background))]"
          />
          <path d={bridges} strokeWidth={18} className="stroke-background" />
          <path
            d={green}
            className="fill-[color-mix(in_oklab,var(--success)_22%,var(--background))]"
          />
        </svg>
        <LocatorMap label={label} map={map} view="all" className="absolute inset-0 gap-0">
          <LocatorMapPin value="door" title={title} latitude={0} longitude={0}>
            {address}
          </LocatorMapPin>
        </LocatorMap>
        <svg
          aria-hidden="true"
          viewBox={whole}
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
      </div>
    </div>
  );
}
