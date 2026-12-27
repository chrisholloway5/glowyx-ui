"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import { EyeOff } from "lucide-react";
import {
  type AnimationEvent,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useRender } from "../../hooks/use-render.js";
import { changeDetails } from "../../lib/change-details.js";

const root = "[data-glowyx-spoiler-text]";
const closed = `${root}[data-closed]`;
const words = "[data-spoiler-text-words]";
const dust = "var(--glowyx-spoiler-text-dust)";

/** A number between 0 and 1. Its multiples, without their whole part, are spread evenly and in no row. */
const spread = (grain: number, by: number) => ((grain + 1) * by) % 1;
/** Each grain lies somewhere in a tile of its own size, so that no eye finds a pattern. */
const grains = Array.from({ length: 20 }, (_, i) => ({
  at: `${Math.round(spread(i, 0.618) * 100)}% ${Math.round(spread(i, 0.755) * 100)}%`,
  size: `${(0.8 + spread(i, 0.47)).toFixed(2)}em ${(0.5 + spread(i, 0.83) * 0.7).toFixed(2)}em`,
}));

const styles = [
  `${root}{--glowyx-spoiler-text-dust:0}`,
  // One number for all of the cover, and hidden words can't be selected, found or reached by Tab.
  `${closed}{--glowyx-spoiler-text-dust:1;--glowyx-spoiler-text-band:12%}`,
  `${closed} ${words}{visibility:hidden}`,
  `@media (hover:hover){${closed}:hover{--glowyx-spoiler-text-band:22%}}`,
  `${root}:is([data-closed],[data-opening]):not([data-variant=blur]){background-color:color-mix(in oklab,currentColor calc(${dust}*var(--glowyx-spoiler-text-band,12%)),transparent)}`,
  `${root}:is([data-closed],[data-opening])[data-variant=dust]{--glowyx-spoiler-text-grain:color-mix(in oklab,currentColor calc(${dust}*80%),transparent) .5px,transparent 1px;`,
  `background-image:${grains.map(({ at }) => `radial-gradient(circle at ${at},var(--glowyx-spoiler-text-grain))`).join()};background-size:${grains.map(({ size }) => size).join()}}`,
  `${closed}[data-variant=bar]{--glowyx-spoiler-text-band:100%}`,
  `@media (hover:hover){${closed}[data-variant=bar]:hover{--glowyx-spoiler-text-band:85%}}`,
  `${closed}[data-variant=blur] ${words}{visibility:visible;filter:blur(.35em);opacity:.75}`,
  // The property has no type, so it changes in steps: too many to see in a quarter of a second.
  "@keyframes glowyx-spoiler-text-blow{0%{--glowyx-spoiler-text-dust:.9}20%{--glowyx-spoiler-text-dust:.7}40%{--glowyx-spoiler-text-dust:.5}60%{--glowyx-spoiler-text-dust:.3}80%{--glowyx-spoiler-text-dust:.15}to{--glowyx-spoiler-text-dust:0;background-position:var(--glowyx-spoiler-text-x,0) var(--glowyx-spoiler-text-y,-.6em)}}",
  "@keyframes glowyx-spoiler-text-show{from{opacity:0}}",
  "@keyframes glowyx-spoiler-text-clear{from{filter:blur(.35em);opacity:.75}}",
  "@media screen and (prefers-reduced-motion: no-preference){",
  `${root}[data-opening]{animation:glowyx-spoiler-text-blow .25s ease-out}`,
  `${root}[data-opening] ${words}{animation:glowyx-spoiler-text-show .25s ease-out}`,
  `${root}[data-opening][data-variant=blur] ${words}{animation-name:glowyx-spoiler-text-clear}}`,
  // Paper has no backgrounds, so a line says that something is missing.
  `@media print{${closed}:not([data-variant=blur]){border-bottom:1px solid}}`,
  `@media (forced-colors:active){${root}{border:0}${closed}[data-variant]{forced-color-adjust:none;background:ButtonText;outline-color:Highlight}${closed}[data-variant] ${words}{visibility:hidden}}`,
  // Nobody could lift the cover.
  `@media (scripting: none){${closed}[data-variant]{background:none}${closed}[data-variant] ${words}{visibility:visible;filter:none;opacity:1}}`,
].join("");

/** What `onOpenChange` hears besides. */
export interface SpoilerTextOpenChangeDetails {
  reason: "trigger-press";
  /** The press or key. */
  event: Event;
  /** Leaves the words as they are. */
  cancel(): void;
  readonly isCanceled: boolean;
}

