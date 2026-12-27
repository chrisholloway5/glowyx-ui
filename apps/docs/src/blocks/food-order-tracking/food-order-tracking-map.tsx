import { cn } from "cn";
import { BikeIcon, HouseIcon, StoreIcon } from "lucide-react";
import type { ReactNode } from "react";

type Point = readonly [x: number, y: number];

export interface FoodPlan {
  /**
   * The streets, the parks and the river, each as one path. Draw them some 300 units further than the way on each side:
   * the way is always in sight as a whole, and what is around it fills the room that is left.
   */
  streets?: string;
  green?: string;
  water?: string;
  /** The way from the kitchen to the door, corner by corner. */
  way: readonly Point[];
}

/** So much room is left around the way, for the marks at its ends. */
const AROUND = 34;

function boxAround(way: readonly Point[]) {
  const [xs, ys] = [way.map(([x]) => x), way.map(([, y]) => y)];
  const [left, top] = [Math.min(...xs) - AROUND, Math.min(...ys) - AROUND];
  return [left, top, Math.max(...xs) + AROUND - left, Math.max(...ys) + AROUND - top].join(" ");
}

/** Where somebody is who has done this share of the way, and the corners behind them. */
export function placeOn(way: readonly Point[], along: number): { at: Point; done: Point[] } {
  const legs = way.slice(1).map((to, i) => {
    const from = way[i] as Point;
    return { from, to, length: Math.hypot(to[0] - from[0], to[1] - from[1]) };
  });
  const all = legs.reduce((sum, { length }) => sum + length, 0);
  let left = Math.min(1, Math.max(0, along)) * all;
  const done: Point[] = way.slice(0, 1);
  for (const { from, to, length } of legs) {
    if (left < length) {
      const share = left / length;
      const at = [
        from[0] + (to[0] - from[0]) * share,
        from[1] + (to[1] - from[1]) * share,
      ] as const;
      return { at, done: [...done, at] };
    }
    left -= length;
    done.push(to);
  }
  return { at: way.at(-1) ?? [0, 0], done };
}

const line = (points: readonly Point[]) => points.map((point) => point.join(" ")).join("L");

function Mark({ at, className, children }: { at: Point; className?: string; children: ReactNode }) {
  return (
    <g transform={`translate(${at[0]} ${at[1]})`}>
      <circle
        r="15"
        className={cn(
          "fill-card stroke-2 stroke-foreground forced-colors:fill-[Canvas] forced-colors:stroke-[CanvasText]",
          className,
        )}
      />
      {children}
    </g>
  );
}
const sign = { x: -8, y: -8, width: 16, height: 16 };

/** The way from the kitchen to the door, and whoever is on it. */
export function FoodMap({
  plan: { streets, green, water, way },
  along,
  label,
  className,
}: {
  plan: FoodPlan;
  /** How much of the way is done. Without it nobody is on it yet. */
  along?: number | undefined;
  label: string;
  className?: string;
}) {
  const [shop, home] = [way[0], way.at(-1)];
  if (!shop || !home) return null;
  const rider = along === undefined ? null : placeOn(way, along);
  return (
    <div
      role="img"
      aria-label={label}
      suppressHydrationWarning
      className={cn(
        "relative min-w-0 overflow-hidden rounded-xl border border-border bg-[color-mix(in_oklab,var(--foreground)_9%,var(--background))] [print-color-adjust:exact]",
        className,
      )}
    >
      <svg
        aria-hidden="true"
        viewBox={boxAround(way)}
        className="absolute inset-0 size-full overflow-visible fill-none"
      >
        <path
          d={green}
          className="fill-[color-mix(in_oklab,var(--success)_22%,var(--background))] forced-colors:fill-[Canvas]"
        />
        <path
          d={water}
          strokeWidth="26"
          className="stroke-[color-mix(in_oklab,var(--info)_24%,var(--background))] forced-colors:hidden"
        />
        <path
          d={streets}
          strokeWidth="9"
          className="stroke-background forced-colors:stroke-1 forced-colors:stroke-[GrayText]"
        />
        <path
          d={`M${line(way)}`}
          strokeWidth="4"
          strokeLinejoin="round"
          strokeLinecap="round"
          strokeDasharray="1 9"
          className="stroke-foreground/70 forced-colors:stroke-[CanvasText]"
        />
        {rider && (
          <path
            d={`M${line(rider.done)}`}
            strokeWidth="5"
            strokeLinejoin="round"
            strokeLinecap="round"
            className="stroke-primary forced-colors:stroke-[Highlight]"
          />
        )}
        <Mark at={shop}>
          <StoreIcon {...sign} className="text-foreground" />
        </Mark>
        <Mark at={home}>
          <HouseIcon {...sign} className="text-foreground" />
        </Mark>
        {rider && (
          <Mark
            at={rider.at}
            className="fill-primary stroke-background forced-colors:fill-[Highlight]"
          >
            <BikeIcon
              {...sign}
              className="text-primary-foreground forced-colors:text-[HighlightText]"
            />
          </Mark>
        )}
      </svg>
    </div>
  );
}
