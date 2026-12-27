import type { CSSProperties } from "react";
import type { SmallPlan } from "./bento-local-data";

/** A drawing of the streets for the eye. The address stands beside it as text, so nobody is told of it twice. */
export function BentoLocalPlan({ plan }: { plan: SmallPlan }) {
  const { size, door, blocks, green, water, waterWidth = 40, bridges } = plan;
  const [width, height] = size;
  const [x, y] = door;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={
        {
          "--plan-width": `${width / 10}rem`,
          "--plan-height": `${height / 10}rem`,
          "--from-left": x / width,
          "--from-top": y / height,
        } as CSSProperties
      }
    >
      <div className="absolute top-[calc(50%-var(--from-top)*var(--plan-height)+0.75rem)] start-[calc(50%-var(--from-start)*var(--plan-width))] h-(--plan-height) w-(--plan-width) [--from-start:var(--from-left)] rtl:[--from-start:calc(1-var(--from-left))]">
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${width} ${height}`}
          className="absolute inset-0 size-full fill-none [print-color-adjust:exact]"
        >
          <g className="forced-colors:hidden">
            <path
              d={water}
              strokeWidth={waterWidth}
              className="stroke-[color-mix(in_oklab,var(--info)_24%,var(--card))]"
            />
            <path d={bridges} strokeWidth={18} className="stroke-card" />
            <path d={green} className="fill-[color-mix(in_oklab,var(--success)_22%,var(--card))]" />
          </g>
          <path
            d={blocks}
            className="fill-[color-mix(in_oklab,var(--muted-foreground)_18%,var(--background))] forced-colors:fill-none forced-colors:stroke-[CanvasText]"
          />
        </svg>
        {/* The point of the pin is on your door, also where the page runs from right to left. */}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 32"
          className="absolute top-[calc(var(--from-top)*100%-2rem)] start-[calc(var(--from-start)*100%-0.75rem)] h-8 w-6 overflow-visible fill-primary stroke-background drop-shadow-[0_1px_2px_--theme(--color-black/30%)] forced-colors:fill-[CanvasText] forced-colors:stroke-[Canvas]"
        >
          <path
            d="M12 31C9 25 2 19 2 11.5a10 10 0 0 1 20 0C22 19 15 25 12 31Z"
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <circle
            cx={12}
            cy={11.5}
            r={3.5}
            className="fill-primary-foreground stroke-none forced-colors:fill-[Canvas]"
          />
        </svg>
      </div>
    </div>
  );
}
