"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef, memo, type ReactNode, useRef } from "react";
import { useEnterExit } from "../../hooks/use-enter-exit.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useRender } from "../../hooks/use-render.js";
import { safeSeconds, seconds } from "../../lib/effect-numbers.js";
import { handFocusOn } from "../../lib/hand-focus-on.js";

const root = "[data-glowyx-enter-exit]";
const rtl = ":where(:dir(rtl),[dir=rtl],[dir=rtl] *)";
const v = (name: string) => `var(--glowyx-enter-exit-${name})`;
const set = (name: string, value: string) => `--glowyx-enter-exit-${name}:${value}`;
const variant = (name: string, declaration: string) =>
  `${root}[data-variant=${name}]{${declaration}}`;

// A transition and not keyframes: turned round on the way, it goes back from where it is.
const styles = [
  // All four on every root, or one inside another would take over how the outer one moves.
  `${root}{${set("x", "0px")};${set("y", "0px")};${set("size", "1")};${set("haze", "none")};`,
  `transition:opacity ${v("time")} cubic-bezier(.2,.8,.2,1) ${v("delay")};`,
  "transition-property:opacity,translate,scale,filter}",
  variant("rise", set("y", "var(--glowyx-enter-exit-distance,8px)")),
  variant("drop", set("y", "calc(var(--glowyx-enter-exit-distance,8px)*-1)")),
  variant("zoom", set("size", ".96")),
  variant("slide", set("x", "calc(var(--glowyx-enter-exit-distance,8px)*-1)")),
  `${root}[data-variant=slide]${rtl}{${set("x", "var(--glowyx-enter-exit-distance,8px)")}}`,
  variant("blur", set("haze", "blur(6px)")),
  `${root}[data-starting-style]{opacity:0;translate:${v("x")} ${v("y")};scale:${v("size")};filter:${v("haze")}}`,
  // Nobody waits to see something go: a shorter time, and half the way.
  `${root}[data-ending-style]{opacity:0;translate:calc(${v("x")}/2) calc(${v("y")}/2);scale:calc((1 + ${v("size")})/2);`,
  `filter:${v("haze")};transition-duration:calc(${v("time")}*.75);transition-timing-function:ease-in;transition-delay:0s;pointer-events:none}`,
  `${root}[hidden]{display:none!important}`,
  "@media (prefers-reduced-motion:reduce){",
  `${root}{transition-property:opacity;transition-duration:min(.1s,${v("time")})}`,
  `${root}:is([data-starting-style],[data-ending-style]){translate:none;scale:none;filter:none;transition-duration:min(.1s,${v("time")})}}`,
].join("");

export interface EnterExitOwnProps {
  /** Whether it should be there. */
  show: boolean;
  /**
   * How it comes and goes, always with a fade: up from below, down from above, from a little smaller,
   * from the start of the line, or out of a blur. Default `"rise"`.
   */
  variant?: "fade" | "rise" | "drop" | "zoom" | "slide" | "blur" | undefined;
  /** Seconds to come in. To leave takes three quarters of it. Default `0.2`. */
  duration?: number | undefined;
  /** Seconds to wait before it comes in. It never waits to leave. Default `0`. */
  delay?: number | undefined;
  /** Also comes in when it is there from the first render. Not on a page from a server, which shows it already. Default `false`. */
  appear?: boolean | undefined;
  /** Leaves it on the page once it has gone, hidden, so that what is in it keeps its state. Default `false`. */
  keepMounted?: boolean | undefined;
  /** Called once it has gone. */
  onExited?: (() => void) | undefined;
}

export type EnterExitProps = Omit<UseRenderComponentProps<"div">, "ref"> & EnterExitOwnProps;

/** Holds what it drew last while `held`: the caller's words are often gone before the box is. */
const Kept = memo(
  function Kept({ children }: { children?: ReactNode; held: boolean }) {
    return <>{children}</>;
  },
  (_, next) => next.held,
);

/** Lets something come in softly, and leave softly before it is taken out of the page. */
export const EnterExit = forwardRef<HTMLElement, EnterExitProps>(function EnterExit(
  {
    show,
    variant = "rise",
    duration,
    delay = 0,
    appear = false,
    keepMounted = false,
    onExited,
    render,
    className,
    style,
    children,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const { mounted, motionProps } = useEnterExit(show, ref, { initial: appear, onExited });

  const shown = useRef(show);
  useIsomorphicLayoutEffect(() => {
    const box = ref.current;
    if (shown.current && !show && box) {
      handFocusOn(box);
      // The browser takes the focus out of what is inert too, but only when it draws the next frame.
      const { activeElement } = box.ownerDocument;
      if (activeElement instanceof HTMLElement && box.contains(activeElement)) activeElement.blur();
    }
    shown.current = show;
  }, [show]);

  const own: Record<string, unknown> = {
    "data-glowyx-enter-exit": "",
    "data-variant": variant,
    ...motionProps,
    // For browsers that don't know inert.
    "aria-hidden": mounted && !show ? "true" : undefined,
    hidden: mounted ? undefined : true,
    className: cn("glowyx", className),
    style: {
      "--glowyx-enter-exit-time":
        duration === undefined
          ? "var(--glowyx-enter-exit-duration,0.2s)"
          : seconds(safeSeconds(duration)),
      "--glowyx-enter-exit-delay": seconds(safeSeconds(delay)),
      ...style,
    } as CSSProperties,
    children: (
      <>
        <Kept held={!show}>{children}</Kept>
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-enter-exit", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "div",
    enabled: mounted || keepMounted,
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"div">(props, own),
  });
});
