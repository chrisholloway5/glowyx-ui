"use client";

import { cn } from "cn";
import { ArrowRightIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  useEffect,
  useRef,
  useState,
} from "react";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { edgeInsetStyle } from "../../lib/edge-inset.js";
import { runsScript } from "../../lib/script-address.js";

export interface QuickExitOwnProps {
  /** Where it leads: a harmless page of somebody else's that loads quickly. */
  href: string;
  /** Its words. Default `"Leave this page"`. */
  label?: string | undefined;
  /** Leaves on Shift, pressed three times within five seconds, too. Default `true`. */
  shortcut?: boolean | undefined;
  /**
   * What a screen reader hears about the shortcut: on the link with 3, and then with each press, with
   * the number of presses that are left. Default `"Press Shift 2 more times to leave"`.
   */
  shortcutLabel?: ((left: number) => string) | undefined;
  /** `"destructive"` is red, for a site whose readers look for it. Default `"default"`, which draws no eyes. */
  variant?: "default" | "destructive" | undefined;
  /** At least 44 or 52px high. Default `"md"`. */
  size?: "md" | "lg" | undefined;
  /**
   * `"top"` and `"bottom"` keep it in that corner of the window, at the end of the line and over
   * everything else. `"static"` leaves it where you put it. Default `"top"`.
   */
  position?: "top" | "bottom" | "static" | undefined;
  /** Opens `href` in a new tab as well, which then lies in front of this one. Default `false`. */
  newTab?: boolean | undefined;
  /** What the tab is called from the press until the other page is there. Default `"New tab"`. */
  exitTitle?: string | undefined;
  /** Called when somebody leaves, after the page has begun to go. Nothing in it can hold them up. */
  onExit?: (() => void) | undefined;
  /** Classes of the box around the link, which is what stands in the corner. */
  className?: string | undefined;
  style?: CSSProperties | undefined;
}

export type QuickExitProps = QuickExitOwnProps &
  Omit<ComponentPropsWithoutRef<"a">, keyof QuickExitOwnProps | "children" | "target">;

const PRESSES = 3;
/** So long the presses count together, in milliseconds. */
const WINDOW = 5000;

const pressShift = (left: number) => {
  if (left === PRESSES) return `Press Shift ${left} times to leave`;
  return left === 1 ? "Press Shift once more to leave" : `Press Shift ${left} more times to leave`;
};

/** Takes the page out of sight in this frame, however slow the next one is, and then goes. */
function leave(page: Document, href: string, title: string, newTab: boolean): void {
  const { body, documentElement: root } = page;
  const view = page.defaultView;
  if (!view) return;
  // A page with a half-filled form would ask whether to leave, and wait for the answer.
  view.addEventListener("beforeunload", (event) => event.stopImmediatePropagation(), {
    capture: true,
  });
  // The colour stays, so that nothing flashes. It is the body's until that is gone.
  const color = [body, root]
    .map((element) => view.getComputedStyle(element).backgroundColor)
    .find((each) => each && each !== "transparent" && !/^rgba\(.*, 0\)$/.test(each));
  if (color) root.style.setProperty("background", color, "important");
  // Not a cover over it: this takes open dialogs along, and what a screen reader is reading.
  body.style.setProperty("display", "none", "important");
  for (const media of page.querySelectorAll<HTMLMediaElement>("audio, video")) media.pause();
  page.title = title;
  for (const icon of page.querySelectorAll<HTMLLinkElement>("link[rel~=icon]"))
    icon.href = "data:,";
  if (newTab) view.open(href, "_blank", "noopener,noreferrer");
  // In place of this page's entry in the history, so that Back doesn't lead here.
  view.location.replace(href);
}

/** Counts clean presses of Shift: down and up, with nothing else in between. */
function useShiftPresses(
  link: { readonly current: HTMLElement | null },
  enabled: boolean,
  onDone: () => void,
): number {
  const [count, setCount] = useState(0);
  const done = useStableCallback(onDone);
  useEffect(() => {
    const view = link.current?.ownerDocument.defaultView;
    if (!enabled || !view) return;
    let presses = 0;
    let clean = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const set = (next: number) => {
      presses = next;
      setCount(next);
    };
    const reset = () => {
      clearTimeout(timer);
      clean = false;
      if (presses > 0) set(0);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      // Held down it repeats. With Alt or Ctrl it changes the keyboard's language on Windows.
      if (event.key === "Shift" && !event.altKey && !event.ctrlKey && !event.metaKey) {
        if (!event.repeat) clean = true;
      } else reset();
    };
    const onKeyUp = (event: KeyboardEvent) => {
      // A capital letter is Shift and another key, so writing one never counts.
      if (event.key !== "Shift" || !clean) return;
      clean = false;
      if (presses === 0) timer = setTimeout(reset, WINDOW);
      set(presses + 1);
      if (presses < PRESSES) return;
      reset();
      done();
    };
    // First of all, on the window: a dialog or an editor may keep its keys to itself.
    const events = { keydown: onKeyDown, keyup: onKeyUp, pointerdown: reset, blur: reset };
    for (const [name, listener] of Object.entries(events)) {
      view.addEventListener(name, listener as EventListener, true);
    }
    return () => {
      clearTimeout(timer);
      setCount(0);
      for (const [name, listener] of Object.entries(events)) {
        view.removeEventListener(name, listener as EventListener, true);
      }
    };
  }, [link, enabled, done]);
  return count;
}

