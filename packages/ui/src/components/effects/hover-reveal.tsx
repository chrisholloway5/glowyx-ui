"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import { PlusIcon } from "lucide-react";
import {
  type CSSProperties,
  createContext,
  type FocusEvent,
  forwardRef,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
} from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { useClickOutside } from "../../hooks/use-click-outside.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useFocusWithin } from "../../hooks/use-focus-within.js";
import { useOverlayBody } from "../../hooks/use-overlay-body.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useRender } from "../../hooks/use-render.js";
import { within } from "../../lib/effect-numbers.js";
import { observeSize } from "../../lib/observe-size.js";
import { isLink } from "../../lib/unwrap-element.js";

const content = "[data-hover-reveal-content]";
const v = (name: string) => `--glowyx-hover-reveal-${name}`;
const least = v("least");
/** 1 while the content is away and 0 while it is there. Everything that moves is a product of it. */
const away = `var(${v("away")})`;

const styles = [
  `${content}{${v("away")}:1;${v("x")}:0%;${v("y")}:0%;pointer-events:none;`,
  `translate:calc(var(${v("x")}) * ${away}) calc(var(${v("y")}) * ${away});`,
  "transition:translate var(--glowyx-hover-reveal-duration,.25s) cubic-bezier(.2,.7,.2,1),opacity var(--glowyx-hover-reveal-duration,.25s) ease-out,min-height var(--glowyx-hover-reveal-duration,.25s) cubic-bezier(.2,.7,.2,1)}",
  `${content}[data-open]{${v("away")}:0;pointer-events:auto}`,
  // A device that can't hover, and paper: everything is there, and nobody has to find out how.
  `@media (hover:none),print{${content}[data-touch=shown]{${v("away")}:0;pointer-events:auto}}`,
  `${content}:is([data-from=bottom],[data-from=pointer],[data-edge=bottom]){${v("y")}:100%}`,
  `${content}:is([data-from=top],[data-edge=top]){${v("y")}:-100%}`,
  `${content}[data-from=start]{${v("x")}:calc(-100% * var(${v("side")}))}`,
  `${content}[data-from=end]{${v("x")}:calc(100% * var(${v("side")}))}`,
  `${content}[data-edge=left]{${v("x")}:-100%;${v("y")}:0%}`,
  `${content}[data-edge=right]{${v("x")}:100%;${v("y")}:0%}`,
  `${content}:is([data-cover=part],[data-from=fade]){opacity:calc(1 - ${away})}`,
  // The scrim keeps 4.5:1 for muted text on a white picture. It is at full strength before the words begin.
  `${content}{${v("ink")}:color-mix(in oklab,var(--background,oklch(0.15 0.01 265)) 84%,transparent);`,
  `${v("scrim")}:linear-gradient(var(${v("angle")}),var(${v("ink")}) calc(100% - 3.5rem),`,
  `color-mix(in oklab,var(${v("ink")}) 64%,transparent) calc(100% - 2.2rem),`,
  `color-mix(in oklab,var(${v("ink")}) 22%,transparent) calc(100% - 1rem),transparent)}`,
  // With a line that is always there, the pane is too. It unfolds, and the rest joins the line.
  `${content}[data-aside]{translate:none;opacity:1;pointer-events:auto}`,
  `${content}[data-aside][data-cover=full]{min-height:calc(100% * (1 - ${away}))}`,
  "[data-hover-reveal-room]{display:grid;grid-template-rows:1fr;transition:grid-template-rows var(--glowyx-hover-reveal-duration,.25s) cubic-bezier(.2,.7,.2,1)}",
  `${content}[data-aside]:not([data-open]) [data-hover-reveal-room]{grid-template-rows:0fr}`,
  `${content}[data-aside] [data-hover-reveal-more]{opacity:calc(1 - ${away});translate:calc(var(${v("x")}) * ${away}) 0;`,
  "transition:translate var(--glowyx-hover-reveal-duration,.25s) cubic-bezier(.2,.7,.2,1),opacity var(--glowyx-hover-reveal-duration,.25s) ease-out}",
  // Closed, it would be a stop for the Tab key that nobody sees.
  `${content}:not([data-open]) [data-hover-reveal-more]{overflow-y:hidden}`,
  `@media (hover:none),print{${content}[data-touch=shown][data-aside]:not([data-open]) [data-hover-reveal-room]{grid-template-rows:1fr}`,
  `${content}[data-touch=shown]:not([data-open]) [data-hover-reveal-more]{overflow-y:auto}}`,
  "[data-hover-reveal-media]{transition:scale .4s cubic-bezier(.2,.7,.2,1)}",
  `[data-glowyx-hover-reveal][data-open] [data-hover-reveal-media]{scale:var(${v("zoom")})}`,
  "@media (prefers-reduced-motion:reduce){",
  `${content}:not([data-aside]){translate:none;opacity:calc(1 - ${away});transition:opacity .15s ease-out}`,
  `${content}[data-aside]{transition:none}`,
  `${content}[data-aside] [data-hover-reveal-more]{translate:none;transition:opacity .15s ease-out}`,
  "[data-hover-reveal-room]{transition:none}",
  "[data-glowyx-hover-reveal][data-open] [data-hover-reveal-media]{scale:none}}",
].join("");

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warn(message: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  console.warn(message);
}

