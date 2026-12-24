"use client";

import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef, useId, useState } from "react";
import { type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";

export interface TransferProgressIconOwnProps extends Omit<StateIconOwnProps, "on"> {
  /** How far the transfer is. Default `"idle"`. */
  state?: "idle" | "waiting" | "running" | "paused" | "done" | "failed" | undefined;
  /**
   * How much has arrived, from 0 to 1. Left out, or not a number, a quarter of the ring turns. A lower
   * value than before is passed over until the state changes.
   */
  value?: number | undefined;
  /** What is drawn before it starts. `cloud` is a download too. Default `"download"`. */
  kind?: "download" | "upload" | "cloud" | undefined;
  /**
   * What stands in the ring while it runs: the arrow, a square to stop it, or the percentage. That
   * needs a `size` of 32 or more and a `value`; without them the square is drawn. Default `"stop"`.
   */
  inside?: "arrow" | "stop" | "percent" | undefined;
  /** Uses the brand's and the status colours. `false` keeps the colour of the text around it. Default `true`. */
  colored?: boolean | undefined;
}

export type TransferProgressIconProps = TransferProgressIconOwnProps &
  Omit<ComponentPropsWithoutRef<"svg">, "children">;

/** Forced colours leave an svg its own colour, which their background may swallow. */
const tones = {
  idle: "",
  waiting: "",
  running: "text-primary forced-colors:text-inherit",
  paused: "text-primary forced-colors:text-inherit",
  done: "text-success forced-colors:text-inherit",
  failed: "text-destructive forced-colors:text-inherit",
};

/** Where the arrow stands before it starts, how long its shaft is, and where it goes in the ring. */
const arrows = {
  download: { idle: "", shaft: "[stroke-dasharray:11.5px_40px]", ring: "[translate:0_1px]" },
  upload: { idle: "", shaft: "[stroke-dasharray:11.5px_40px]", ring: "[translate:0_4.5px]" },
  cloud: {
    idle: "[translate:0_5.5px]",
    shaft: "[stroke-dasharray:9px_40px]",
    ring: "[translate:0_1px]",
  },
};

const holders = {
  download: "M4 15.5v2.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2.5",
  upload: "M4 15.5v2.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2.5",
  cloud:
    "M7.25 15.5H6.5a4.25 4.25 0 0 1-.7-8.44 6.5 6.5 0 0 1 12.37 1.2A3.75 3.75 0 0 1 17.5 15.5h-.75",
};

const held = "[animation-play-state:paused]";
const gone = "opacity-0 [scale:0.4]";
const moving = "origin-center [transition-property:opacity,scale] duration-150 ease-out";

/** Ready isn't yet saved: until the state says done, the ring keeps a gap. */
const almost = 0.93;

/** One icon for a file on its way: an arrow, a ring that fills round a stop square, and a tick. */
export const TransferProgressIcon = forwardRef<SVGSVGElement, TransferProgressIconProps>(
  function TransferProgressIcon(
    {
      state: asked = "idle",
      value,
      kind = "download",
      inside = "stop",
      colored = true,
      size,
      weight,
      label,
      className,
      ...props
    },
    ref,
  ) {
    const mask = `${useId()}-mask`;
    // From plain JavaScript a state can be any word, as from a server that knows one more.
    const state = Object.hasOwn(tones, asked) ? asked : "idle";
    const given =
      typeof value === "number" && Number.isFinite(value)
        ? Math.min(1, Math.max(0, value))
        : undefined;
    // Servers send lower numbers after they have sent a part again. The ring never runs back for it.
    const [seen, setSeen] = useState({ state, most: given });
    let most = given;
    if (seen.state === state && seen.most !== undefined) most = Math.max(seen.most, given ?? 0);
    if (seen.state !== state || seen.most !== most) setSeen({ state, most });
    const reached = given === undefined ? undefined : most;

    const running = state === "running";
    const inRing = running || state === "paused";
    const drawn = reached === undefined ? undefined : Math.min(reached, almost) * 100;
    const turns = inRing && drawn === undefined;

    const room = typeof size === "number" && size >= 32;
    // Rounded down, and never 100 for the same reason as the gap.
    const percent =
      running && inside === "percent" && room && reached !== undefined
        ? Math.floor(Math.min(reached, 0.99) * 100 + 1e-9)
        : undefined;
    const arrow = state === "idle" || state === "waiting" || (running && inside === "arrow");
    const square = inRing && !arrow && percent === undefined;
    const place = arrows[kind];

    return (
      // biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label.
      <svg
        ref={ref}
        {...stateIconProps(
          "transfer-progress-icon",
          { on: false, size, weight, label },
          cn(
            "overflow-visible transition-colors duration-150 motion-reduce:transition-none",
            colored && tones[state],
            className,
          ),
          props,
        )}
        data-off={undefined}
        data-state={state}
        {...props}
      >
        <path
          data-slot="transfer-progress-icon-holder"
          d={holders[kind]}
          className={cn("transition-opacity duration-150", state !== "idle" && "opacity-0")}
        />
        {/* A quarter at the foot, where the tray was, grows into the ring that turns while it waits,
            and that one closes into the track. */}
        <g
          data-slot="transfer-progress-icon-wait"
          className={cn(
            "origin-center",
            state !== "idle" && "animate-spin [animation-duration:3s] motion-reduce:animate-none",
            state !== "waiting" && held,
          )}
        >
          <circle
            data-slot="transfer-progress-icon-track"
            cx="12"
            cy="12"
            r="10"
            pathLength={100}
            transform="rotate(45 12 12)"
            className={cn(
              "[transition:stroke-dasharray_250ms_ease-out,opacity_150ms]",
              state === "waiting" ? "opacity-40" : inRing ? "opacity-20" : "opacity-0",
              state === "idle"
                ? "[stroke-dasharray:25px_100px]"
                : state === "waiting"
                  ? "[stroke-dasharray:75px_100px]"
                  : "[stroke-dasharray:100px_100px]",
            )}
          />
        </g>
        <g
          data-slot="transfer-progress-icon-turn"
          // Held and not taken away when it is done, so that the ring closes from where it is. With a
          // value too: some servers name the size only when all of it is there.
          className={cn(
            "origin-center",
            (turns || state === "done") && "animate-spin motion-reduce:animate-none",
            !(running && turns) && held,
          )}
        >
          {/* Failed, the ring begins at the lower left and ends in an arrow at the lower right. */}
          <g
            data-slot="transfer-progress-icon-ring"
            className={cn(
              "origin-center transition-[rotate] duration-250 ease-out",
              state === "failed" ? "[rotate:-144deg]" : "[rotate:0deg]",
            )}
          >
            <circle
              data-slot="transfer-progress-icon-arc"
              cx="12"
              cy="12"
              r="10"
              pathLength={100}
              transform="rotate(-90 12 12)"
              className={cn(
                "[transition:stroke-dasharray_200ms_ease-out,opacity_150ms]",
                state === "done" && "[stroke-dasharray:100px_100px]",
                state === "failed" && "[stroke-dasharray:80px_100px]",
                turns &&
                  "[stroke-dasharray:25px_100px] motion-reduce:[stroke-dasharray:75px_100px]",
                (state === "idle" || state === "waiting") && "[stroke-dasharray:1px_100px]",
                // A line of no length would still show its round ends.
                (state === "idle" || state === "waiting" || (inRing && drawn === 0)) && "opacity-0",
              )}
              style={
                inRing && drawn !== undefined ? { strokeDasharray: `${drawn}px 100px` } : undefined
              }
            />
          </g>
        </g>
        <path
          data-slot="transfer-progress-icon-again"
          d="M21.9 20.1h-4v-4"
          className={cn(
            "origin-[17.9px_20.1px] [transition-property:opacity,scale] duration-150 ease-out",
            state === "failed" ? "delay-150" : "opacity-0 [scale:0.4]",
          )}
        />
        <g data-slot="transfer-progress-icon-arrow" className={cn(moving, !arrow && gone)}>
          <g
            data-slot="transfer-progress-icon-place"
            className={cn(
              "transition-[translate] duration-200 ease-out",
              state === "idle" ? place.idle || "[translate:0px]" : place.ring,
            )}
          >
            <g transform={kind === "upload" ? "matrix(1 0 0 -1 0 18.5)" : undefined}>
              <path
                data-slot="transfer-progress-icon-shaft"
                d="M12 15V3.5"
                className={cn(
                  "transition-[stroke-dasharray] duration-200 ease-out",
                  state === "idle" ? place.shaft : "[stroke-dasharray:8px_40px]",
                )}
              />
              <path d="m8 11 4 4 4-4" />
            </g>
          </g>
        </g>
        {/* The slot between the bars is cut out and not painted, so what is behind the icon shows in it.
            Two bars side by side would show their seam while they are a square. */}
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <path d="M0 0h24v24H0z" fill="#fff" stroke="none" />
          <path
            data-slot="transfer-progress-icon-slot"
            d="M12 6v12"
            stroke="#000"
            className={cn(
              "transition-[stroke-width] duration-150 ease-out",
              state === "paused" ? "[stroke-width:2.5px]" : "[stroke-width:0px]",
            )}
          />
        </mask>
        <g mask={`url(#${mask})`}>
          <rect
            data-slot="transfer-progress-icon-square"
            x="8.25"
            y="8.25"
            width="7.5"
            height="7.5"
            rx="1"
            fill="currentColor"
            stroke="none"
            className={cn(moving, !square && gone)}
          />
        </g>
        {percent !== undefined && (
          <text
            data-slot="transfer-progress-icon-percent"
            x="12"
            y="15"
            textAnchor="middle"
            fill="currentColor"
            stroke="none"
            className="font-semibold text-[8.5px] tabular-nums"
          >
            {percent}
          </text>
        )}
        <path
          data-slot="transfer-progress-icon-tick"
          d="m7.75 12.25 3 3 5.5-6"
          pathLength={100}
          className={cn(
            "[stroke-dasharray:100px]",
            state === "done"
              ? "[stroke-dashoffset:0px] [transition:opacity_1ms_200ms,stroke-dashoffset_200ms_ease-out_200ms]"
              : "opacity-0 [stroke-dashoffset:100px] [transition:opacity_100ms,stroke-dashoffset_0s_100ms]",
          )}
        />
      </svg>
    );
  },
);
