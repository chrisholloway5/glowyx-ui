"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef, useCallback, useEffect, useRef, useState } from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { safeSeconds, seconds, within } from "../../lib/effect-numbers.js";

/** How long a finger waits, in ms: by then the browser has said whether it scrolls the page. */
const patience = 80;
/** How many waves may be alive at once. A fourth press takes away the oldest. */
const most = 3;
/** What is pressed instead of the parent when it lies inside it. */
const controls =
  "a[href],button,input,select,textarea,summary,[role=button],[role=link],[tabindex]";
const outOfUse = ':disabled,[data-disabled],[aria-disabled="true"],[aria-busy="true"]';
/** What ends a press. A key that is let go in another window sends no keyup, but the blur. */
const releases = ["pointerup", "pointercancel", "dragstart", "keyup", "blur"] as const;

// The rim is the outer third of the disc, which is why it is larger than the way to the far corner.
// With reduced motion there is no disc: the whole element is tinted, and only that fades.
const styles = [
  "[data-press-ripple-wave]{position:absolute;border-radius:50%;",
  "left:var(--glowyx-press-ripple-x);top:var(--glowyx-press-ripple-y);",
  "width:var(--glowyx-press-ripple-size);height:var(--glowyx-press-ripple-size);",
  "margin:calc(var(--glowyx-press-ripple-size) / -2);",
  "background:radial-gradient(closest-side,var(--glowyx-press-ripple-tint) 66%,transparent);",
  "animation:glowyx-press-ripple-grow var(--glowyx-press-ripple-time) cubic-bezier(.2,.7,.3,1) both}",
  "[data-press-ripple-wave][data-released]{animation:",
  "glowyx-press-ripple-grow var(--glowyx-press-ripple-time) cubic-bezier(.2,.7,.3,1) both,",
  "glowyx-press-ripple-fade var(--glowyx-press-ripple-time) ease-in-out both}",
  "@media (prefers-reduced-motion:reduce){",
  "[data-press-ripple-wave]{inset:0;width:auto;height:auto;margin:0;border-radius:0;",
  "background:var(--glowyx-press-ripple-tint);animation:glowyx-press-ripple-tint .15s both}",
  "[data-press-ripple-wave][data-released]{animation:glowyx-press-ripple-tint .15s both,",
  "glowyx-press-ripple-fade var(--glowyx-press-ripple-time) ease-in-out both}}",
  "@keyframes glowyx-press-ripple-grow{from{transform:scale(.08)}}",
  "@keyframes glowyx-press-ripple-tint{from{opacity:0}}",
  "@keyframes glowyx-press-ripple-fade{to{opacity:0}}",
].join("");

export interface PressRippleOwnProps {
  /** Colour of the light. Default `"currentColor"`, the colour of the text it is put beside. */
  color?: string | undefined;
  /** How strong the light is, from 0 to 1. Default `0.16`. */
  intensity?: number | undefined;
  /** Where a wave starts: under the pointer, or in the middle, for round icon buttons. Default `"pointer"`. */
  origin?: "pointer" | "center" | undefined;
  /** Seconds a wave takes to cover the element, and to fade once the press is over. Default `0.5`. */
  duration?: number | undefined;
  /** Set `false` for presses that shouldn't be answered. Default `true`. */
  enabled?: boolean | undefined;
}

export type PressRippleProps = Omit<
  useRender.ComponentProps<"span">,
  "ref" | "children" | "color"
> &
  PressRippleOwnProps;

/** One wave, measured at the press, in the element's own pixels. */
interface Wave {
  id: number;
  x: number;
  y: number;
  size: number;
  released: boolean;
}

/**
 * A soft wave of light from the point where something is pressed. Put it inside a button, link, card
 * or row as the last child: it fills its parent, takes on its corners and listens for its presses.
 */