export interface HoverRevealDetails {
  /** What opened or closed it. `"press"` is a tap or the button of `touch="tap"`. */
  reason: "hover" | "focus" | "press" | "outside-press" | "escape-key";
  event: Event | null;
}

type From = "bottom" | "start" | "end" | "top" | "fade" | "pointer";

export interface HoverRevealOwnProps {
  /**
   * Where the content comes in from. `"pointer"` is the edge the pointer came in by, and it goes out by
   * the one the pointer leaves by. Default `"bottom"`.
   */
  from?: From | undefined;
  /** How much larger the picture gets while the content shows, from 1 (not at all) to 2. Default `1.04`. */
  zoom?: number | undefined;
  /** Whether the content lies on a part of the picture or on all of it. Default `"part"`. */
  cover?: "part" | "full" | undefined;
  /** Whether the content shows, when you hold that yourself. */
  open?: boolean | undefined;
  /** Whether the content shows at first. Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Runs when it opens or closes, with what did it. */
  onOpenChange?: ((open: boolean, details: HoverRevealDetails) => void) | undefined;
  /**
   * On a device that can't hover, the content is simply there (`"shown"`), or a small button brings it
   * (`"tap"`), which the keyboard reaches on every device. A card that is a link itself always has
   * `"shown"`. Default `"shown"`.
   */
  touch?: "shown" | "tap" | undefined;
  /** Accessible name of that button, and of content without an `aside` that has to scroll. Default `"Details"`. */
  label?: string | undefined;
}

export type HoverRevealProps = HoverRevealOwnProps & Omit<UseRenderComponentProps<"div">, "ref">;

interface Look {
  from: From;
  cover: "part" | "full";
  open: boolean;
  /** Whether the content is always there where nothing can hover. */
  shown: boolean;
  link: boolean;
  label: string;
}

const HoverRevealContext = createContext<Look>({
  from: "bottom",
  cover: "part",
  open: false,
  shown: true,
  link: false,
  label: "Details",
});

const onButton = ({ target }: { target: EventTarget }) =>
  (target as Element).closest("[data-hover-reveal-trigger]") !== null;

/**
 * The edge a point is nearest to, as a frame of any proportions has them. Left and right are meant: a
 * pointer comes in by one of them, whatever the text does.
 */
function edgeOf({ clientX, clientY }: PointerEvent, frame: Element): string {
  const { left, top, width, height } = frame.getBoundingClientRect();
  const x = (clientX - left) / (width || 1) - 0.5;
  const y = (clientY - top) / (height || 1) - 0.5;
  if (Math.abs(x) > Math.abs(y)) return x < 0 ? "left" : "right";
  return y < 0 ? "top" : "bottom";
}

