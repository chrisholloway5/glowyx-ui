import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";

export interface SendStopIconOwnProps extends Omit<StateIconOwnProps, "on"> {
  /**
   * What a press does now: `send`, `voice` for a box that is still empty, `waiting` from sending to
   * the first word, `stop` while the answer is written. Default `"send"`.
   */
  state?: "send" | "voice" | "waiting" | "stop" | undefined;
  /** Where the arrow points: up, or to the end of the line. Default `"up"`. */
  arrow?: "up" | "forward" | undefined;
  /** Shows a faint arc that turns round the square while an answer is written. Default `true`. */
  showRing?: boolean | undefined;
}

export type SendStopIconProps = SendStopIconOwnProps &
  Omit<ComponentPropsWithoutRef<"svg">, "children">;

const moving = "origin-center [transition-property:opacity,scale,translate] duration-200 ease-out";
const sunk = "opacity-0 [translate:0_6px]";
const drawnTogether = "opacity-0 [scale:0.2]";

/**
 * Where each drawing is in each state. All four are always there and CSS moves them, so a change in
 * mid-flight goes on from where it is and ends in the last state.
 */
const poses = {
  send: { arrow: "", voice: sunk, square: drawnTogether, arc: "opacity-0" },
  voice: { arrow: sunk, voice: "", square: drawnTogether, arc: "opacity-0" },
  waiting: { arrow: drawnTogether, voice: sunk, square: drawnTogether, arc: "" },
  // The square grows once the arrow is half gone.
  stop: { arrow: drawnTogether, voice: sunk, square: "delay-75", arc: "opacity-40" },
};

/** An arrow to send, a microphone to speak, a turning arc to wait and a square to stop, in one place. */
export const SendStopIcon = forwardRef<SVGSVGElement, SendStopIconProps>(function SendStopIcon(
  {
    state: asked = "send",
    arrow = "up",
    showRing = true,
    size,
    weight,
    label,
    className,
    ...props
  },
  ref,
) {
  // From plain JavaScript a state can be any word.
  const state = Object.hasOwn(poses, asked) ? asked : "send";
  const pose = poses[state];
  const turns = state === "waiting" || (state === "stop" && showRing);
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label.
    <svg
      ref={ref}
      {...stateIconProps("send-stop-icon", { on: false, size, weight, label }, className, props)}
      data-off={undefined}
      data-state={state}
      {...props}
    >
      <g data-slot="send-stop-icon-arrow" className={cn(moving, pose.arrow)}>
        <path
          data-slot="send-stop-icon-direction"
          d="M12 19V5m-6 6 6-6 6 6"
          className={arrow === "forward" ? "origin-center rotate-90 rtl:-rotate-90" : undefined}
        />
      </g>
      <g data-slot="send-stop-icon-voice" className={cn(moving, pose.voice)}>
        <rect x="9.5" y="4" width="5" height="9.5" rx="2.5" />
        <path d="M6.5 11.25a5.5 5.5 0 0 0 11 0M12 16.75V20" />
      </g>
      <circle
        data-slot="send-stop-icon-arc"
        cx="12"
        cy="12"
        r="10"
        pathLength={100}
        // Held and not taken away while it can't be seen, and the same from waiting to stop: it never
        // starts anew.
        className={cn(
          "origin-center animate-spin transition-opacity duration-150 [stroke-dasharray:70px_100px] motion-reduce:animate-none",
          turns ? pose.arc : "opacity-0 [animation-play-state:paused]",
        )}
      />
      <rect
        data-slot="send-stop-icon-square"
        x="7.5"
        y="7.5"
        width="9"
        height="9"
        rx="2"
        fill="currentColor"
        stroke="none"
        className={cn(moving, pose.square)}
      />
    </svg>
  );
});
