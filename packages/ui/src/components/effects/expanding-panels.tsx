"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  Children,
  type CSSProperties,
  createContext,
  type ForwardedRef,
  forwardRef,
  isValidElement,
  type PointerEvent,
  type ReactNode,
  type TransitionEvent,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useRender } from "../../hooks/use-render.js";
import { within } from "../../lib/effect-numbers.js";

const root = "[data-glowyx-expanding-panels]";
const part = (name: string) => `[data-expanding-panels-${name}]`;
const panel = part("panel");
const closed = `${panel}:not([data-open])`;
const pictured = `${panel}:not([data-plain])`;

/** The panels under each other. `at` is the root in the state in which they lie so. */
const stacked = (at: string) =>
  [
    `${at} ${part("row")}{flex-direction:column;overflow:hidden auto}`,
    `${at} ${panel}{min-width:0;min-height:var(--glowyx-expanding-panels-closed-width,3rem);--glowyx-expanding-panels-open:100%}`,
    `${at} ${panel}[data-open]{min-height:min(15rem,75%)}`,
    `${at} ${part("side")}{writing-mode:horizontal-tb;rotate:none;translate:0 -50%;inset:50% 0 auto;`,
    "width:auto;max-height:none;padding:0 var(--glowyx-expanding-panels-pad,1.25rem)}",
    `${at} ${part("shade")}{background:rgb(0 0 0/.6)}`,
  ].join("");

