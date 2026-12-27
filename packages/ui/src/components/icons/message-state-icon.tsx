import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef, useId } from "react";
import { iconWeights, type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";
import { fadedMark } from "../../lib/state-marks.js";

export interface MessageStateIconOwnProps extends Omit<StateIconOwnProps, "on"> {
  /**
   * How far the message is: `sending`, `sent` to the server, `delivered` to the other's device, `read`,
   * or `failed`. Default `"sending"`.
   */
  state?: "sending" | "sent" | "delivered" | "read" | "failed" | undefined;
}

export type MessageStateIconProps = MessageStateIconOwnProps &
  Omit<ComponentPropsWithoutRef<"svg">, "children">;

const states = ["sending", "sent", "delivered", "read", "failed"];

/** The size of the ticks in the pill of a message that was read, of the size they have without it. */
const small = 0.72;

/*
 * What belongs to a later state moves as it comes and goes at once, and the clock the other way round:
 * a message that goes back is another one, or a new try.
 */

/** A line that draws itself. It is transparent before, or its round end would show as a dot. */
const line = (shown: boolean) =>
  cn(
    "[stroke-dasharray:100px]",
    shown
      ? "[stroke-dashoffset:0px] [transition:opacity_1ms_100ms,stroke-dashoffset_200ms_ease-out_100ms]"
      : "opacity-0 [stroke-dashoffset:100px]",
  );

/** The second tick. Behind the first it is drawn already, and where there is none it follows it. */
const second = {
  none: "opacity-0 [stroke-dashoffset:101px]",
  behind: "opacity-0 [translate:-7.5px_0px]",
  beside: "[transition:translate_200ms_ease-out,stroke-dashoffset_150ms_ease-out_300ms]",
};

const shape = (shown: boolean) => (shown ? fadedMark(true) : "origin-center opacity-0 [scale:0.6]");
const clock = (shown: boolean) => (shown ? undefined : fadedMark(false));

/** A clock, one tick, two ticks, and a pill they are cut out of. All of it is CSS on the state. */
export const MessageStateIcon = forwardRef<SVGSVGElement, MessageStateIconProps>(
  function MessageStateIcon(
    { state: asked = "sending", size, weight = "regular", label, className, ...props },
    ref,
  ) {
    const id = useId();
    // From plain JavaScript a state can be any word, as from a server that knows one more.
    const state = states.includes(asked) ? asked : "sending";
    const sending = state === "sending";
    const failed = state === "failed";
    const read = state === "read";
    const sent = state === "sent";
    const both = read || state === "delivered";

    const ticks = (strokeWidth: number) => (
      <g
        data-slot="message-state-icon-ticks"
        strokeWidth={strokeWidth}
        className={cn(
          "origin-center",
          read && "[scale:0.72] transition-[scale] duration-200 ease-out",
        )}
      >
        {/* One tick stands in the middle, and makes room for the second. */}
        <g
          data-slot="message-state-icon-row"
          className={
            sent ? "[translate:3.75px_0px]" : "transition-[translate] duration-200 ease-out"
          }
        >
          <path
            data-slot="message-state-icon-tick"
            d="m2 13 4 4L14.5 7"
            pathLength={100}
            className={line(sent || both)}
          />
          <path
            data-slot="message-state-icon-tick"
            d="m12.5 16 1 1L22 7"
            pathLength={100}
            className={cn(
              "[stroke-dasharray:100px_200px]",
              second[both ? "beside" : sent ? "behind" : "none"],
            )}
          />
        </g>
      </g>
    );

    return (
      // biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label.
      <svg
        ref={ref}
        {...stateIconProps(
          "message-state-icon",
          { on: true, size, weight, label },
          className,
          props,
        )}
        data-on={undefined}
        data-state={state}
        {...props}
      >
        <circle
          data-slot="message-state-icon-ring"
          cx="12"
          cy="12"
          r="9"
          className={clock(sending || failed)}
        />
        <path data-slot="message-state-icon-hands" d="M12 7v5.5h3.5" className={clock(sending)} />
        <path
          data-slot="message-state-icon-alert"
          d="M12 7.5v4.75"
          pathLength={100}
          className={line(failed)}
        />
        <circle
          data-slot="message-state-icon-alert"
          cx="12"
          cy="16.1"
          r="1.25"
          fill="currentColor"
          stroke="none"
          className={cn(shape(failed), failed && "delay-250")}
        />
        <g
          data-slot="message-state-icon-ink"
          className={read ? "opacity-0 transition-opacity duration-150" : undefined}
        >
          {ticks(iconWeights[weight])}
        </g>
        {/* Holes and not lines in another colour: they are right on any surface. */}
        <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <path d="M0 0h24v24H0z" fill="#fff" stroke="none" />
          <g stroke="#000">{ticks(iconWeights[weight] / small)}</g>
        </mask>
        <rect
          data-slot="message-state-icon-pill"
          x="1"
          y="4"
          width="22"
          height="16"
          rx="8"
          fill="currentColor"
          stroke="none"
          mask={`url(#${id})`}
          className={shape(read)}
        />
      </svg>
    );
  },
);
