import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";

export interface CopyCheckIconOwnProps extends StateIconOwnProps {
  /**
   * What is copied: two sheets, the link of a chain, or a clipboard, which stays and gets the tick on
   * its board. Default `"sheets"`.
   */
  shape?: "sheets" | "link" | "clipboard" | undefined;
}

export type CopyCheckIconProps = CopyCheckIconOwnProps &
  Omit<ComponentPropsWithoutRef<"svg">, "children">;

/** What gives way to the tick. */
const leaving =
  "origin-center opacity-[calc(1_-_var(--glowyx-icon-on))] [scale:calc(1_-_var(--glowyx-icon-on)*0.2)] [transition-property:opacity,scale] duration-150 ease-out";

/**
 * The tick draws itself in 200 ms once the drawing is half gone. On the way back it only fades: its
 * line is taken back afterwards, unseen. It is transparent before it is drawn, or its round end would
 * show as a dot.
 */
const tick = [
  "opacity-(--glowyx-icon-on) [stroke-dasharray:100px] [stroke-dashoffset:calc((1_-_var(--glowyx-icon-on))*100px)]",
  "ease-out [transition-property:stroke-dashoffset,opacity] [transition-duration:calc(var(--glowyx-icon-on)*200ms),calc((1_-_var(--glowyx-icon-on))*150ms)] [transition-delay:calc(150ms_-_var(--glowyx-icon-on)*75ms),calc(var(--glowyx-icon-on)*75ms)]",
].join(" ");

/** A copy symbol that turns into a tick. It holds no timer: whoever sets `on` also takes it back. */
export const CopyCheckIcon = forwardRef<SVGSVGElement, CopyCheckIconProps>(function CopyCheckIcon(
  { on, size, weight, label, shape = "sheets", className, ...props },
  ref,
) {
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label.
    <svg
      ref={ref}
      {...stateIconProps("copy-check-icon", { on, size, weight, label }, className, props)}
      {...props}
    >
      {shape === "clipboard" && (
        <>
          <path d="M8 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-1" />
          <rect x="8" y="3" width="8" height="4" rx="1" />
        </>
      )}
      <g data-slot="copy-check-icon-drawing" className={leaving}>
        {shape === "sheets" && (
          <>
            <path
              data-slot="copy-check-icon-sheet"
              d="M5 15a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2"
              className="transition-[translate] duration-150 ease-out [translate:calc(var(--glowyx-icon-on)*3px)_calc(var(--glowyx-icon-on)*3px)]"
            />
            <rect x="9" y="9" width="12" height="12" rx="2" />
          </>
        )}
        {shape === "link" && (
          <g transform="rotate(-45 12 12)">
            <path d="M10 8H7a4 4 0 0 0 0 8h3M14 8h3a4 4 0 0 1 0 8h-3M8.5 12h7" />
          </g>
        )}
        {shape === "clipboard" && <path d="M9 12h6M9 16h4" />}
      </g>
      <path
        data-slot="copy-check-icon-tick"
        d={shape === "clipboard" ? "m9 14 2.25 2.25L15.5 12" : "m4 12.5 5 5L20 6.5"}
        pathLength={100}
        className={tick}
      />
    </svg>
  );
});