const count = "var(--glowyx-expanding-panels-count)";
const styles = [
  `${root}{container-type:inline-size}`,
  `${part("row")}{display:flex;height:100%;gap:var(--glowyx-expanding-panels-space);overflow:auto hidden;scrollbar-width:thin}`,
  // A share of the room and not a width, so that whatever is on its way, they fill the row together.
  `${panel}{position:relative;isolation:isolate;display:flex;flex-direction:column;justify-content:flex-end;`,
  "box-sizing:border-box;overflow:hidden;flex:1 1 0;min-width:var(--glowyx-expanding-panels-closed-width,3rem);min-height:0;",
  // The width that it has when it is open. The words and the picture have it at all times: they are
  // uncovered, and never laid out anew on the way.
  `--glowyx-expanding-panels-room:(100cqi - (${count} - 1)*var(--glowyx-expanding-panels-space));`,
  "--glowyx-expanding-panels-open:max(min(16rem,80cqi),var(--glowyx-expanding-panels-room) - ",
  `(${count} - 1)*max(var(--glowyx-expanding-panels-closed-width,3rem),var(--glowyx-expanding-panels-room)/(var(--glowyx-expanding-panels-grow) + ${count} - 1)))}`,
  `${panel}[data-open]{flex-grow:var(--glowyx-expanding-panels-grow);min-width:min(16rem,80cqi)}`,
  `${part("picture")}{position:absolute;z-index:-2;inset:0 auto 0 50%;translate:-50%;width:calc(var(--glowyx-expanding-panels-open) + 2px)}`,
  `${part("picture")} :is(img,video,[data-slot=image]){position:absolute;inset:0;display:block;`,
  "width:100%;height:100%;max-width:none;aspect-ratio:auto;border-radius:0;object-fit:cover}",
  // White has more than 4.5 to 1 on both, over a white picture too, as far up as the words go.
  `${part("dim")}{position:absolute;z-index:-1;inset:0;border-radius:inherit}`,
  `${part("shade")}{position:absolute;inset:0;`,
  "background:linear-gradient(to top,rgb(0 0 0/.75),rgb(0 0 0/.58) 75%,rgb(0 0 0/.25))}",
  `${panel}[data-open] ${part("shade")}{opacity:0}`,
  `${part("body")}{box-sizing:border-box;flex:none;width:var(--glowyx-expanding-panels-open);max-height:100%;`,
  "display:grid;overflow:hidden}",
  `${part("words")}{box-sizing:border-box;grid-area:1/1;min-width:0;padding:var(--glowyx-expanding-panels-pad,1.25rem);overflow-wrap:anywhere}`,
  `${panel}[data-open] ${part("body")}{overflow:hidden auto}`,
  `${pictured} ${part("words")}{padding-top:5rem}`,
  // Behind the words and as high as they are. Not positioned, so that the button can cover the panel.
  `${part("scrim")}{grid-area:1/1;z-index:-1;`,
  "background:linear-gradient(to top,rgb(0 0 0/.8),rgb(0 0 0/.62) calc(100% - 4.5rem),transparent)}",
  `${part("heading")}{margin:0;font-size:1.25rem;line-height:1.3;font-weight:600}`,
  // The whole of a closed panel is its button. An open one leaves the press to what is in it.
  `${part("button")}{font:inherit;color:inherit;text-align:start;margin:0;padding:0;border:0;background:none;outline:none;cursor:pointer}`,
  // An attribute that isn't there is an empty text. Quotes may not stand here: React 18 escapes them.
  `${part("button")}::after{content:attr(data-none);position:absolute;inset:0}`,
  // Hidden and not gone. Chromium sends no pointerout for a thing that goes from under the pointer, and
  // without it React doesn't hear that the pointer has left the panel, or come to the next one.
  `${panel}[data-open] ${part("button")}::after{visibility:hidden}`,
  `${panel}[data-open] ${part("button")}{cursor:default}`,
  `${part("side")}{position:absolute;inset:auto auto 0 50%;translate:-50%;rotate:180deg;writing-mode:vertical-rl;`,
  "box-sizing:border-box;width:var(--glowyx-expanding-panels-closed-width,3rem);max-height:75%;padding:var(--glowyx-expanding-panels-pad,1.25rem) 0;line-height:var(--glowyx-expanding-panels-closed-width,3rem);font-size:.9375rem;font-weight:500;",
  "white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}",
  `${closed} :is(${part("title")},${part("content")},${part("scrim")}),${panel}[data-open] ${part("side")}{opacity:0}`,
  // Out of reach for the keyboard and for screen readers as well.
  `${closed} ${part("content")}{visibility:hidden}`,
  // The two lines of the ring are seen on any picture.
  `${panel}:has(${part("button")}:focus-visible){outline:3px solid var(--ring);outline-offset:-3px}`,
  `${pictured}:has(${part("button")}:focus-visible) ${part("dim")}{box-shadow:inset 0 0 0 5px #fff}`,
  stacked(`${root}[data-direction=column]`),
  `@container (max-width:39.99rem){${stacked(`${root}[data-narrow=column]`)}}`,
  // In forced colours the browser lays a plate under words, across vertical ones and under unseen ones too.
  `@media (forced-colors:active){${pictured} ${part("side")}{background:Canvas;color:CanvasText;forced-color-adjust:none;margin-bottom:-1px}${closed}:not([data-plain]) ${part("button")}{forced-color-adjust:none}}`,
  "@media screen and (prefers-reduced-motion:no-preference){",
  `${panel}{transition:flex-grow var(--glowyx-expanding-panels-duration,.5s) cubic-bezier(.3,.7,.2,1),min-width var(--glowyx-expanding-panels-duration,.5s) cubic-bezier(.3,.7,.2,1),min-height var(--glowyx-expanding-panels-duration,.5s) cubic-bezier(.3,.7,.2,1)}`,
  `${part("title")},${part("side")},${part("content")}{transition:opacity .2s,visibility .2s}`,
  `${panel}[data-open] :is(${part("title")},${part("content")}),${closed} ${part("side")}{transition-delay:.15s}`,
  `${part("shade")},${part("scrim")}{transition:opacity .4s}}`,
  // Paper opens nothing, so there all of them are open, under each other and without their pictures.
  `@media print{${root}{height:auto}${root} ${part("row")}{display:block;height:auto;overflow:visible}`,
  `${root} ${panel}{display:block;margin-bottom:.5rem;border:1px solid;background:none;color:#000;`,
  "break-inside:avoid;--glowyx-expanding-panels-open:100%}",
  `${pictured} ${part("words")}{padding-top:var(--glowyx-expanding-panels-pad,1.25rem)}`,
  `${part("picture")},${part("dim")},${part("scrim")},${part("side")}{display:none}`,
  `${closed} :is(${part("title")},${part("content")}){opacity:1;visibility:visible}}`,
].join("");

export interface ExpandingPanelsDetails {
  /** Whether a pointer rested on the panel, or somebody pressed it. */
  reason: "hover" | "press";
  event: Event;
}

interface Panels {
  /** The value of the open one. */
  open: string;
  headingLevel: 2 | 3 | 4 | 5 | 6;
  expandOn: "hover" | "press";
  /** Opens a panel, for a pointer once it has rested there for a moment. */
  ask: (value: string, details: ExpandingPanelsDetails) => void;
  /** The pointer has left before that. */
  forget: () => void;
}

const PanelsContext = createContext<Panels | null>(null);
const PanelContext = createContext<((id: string | undefined) => void) | null>(null);

/** A pointer that crosses the row is over none of them for as long as this, in ms. */
const rest = 100;

