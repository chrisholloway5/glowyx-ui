import { cn } from "cn";
import { type ReactNode, useId } from "react";

/*
 * The marks of an icon that shows a state: a tick, an arrow, an exclamation mark. Each is in the
 * drawing in every state and comes and goes by CSS transitions alone. So a server draws the right one,
 * nothing plays when the page opens, and states that follow each other quickly end in the last one.
 *
 * Kept free of "use client": the icons work in server components.
 */

/**
 * The classes of a line that draws itself, 200 ms after its state has come, and as the second of two
 * another 150 ms later. It needs `pathLength={100}`. It leaves by a fade and is taken back unseen. It
 * is transparent before it is drawn, or its round end would show as a dot.
 */
export const drawnMark = (shown: boolean, second = false) =>
  cn(
    "[stroke-dasharray:100px]",
    !shown
      ? "opacity-0 [stroke-dashoffset:100px] [transition:opacity_100ms,stroke-dashoffset_0s_100ms]"
      : second
        ? "[stroke-dashoffset:0px] [transition:opacity_1ms_350ms,stroke-dashoffset_150ms_ease-out_350ms]"
        : "[stroke-dashoffset:0px] [transition:opacity_1ms_200ms,stroke-dashoffset_200ms_ease-out_200ms]",
  );

/** The classes of a mark that is no line. It grows round the middle of the icon a little as it comes. */
export const fadedMark = (shown: boolean) =>
  cn(
    "origin-center [transition-property:opacity,scale] duration-150 ease-out",
    shown ? "delay-75" : "opacity-0 [scale:0.6]",
  );

/** So much wider are the lines of a mark where they are cut out: 1.25 units of air on each side. */
const air = 2.5;

export interface MarksOverProps {
  /**
   * The marks, with lines that are so many units wider where they are cut out of the drawing. They are
   * filled in the icon's colour, so a mark that is a line needs `fill="none"`.
   */
  marks: (wider: number) => ReactNode;
  /** The drawing. */
  children: ReactNode;
}

/** A drawing that makes room for the marks over it, inside the svg of an icon. */
export function MarksOver({ marks, children }: MarksOverProps) {
  const mask = `${useId()}-mask`;
  return (
    <>
      {/* The room is cut out and not painted, so what is behind the icon shows in it. */}
      <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
        <path d="M0 0h24v24H0z" fill="#fff" stroke="none" />
        <g fill="#000" stroke="#000">
          {marks(air)}
        </g>
      </mask>
      <g mask={`url(#${mask})`}>{children}</g>
      <g fill="currentColor">{marks(0)}</g>
    </>
  );
}