export const PressRipple = forwardRef<HTMLElement, PressRippleProps>(function PressRipple(
  {
    color = "currentColor",
    intensity = 0.16,
    origin = "pointer",
    duration = 0.5,
    enabled = true,
    render,
    className,
    style,
    ...props
  },
  forwardedRef,
) {
  const root = useRef<HTMLElement>(null);
  const [waves, setWaves] = useState<Wave[]>([]);
  const latest = useRef({ origin, duration });
  useEffect(() => {
    latest.current = { origin, duration };
  });

  const attach = useCallback(
    (el: HTMLElement) => {
      // An icon button holds what is in it in a span without a box.
      const parent = el.parentElement?.closest<HTMLElement>(":not([data-slot=button-label])");
      if (!parent || !enabled) return undefined;
      const view = el.ownerDocument.defaultView ?? window;
      /** The waves that are alive, the oldest first, with the timers of those that fade. */
      const alive = new Map<number, ReturnType<typeof setTimeout> | undefined>();
      let last = 0;
      /** A finger that is down and may yet scroll. */
      let waiting: { x: number; y: number; timer: ReturnType<typeof setTimeout> } | undefined;
      /** The parent's own position, while ours stands in for it. */
      let position: string | undefined;

      const remove = (id: number) => {
        clearTimeout(alive.get(id));
        alive.delete(id);
        setWaves((now) => now.filter((wave) => wave.id !== id));
        if (alive.size || position === undefined) return;
        parent.style.position = position;
        position = undefined;
      };
      const start = (at?: { x: number; y: number }) => {
        // Only while a wave is on view: a positioned button is drawn over a header that sticks.
        if (position === undefined && view.getComputedStyle(parent).position === "static") {
          position = parent.style.position;
          parent.style.position = "relative";
        }
        // Its corners are inherited, but for such a span, which has none.
        if (parent !== el.parentElement) {
          el.style.borderRadius = view.getComputedStyle(parent).borderRadius;
        }
        const box = el.getBoundingClientRect();
        // The box is as large as it looks, the wave is placed inside of what a transform scales.
        const width = el.offsetWidth || box.width;
        const height = el.offsetHeight || box.height;
        const middle = !at || latest.current.origin === "center";
        const x = middle ? width / 2 : ((at.x - box.left) * width) / (box.width || 1);
        const y = middle ? height / 2 : ((at.y - box.top) * height) / (box.height || 1);
        const far = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
        const oldest = alive.keys().next().value;
        if (alive.size >= most && oldest !== undefined) remove(oldest);
        last++;
        alive.set(last, undefined);
        const wave = { id: last, x, y, size: far * 3, released: false };
        setWaves((now) => [...now, wave]);
      };
      const release = () => {
        const time = safeSeconds(latest.current.duration) * 1000;
        for (const [id, timer] of alive) {
          if (timer !== undefined) continue;
          // Not animationend, which never comes in a tab that was hidden.
          alive.set(
            id,
            setTimeout(() => remove(id), time + 50),
          );
        }
        setWaves((now) => now.map((wave) => ({ ...wave, released: true })));
      };
      const forget = () => {
        clearTimeout(waiting?.timer);
        waiting = undefined;
      };

      /** Whether it is the parent that is pressed, and not a button inside it. */
      const answers = (target: EventTarget | null) =>
        target instanceof view.Element &&
        (target.closest(controls) ?? parent).contains(parent) &&
        !parent.matches(outOfUse);

      const end = (event: Event) => {
        // The press takes the focus from a field, which is no end of it.
        if (event.type === "blur" && event.target instanceof view.Element) return;
        const held = waiting;
        forget();
        // A tap is shorter than the wait.
        if (held && event.type === "pointerup") start(held);
        for (const type of releases) view.removeEventListener(type, end, true);
        if (alive.size) release();
      };
      const listen = () => {
        // Held until now: its end was seen by nobody.
        if (alive.size) release();
        for (const type of releases) view.addEventListener(type, end, true);
      };
      const press = (event: PointerEvent) => {
        if (event.button !== 0 || !event.isPrimary || !answers(event.target)) return;
        forget();
        listen();
        const at = { x: event.clientX, y: event.clientY };
        if (event.pointerType !== "touch") {
          start(at);
          return;
        }
        waiting = {
          ...at,
          timer: setTimeout(() => {
            waiting = undefined;
            start(at);
          }, patience),
        };
      };
      const key = (event: KeyboardEvent) => {
        if (event.repeat || (event.key !== "Enter" && event.key !== " ")) return;
        // Space scrolls the page from a link, and writes in a field.
        if (event.key === " " && parent.matches("a[href]")) return;
        if (event.target !== parent || !answers(parent)) return;
        listen();
        start();
      };

      parent.addEventListener("pointerdown", press);
      parent.addEventListener("keydown", key);
      return () => {
        parent.removeEventListener("pointerdown", press);
        parent.removeEventListener("keydown", key);
        for (const type of releases) view.removeEventListener(type, end, true);
        forget();
        for (const id of [...alive.keys()]) remove(id);
      };
    },
    [enabled],
  );
  useAttach(root, attach);

  const own: Record<string, unknown> = {
    "data-glowyx-press-ripple": "",
    "aria-hidden": true,
    className: cn(
      "glowyx pointer-events-none absolute inset-0 isolate overflow-hidden rounded-[inherit] forced-colors:hidden",
      className,
    ),
    style: {
      "--glowyx-press-ripple-tint": `color-mix(in srgb, ${color} ${within(intensity, 0, 1, 0.16) * 100}%, transparent)`,
      "--glowyx-press-ripple-time": seconds(duration),
      ...style,
    } as CSSProperties,
    children: (
      <>
        {waves.map(({ id, x, y, size, released }) => (
          <span
            key={id}
            data-press-ripple-wave=""
            data-released={released ? "" : undefined}
            style={
              {
                "--glowyx-press-ripple-x": `${x}px`,
                "--glowyx-press-ripple-y": `${y}px`,
                "--glowyx-press-ripple-size": `${size}px`,
              } as CSSProperties
            }
          />
        ))}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-press-ripple", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "span",
    render,
    ref: [forwardedRef, root],
    // Own props last, so that a stray prop cannot take the waves out.
    props: mergeProps<"span">(props, own),
  });
});