export interface ExpandingPanelsOwnProps {
  /** The value of the open panel. Use it with `onValueChange`. */
  value?: string | undefined;
  /** The value of the panel that is open at first. Default the first one's. */
  defaultValue?: string | undefined;
  /** Called with the value of the panel that opens, and with `{ reason, event }`. */
  onValueChange?: ((value: string, details: ExpandingPanelsDetails) => void) | undefined;
  /** Names the group for screen readers, such as "Places to go". */
  label?: string | undefined;
  /** Whether a pointer that rests on a panel opens it too, or only a press. Default `"hover"`. */
  expandOn?: "hover" | "press" | undefined;
  /** Side by side or under each other. Default `"row"`. */
  direction?: "row" | "column" | undefined;
  /** How many times the room of a closed panel the open one takes, from 1 to 20. Default `4`. */
  grow?: number | undefined;
  /** The room between two panels, in pixels, from 0 to 64. Default `8`. */
  gap?: number | undefined;
  /**
   * What a row does where it has less than 40rem: its panels lie under each other, or stay side by side
   * and scroll. Default `"column"`.
   */
  narrow?: "column" | "scroll" | undefined;
  /** The level of the panels' headings. Default `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
}

export type ExpandingPanelsProps = Omit<
  UseRenderComponentProps<"div">,
  "ref" | "defaultValue" | "onChange"
> &
  ExpandingPanelsOwnProps;

/**
 * A row of panels of which one is open: it grows, and the others make room. Its children are
 * `ExpandingPanel`s. It is 24rem high unless `className` or `style` says otherwise.
 */
export const ExpandingPanels = forwardRef<HTMLElement, ExpandingPanelsProps>(
  function ExpandingPanels(
    {
      value,
      defaultValue,
      onValueChange,
      label,
      expandOn = "hover",
      direction = "row",
      grow = 4,
      gap,
      narrow = "column",
      headingLevel = 3,
      render,
      className,
      style,
      children,
      ...props
    },
    ref,
  ) {
    const panels = Children.toArray(children).filter(isValidElement);
    const values = panels
      .map((panel) => (panel.props as { value?: unknown }).value)
      .filter((value) => typeof value === "string");
    const [asked, setAsked] = useControllableState<string, [ExpandingPanelsDetails]>({
      value,
      defaultValue: defaultValue ?? values[0] ?? "",
      onValueChange,
    });
    // One is always open, also when the open one has been taken away. A component around a panel may
    // keep its value to itself, and then nobody can say.
    const known = values.length < panels.length || values.includes(asked);
    const open = known ? asked : (values[0] ?? "");

    const timer = useRef(0);
    const forget = useCallback(() => clearTimeout(timer.current), []);
    useEffect(() => forget, [forget]);
    const ask = useCallback(
      (next: string, details: ExpandingPanelsDetails) => {
        forget();
        if (details.reason === "press") setAsked(next, details);
        else
          timer.current = window.setTimeout(() => {
            // Somebody who types or tabs in the open panel would lose their place with it.
            const row = (details.event.target as Element).closest(part("row"));
            if (row?.querySelector(`${part("content")} :focus-visible`)) return;
            // Drawn at once. Until then the panel that shuts still counts as the open one, and a
            // pointer that comes back to it, or presses it, would ask for nothing.
            flushSync(() => setAsked(next, details));
          }, rest);
      },
      [forget, setAsked],
    );
    const context = useMemo<Panels>(
      () => ({ open, headingLevel, expandOn, ask, forget }),
      [open, headingLevel, expandOn, ask, forget],
    );

    const own: Record<string, unknown> = {
      "data-glowyx-expanding-panels": "",
      "data-direction": direction,
      "data-narrow": narrow,
      role: label === undefined ? undefined : "group",
      "aria-label": label,
      className: cn("glowyx h-96 w-full", className),
      style: {
        "--glowyx-expanding-panels-count": Math.max(1, panels.length),
        "--glowyx-expanding-panels-grow": within(grow, 1, 20, 4),
        "--glowyx-expanding-panels-space":
          gap === undefined
            ? "var(--glowyx-expanding-panels-gap,8px)"
            : `${within(gap, 0, 64, 8)}px`,
        ...style,
      } as CSSProperties,
      children: (
        <PanelsContext.Provider value={context}>
          <div data-expanding-panels-row="">{children}</div>
          {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
          <style {...{ href: "glowyx-expanding-panels", precedence: "default" }}>{styles}</style>
        </PanelsContext.Provider>
      ),
    };
    return useRender({ defaultTagName: "div", render, ref, props: mergeProps<"div">(props, own) });
  },
);

/** Where the row scrolls, brings the panel into sight, without moving the page as scrollIntoView would. */
function bringIn(panel: HTMLElement): void {
  const row = panel.closest("[data-expanding-panels-row]");
  if (!row) return;
  const [seen, own] = [row.getBoundingClientRect(), panel.getBoundingClientRect()];
  const off = (from: number, to: number, first: number, last: number) =>
    from < first ? from - first : Math.max(0, Math.min(to - last, from - first));
  const left = off(own.left, own.right, seen.left, seen.right);
  const top = off(own.top, own.bottom, seen.top, seen.bottom);
  if (left || top) row.scrollBy?.({ left, top });
}

export interface ExpandingPanelOwnProps {
  /** What `value` of ExpandingPanels says while this one is open. No other panel there has it. */
  value: string;
  /** Its words while it is closed, and its heading when it is open. They name its button. */
  title: ReactNode;
  /** The picture behind it, such as an `Image`. Without one the panel is a plain surface. */
  background?: ReactNode | undefined;
}

export type ExpandingPanelProps = Omit<PartProps<"div">, "title"> & ExpandingPanelOwnProps;

/** One panel. A press opens it. What shows when it is open goes into an `ExpandingPanelContent`. */
export const ExpandingPanel = forwardRef<HTMLElement, ExpandingPanelProps>(function ExpandingPanel(
  { value, title, background, children, ...props },
  ref,
) {
  const panels = useContext(PanelsContext);
  if (!panels) throw new Error("Glowyx UI: ExpandingPanel must be inside ExpandingPanels.");
  const { headingLevel, expandOn, ask, forget } = panels;
  const open = panels.open === value;
  const [contentId, setContentId] = useState<string | undefined>(undefined);
  const element = useRef<HTMLElement>(null);
  const merged = useMergedRefs<HTMLElement>(element, ref);
  useEffect(() => {
    if (open && element.current) bringIn(element.current);
  }, [open]);

  const plain = background === undefined || background === null || background === false;
  const Heading = `h${headingLevel}` as "h3";
  return usePart(
    "div",
    "expanding-panel",
    cn(
      "rounded-(--glowyx-expanding-panels-radius,--theme(--radius-xl))",
      plain ? "bg-muted text-foreground forced-colors:border" : "bg-black text-white",
    ),
    {
      ...props,
      children: (
        <PanelContext.Provider value={setContentId}>
          {!plain && (
            <>
              <div data-expanding-panels-picture="">{background}</div>
              <div data-expanding-panels-dim="" aria-hidden="true">
                <div data-expanding-panels-shade="" />
              </div>
            </>
          )}
          <div data-expanding-panels-body="">
            {!plain && <div data-expanding-panels-scrim="" aria-hidden="true" />}
            <div data-expanding-panels-words="">
              <Heading data-expanding-panels-heading="">
                <button
                  type="button"
                  data-expanding-panels-button=""
                  aria-expanded={open}
                  aria-controls={contentId}
                  // One is always open, so the open one can't be closed.
                  aria-disabled={open || undefined}
                  onClick={(event) => {
                    if (!open) ask(value, { reason: "press", event: event.nativeEvent });
                  }}
                >
                  <span data-expanding-panels-title="">{title}</span>
                  <span data-expanding-panels-side="" aria-hidden="true">
                    {title}
                  </span>
                </button>
              </Heading>
              {children}
            </div>
          </div>
        </PanelContext.Provider>
      ),
    },
    merged as unknown as ForwardedRef<HTMLElement>,
    {
      "data-expanding-panels-panel": "",
      "data-open": open ? "" : undefined,
      "data-plain": plain ? "" : undefined,
      onPointerEnter(event: PointerEvent) {
        if (expandOn === "press" || open || event.pointerType === "touch") return;
        ask(value, { reason: "hover", event: event.nativeEvent });
      },
      onPointerLeave: forget,
      onTransitionEnd(event: TransitionEvent<HTMLElement>) {
        const { currentTarget, propertyName, target } = event;
        if (open && target === currentTarget && propertyName === "flex-grow")
          bringIn(currentTarget);
      },
    },
  );
});

export type ExpandingPanelContentProps = PartProps<"div">;

/** What a panel shows only while it is open: words, a link, a button. */
export const ExpandingPanelContent = forwardRef<HTMLElement, ExpandingPanelContentProps>(
  function ExpandingPanelContent({ id, ...props }, ref) {
    const register = useContext(PanelContext);
    if (!register) {
      throw new Error("Glowyx UI: ExpandingPanelContent must be inside an ExpandingPanel.");
    }
    const ownId = useId();
    const shownId = id ?? ownId;
    useIsomorphicLayoutEffect(() => {
      register(shownId);
      return () => register(undefined);
    }, [register, shownId]);
    return usePart(
      "div",
      "expanding-panel-content",
      "mt-2 text-sm leading-relaxed",
      { id: shownId, ...props },
      ref,
      { "data-expanding-panels-content": "" },
    );
  },
);