/** Puts hidden content behind the edge it is to come in by, without showing the way there. */
function wait(edge: string, frame: Element): void {
  const pane = frame.querySelector<HTMLElement>(content);
  // One that is still on its way out turns round where it is.
  if (!pane || pane.getAnimations?.().length) return;
  pane.style.transition = "none";
  pane.dataset.edge = edge;
  void pane.offsetWidth;
  pane.style.transition = "";
}

/**
 * A picture that uncovers more when it is pointed at, has the focus inside, or is tapped. Give it a
 * `HoverRevealMedia` and a `HoverRevealContent`; its proportions are 4 to 3 until a class says otherwise.
 */
export const HoverReveal = forwardRef<HTMLElement, HoverRevealProps>(function HoverReveal(
  {
    from = "bottom",
    zoom = 1.04,
    cover = "part",
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    touch = "shown",
    label = "Details",
    render,
    className,
    style,
    children,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const hovered = useRef(false);
  const [open, setOpen] = useControllableState<boolean, [HoverRevealDetails]>({
    value: openProp,
    defaultValue: defaultOpen,
    onValueChange: onOpenChange,
    name: "open",
  });

  // A link can't hold a button, and a first tap that only opens would be a broken link.
  const link = isLink(render);
  const tap = touch === "tap" && !link;
  const misplaced = touch === "tap" && link;
  useEffect(() => {
    if (!misplaced) return;
    warn(
      'Glowyx UI: HoverReveal is a link here, so touch="tap" does nothing: a tap follows the link.',
    );
  }, [misplaced]);

  const focused = useFocusWithin(ref, {
    visible: true,
    onLeave: (event) => {
      if (!hovered.current) setOpen(false, { reason: "focus", event });
    },
  });
  // A finger has no way out of the frame but a press elsewhere.
  const pressed = useRef(false);
  useClickOutside(
    ref,
    (event) => {
      if (pressed.current) setOpen(false, { reason: "outside-press", event });
    },
    { enabled: open },
  );
  // WCAG 1.4.13: what covers the picture can be put away without moving the pointer. Heard on the way
  // down, so that this press doesn't also close a dialog around the card. The next one does.
  useEffect(() => {
    const view = ref.current?.ownerDocument.defaultView;
    if (!open || !view) return;
    let asked = false;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.isComposing) return;
      if (!hovered.current && !focused) return;
      // An owner who keeps it open must not keep everybody in the dialog around it.
      if (asked) return;
      asked = true;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false, { reason: "escape-key", event });
    };
    view.addEventListener("keydown", onKeyDown, true);
    return () => view.removeEventListener("keydown", onKeyDown, true);
  }, [open, focused, setOpen]);

  const look = useMemo<Look>(
    () => ({ from, cover, open, shown: !tap, link, label }),
    [from, cover, open, tap, link, label],
  );

  const own: Record<string, unknown> = {
    "data-glowyx-hover-reveal": "",
    "data-open": open ? "" : undefined,
    className: cn(
      // Not overflow-hidden: the browser would scroll the frame to a link that has the focus.
      "glowyx group/hover-reveal relative isolate block aspect-4/3 w-full min-w-0 overflow-clip rounded-(--glowyx-hover-reveal-radius,--theme(--radius-xl)) bg-muted",
      "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
      // Room for the line that stays, the fade over it and two lines more, however small the frame is.
      "min-h-[var(--glowyx-hover-reveal-least,0px)]",
      // On paper the words stand under the picture, in black: a browser leaves the scrim out.
      "print:aspect-auto print:h-auto",
      // A hairline that keeps a pale picture off a pale page.
      "after:pointer-events-none after:absolute after:box-border after:inset-0 after:z-3 after:rounded-[inherit] after:border after:border-foreground/10",
      className,
    ),
    style: {
      [v("zoom")]: within(zoom, 1, 2, 1.04),
      ...style,
    } as CSSProperties,
    onPointerEnter: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType === "touch") return;
      hovered.current = true;
      if (from === "pointer" && !open)
        wait(edgeOf(event, event.currentTarget), event.currentTarget);
      setOpen(true, { reason: "hover", event: event.nativeEvent });
    },
    onPointerLeave: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType === "touch") return;
      hovered.current = false;
      if (focused) return;
      const pane = event.currentTarget.querySelector<HTMLElement>(content);
      // While it is open the edge moves nothing.
      if (from === "pointer" && open && pane)
        pane.dataset.edge = edgeOf(event, event.currentTarget);
      setOpen(false, { reason: "hover", event: event.nativeEvent });
    },
    // A finger on a computer that also has a mouse, where nothing is there from the start.
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType !== "touch" || link || onButton(event)) return;
      pressed.current = true;
      setOpen(true, { reason: "press", event: event.nativeEvent });
    },
    onFocus: (event: FocusEvent<HTMLElement>) => {
      if (onButton(event) || !event.target.matches(":focus-visible")) return;
      setOpen(true, { reason: "focus", event: event.nativeEvent });
    },
    children: (
      <HoverRevealContext.Provider value={look}>
        {children}
        {tap && (
          <button
            type="button"
            data-hover-reveal-trigger=""
            aria-expanded={open}
            aria-label={label}
            className={cn(
              "glowyx absolute end-3 top-3 box-border z-4 grid size-9 cursor-(--glowyx-cursor-action,pointer) place-items-center rounded-full border border-border bg-popover text-popover-foreground shadow-sm",
              "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
              // With a mouse it is only there for the keyboard.
              "[@media(hover:hover)]:not-focus-visible:sr-only",
            )}
            onClick={(event) => {
              pressed.current = true;
              setOpen(!open, { reason: "press", event: event.nativeEvent });
            }}
          >
            <PlusIcon
              aria-hidden="true"
              className="glowyx size-4 transition-transform duration-200 group-data-open/hover-reveal:rotate-45 motion-reduce:transition-none"
            />
          </button>
        )}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-hover-reveal", precedence: "default" }}>{styles}</style>
      </HoverRevealContext.Provider>
    ),
  };

  return useRender({
    defaultTagName: "div",
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"div">(own, props),
  });
});