const boxClasses = {
  // Over dialogs, toasts and the skip link. Wide enough for its words, and no wider than the window.
  fixed: "fixed end-0 z-80 m-4 flex max-w-[calc(100%-2rem)]",
  static: "relative inline-flex max-w-full",
};

const linkClasses = {
  base: [
    "box-border inline-flex min-w-0 max-w-full cursor-(--glowyx-cursor-action,pointer) select-none items-center justify-center gap-2 rounded-(--glowyx-quick-exit-radius,var(--glowyx-radius-control,calc(var(--radius)*4))) border border-transparent py-2 text-center font-medium leading-tight no-underline wrap-anywhere",
    // A thin line of the page's colour tells it from whatever lies under it.
    "ring-2 ring-background [print-color-adjust:exact]",
    "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
    "[&>svg]:size-4 [&>svg]:shrink-0",
  ].join(" "),
  // Never see-through, also under a pointer: the page is right behind it.
  variant: {
    default:
      "bg-foreground text-background hover:bg-[color-mix(in_oklab,--theme(--color-foreground)_86%,--theme(--color-background))] focus-visible:ring-ring",
    destructive:
      "bg-destructive text-destructive-foreground hover:bg-[color-mix(in_oklab,--theme(--color-destructive)_90%,--theme(--color-foreground))] focus-visible:ring-destructive",
  },
  size: { md: "min-h-11 px-5 text-sm", lg: "min-h-13 px-6 text-base" },
};

/** Stands where the arrow stood, so that nothing moves. */
function Presses({ count }: { count: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      data-slot="quick-exit-presses"
      className="stroke-current"
    >
      {[2.5, 8, 13.5].map((x, index) => (
        <circle key={x} cx={x} cy="8" r="1.75" fill={index < count ? "currentColor" : "none"} />
      ))}
    </svg>
  );
}

/**
 * Leaves a page that nobody may be seen reading. A press empties it at once, whatever the network
 * does, and the other page takes its place in the history. It is a plain link, so it works before the
 * scripts are there. Put it first in the page, right after the skip link.
 *
 * `className` and `style` are those of the box in the corner. The ref and all other props go to the link.
 */
export const QuickExit = forwardRef<HTMLAnchorElement, QuickExitProps>(function QuickExit(
  {
    href: address,
    label = "Leave this page",
    shortcut = true,
    shortcutLabel = pressShift,
    variant = "default",
    size = "md",
    position = "top",
    newTab = false,
    exitTitle = "New tab",
    onExit,
    onClick,
    className,
    style,
    ...props
  },
  ref,
) {
  // One that runs a script would do so here and stay. Whoever presses it still has to get away.
  const href = runsScript(address) ? "about:blank" : address;
  const link = useRef<HTMLAnchorElement>(null);
  const setLink = useMergedRefs<HTMLAnchorElement>(link, ref);
  const exit = () => {
    if (link.current) leave(link.current.ownerDocument, href, exitTitle, newTab);
    onExit?.();
  };
  const count = useShiftPresses(link, shortcut, exit);

  return (
    <div
      // It is a live region as a whole: a modal dialog hides everything else from screen readers.
      aria-live="polite"
      data-slot="quick-exit"
      data-variant={variant}
      data-size={size}
      data-position={position}
      className={cn(
        "print:hidden",
        position === "static" ? boxClasses.static : boxClasses.fixed,
        className,
      )}
      style={position === "static" ? style : { ...edgeInsetStyle(position), ...style }}
    >
      <a
        ref={setLink}
        rel="noreferrer nofollow"
        data-slot="quick-exit-link"
        aria-description={shortcut ? shortcutLabel(PRESSES) : undefined}
        {...props}
        href={href}
        className={cn(linkClasses.base, linkClasses.variant[variant], linkClasses.size[size])}
        onClick={(event) => {
          // First of all, and also with Ctrl or Shift held: whoever presses it wants to be gone.
          event.preventDefault();
          exit();
          onClick?.(event);
        }}
      >
        {count > 0 ? (
          <Presses count={count} />
        ) : (
          <ArrowRightIcon
            aria-hidden="true"
            data-slot="quick-exit-icon"
            className="rtl:rotate-180"
          />
        )}
        <span data-slot="quick-exit-label" className="min-w-0">
          {label}
        </span>
      </a>
      <span data-slot="quick-exit-count" className="sr-only">
        {count > 0 && shortcutLabel(PRESSES - count)}
      </span>
    </div>
  );
});