export interface SpoilerTextOwnProps {
  /** Whether the words can be seen, when you hold it yourself. */
  open?: boolean | undefined;
  /** Whether they can be seen at first. Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Called when the reader uncovers the words or covers them again. */
  onOpenChange?: ((open: boolean, details: SpoilerTextOpenChangeDetails) => void) | undefined;
  /** The cover: still grains, a soft `blur`, or a solid `bar`. Default `"dust"`. */
  variant?: "dust" | "blur" | "bar" | undefined;
  /** What a screen reader calls the cover. Default `"Show hidden text"`. */
  label?: string | undefined;
  /** Puts a small button behind the open words that covers them again. Default `false`. */
  hideAgain?: boolean | undefined;
  /** The name of that button. Default `"Hide text"`. */
  hideLabel?: string | undefined;
}

export type SpoilerTextProps = Omit<UseRenderComponentProps<"span">, "ref"> & SpoilerTextOwnProps;

const ring =
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring";

/**
 * Covers a few words until the reader asks to see them. It hides them from the eye, not from the page's
 * source: a password has no place in it.
 */
export const SpoilerText = forwardRef<HTMLElement, SpoilerTextProps>(function SpoilerText(
  {
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    variant = "dust",
    label = "Show hidden text",
    hideAgain = false,
    hideLabel = "Hide text",
    render,
    className,
    children,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    name: "open",
  });
  const [opening, setOpening] = useState(false);
  // Without a script nothing would answer, so the server sends no button.
  const covered = useHydrated() && !open;
  /** The button that had the focus goes with the words. */
  const returns = useRef(false);

  // After every render: an owner who holds `open` may refuse.
  useEffect(() => {
    if (!open && returns.current) ref.current?.focus();
    returns.current = false;
  });

  const change = (next: boolean, event: Event) => {
    const details = changeDetails<SpoilerTextOpenChangeDetails>("trigger-press", event);
    onOpenChange?.(next, details);
    if (details.isCanceled) return;
    returns.current = !next;
    setOpening(next);
    setOpen(next);
  };

  /** The grains fly to where it was pressed, and up for a key. */
  const uncover = (event: Event, x = 0, y = 0) => {
    const element = ref.current;
    const box = element?.getBoundingClientRect();
    if (element && box && (x || y)) {
      const way = (at: number, size: number) => `${(((at / size) * 2 - 1) * 0.6).toFixed(2)}em`;
      element.style.setProperty("--glowyx-spoiler-text-x", way(x - box.x, box.width));
      element.style.setProperty("--glowyx-spoiler-text-y", way(y - box.y, box.height));
    }
    change(true, event);
  };

  const own: Record<string, unknown> = {
    "data-glowyx-spoiler-text": "",
    "data-variant": variant,
    [open ? "data-open" : "data-closed"]: "",
    "data-opening": open && opening ? "" : undefined,
    // The focus stays here when it opens, or it would fall back to the top of the page.
    tabIndex: covered ? 0 : -1,
    className: cn(
      "glowyx relative rounded-(--glowyx-spoiler-text-radius,0.25em) box-decoration-clone",
      // At least 24px high in any font, though browsers cut a border down to whole pixels. Only the
      // inner part is painted.
      "border-0 border-y-[max(0px,calc(13px_-_0.56em))] border-transparent border-solid bg-clip-padding",
      covered && "cursor-(--glowyx-cursor-action,pointer) select-none",
      ring,
      className,
    ),
    onAnimationEnd: (event: AnimationEvent) => {
      if (event.animationName.startsWith("glowyx-spoiler-text-")) setOpening(false);
    },
    ...(covered && {
      role: "button",
      onClick: (event: MouseEvent) => uncover(event.nativeEvent, event.clientX, event.clientY),
      onKeyDown: (event: KeyboardEvent) => {
        // Held down on the button that covers the words, it would uncover them at once.
        if (event.key === "Enter" && !event.repeat) uncover(event.nativeEvent);
        // Space would scroll the page. It counts when it is let go, as on any button.
        if (event.key === " ") event.preventDefault();
      },
      onKeyUp: (event: KeyboardEvent) => {
        if (event.key === " ") uncover(event.nativeEvent);
      },
    }),
    children: (
      <>
        {covered && <span className="glowyx sr-only">{label}</span>}
        <span
          data-spoiler-text-words=""
          aria-hidden={covered || undefined}
          {...(covered && ({ inert: "inert" } as object))}
        >
          {children}
        </span>
        {open && hideAgain && (
          <button
            type="button"
            aria-label={hideLabel}
            onClick={(event) => change(false, event.nativeEvent)}
            className={cn(
              "glowyx -my-1 ms-[0.25em] inline-flex size-6 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-sm align-middle text-muted-foreground hover:text-foreground print:hidden",
              ring,
            )}
          >
            <EyeOff aria-hidden="true" className="glowyx size-4" />
          </button>
        )}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-spoiler-text", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  const empty =
    children === undefined || children === null || children === false || children === "";
  return useRender({
    defaultTagName: "span",
    enabled: !empty,
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"span">(props, own),
  });
});