export type HoverRevealMediaProps = PartProps<"div">;

/** Holds the picture, which fills the frame. Without one the frame is a quiet surface. */
export const HoverRevealMedia = forwardRef<HTMLElement, HoverRevealMediaProps>(
  function HoverRevealMedia(props, ref) {
    return usePart(
      "div",
      "hover-reveal-media",
      "absolute inset-0 print:relative print:aspect-4/3 [&>*]:size-full [&>*]:object-cover",
      props,
      ref,
      { "data-hover-reveal-media": "" },
    );
  },
);

export interface HoverRevealContentOwnProps {
  /**
   * A line that is always there, such as the title. The rest unfolds beneath it, and comes in from
   * `from` when that is a side.
   */
  aside?: ReactNode | undefined;
}

export type HoverRevealContentProps = HoverRevealContentOwnProps & PartProps<"div">;

// The dark theme inside gives links and buttons the colours that go with the scrim.
const scrim = "dark bg-(image:--glowyx-hover-reveal-scrim) text-foreground";
const parts = {
  foot: "inset-x-0 bottom-0 max-h-full pt-10 [--glowyx-hover-reveal-angle:0deg]",
  top: "inset-x-0 top-0 max-h-full pb-10 [--glowyx-hover-reveal-angle:180deg]",
  start:
    "inset-y-0 start-0 w-3/4 justify-end pe-10 [--glowyx-hover-reveal-angle:calc(90deg*var(--glowyx-hover-reveal-side))]",
  end: "inset-y-0 end-0 w-3/4 justify-end ps-10 [--glowyx-hover-reveal-angle:calc(-90deg*var(--glowyx-hover-reveal-side))]",
};
/** Tells the frame how much room the line that stays needs, whether it is open or not. */
function askForRoom(line: HTMLElement): (() => void) | undefined {
  const frame = line.closest<HTMLElement>("[data-glowyx-hover-reveal]");
  if (!frame) return undefined;
  const stop = observeSize(line, ({ height }) => {
    frame.style.setProperty(least, `calc(${Math.ceil(height)}px + 7rem)`);
  });
  return () => {
    stop();
    frame.style.removeProperty(least);
  };
}

const pane = "inset-x-0 max-h-full bg-card/92 text-card-foreground backdrop-blur-sm";

/**
 * What slides over the picture. Screen readers read it whether it shows or not, and a link in it brings
 * it in when it gets the focus. What is higher than the frame scrolls.
 */
export const HoverRevealContent = forwardRef<HTMLElement, HoverRevealContentProps>(
  function HoverRevealContent({ aside, children, ...props }, ref) {
    const { from, cover, open, shown, link, label } = useContext(HoverRevealContext);
    const id = useId();
    // Text without a link in it becomes a stop of the Tab key while some of it is out of sight. The
    // focus then brings it in, and the arrow keys scroll it.
    const { ref: more, bodyProps } = useOverlayBody();
    const { tabIndex, role } = bodyProps;
    const held = aside !== undefined && aside !== null && aside !== false && aside !== "";
    const line = useRef<HTMLDivElement>(null);
    useAttach(line, askForRoom);
    const side = (from === "start" || from === "end") && !held;
    const place = side || from === "top" ? from : "foot";
    const name = held ? { "aria-labelledby": id } : { "aria-label": label };
    return usePart(
      "div",
      "hover-reveal-content",
      cn(
        "absolute z-2 flex flex-col overflow-clip text-start text-sm wrap-break-word",
        "[--glowyx-hover-reveal-side:1] rtl:[--glowyx-hover-reveal-side:-1]",
        "print:static print:max-h-none print:w-auto print:bg-none print:[--foreground:black] print:[--muted-foreground:black]",
        "forced-colors:border forced-colors:bg-[Canvas] forced-colors:bg-none",
        cover === "part" && [scrim, parts[place]],
        cover === "full" && [
          pane,
          !held && "inset-y-0 rounded-[inherit]",
          held && (from === "top" ? "top-0 rounded-t-[inherit]" : "bottom-0 rounded-b-[inherit]"),
        ],
      ),
      {
        ...props,
        children: (
          <>
            {held && (
              <div
                ref={line}
                id={id}
                data-hover-reveal-aside=""
                className={cn(
                  "glowyx box-border shrink-0 px-(--glowyx-hover-reveal-pad,--spacing(4)) pt-(--glowyx-hover-reveal-pad,--spacing(4)) font-medium text-base",
                  !shown && "pe-14",
                )}
              >
                {aside}
              </div>
            )}
            <div data-hover-reveal-room="" className="glowyx min-h-0 overflow-clip">
              <div
                ref={more as RefObject<HTMLDivElement>}
                data-hover-reveal-more=""
                {...(link ? { tabIndex: -1 } : role && { tabIndex, role: "group", ...name })}
                className={cn(
                  "glowyx box-border min-h-0 overflow-y-auto px-(--glowyx-hover-reveal-pad,--spacing(4)) pb-(--glowyx-hover-reveal-pad,--spacing(4))",
                  "focus-visible:outline-hidden focus-visible:inset-ring-(length:--glowyx-ring-width,3px) focus-visible:inset-ring-ring",
                  // Clear of the button.
                  !held && ["pt-(--glowyx-hover-reveal-pad,--spacing(4))", !shown && "pe-14"],
                )}
              >
                {children}
              </div>
            </div>
          </>
        ),
      },
      ref,
      {
        "data-hover-reveal-content": "",
        "data-from": from,
        "data-cover": cover,
        "data-touch": shown ? "shown" : "tap",
        "data-aside": held ? "" : undefined,
        "data-open": open ? "" : undefined,
      },
    );
  },
);
