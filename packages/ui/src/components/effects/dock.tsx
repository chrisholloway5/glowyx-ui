"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef, useRef } from "react";
import { cobalt } from "../../lib/glow.js";

// A rule that undoes one of the classes below starts with [data-glowyx-dock], so that it wins in the
// prebuilt stylesheet too. A hidden label is shrunk to a dot, because a long one at the edge would
// make the page scroll sideways. At .01, because Chromium and WebKit count a box at 0 at its full size.
const styles = [
  "[data-dock-cap]{border:inherit;background:inherit}",
  "[data-dock-item]{transform:translate3d(var(--glowyx-dock-shift,0),0,0)}",
  "[data-dock-icon]{transform-origin:50% 100%;transform:scale(var(--glowyx-dock-scale,1))}",
  "[data-dock-cap=start]{clip-path:inset(0 50% 0 0);transform:translate3d(var(--glowyx-dock-start,0),0,0)}",
  "[data-dock-cap=end]{clip-path:inset(0 0 0 50%);transform:translate3d(var(--glowyx-dock-end,0),0,0)}",
  // Centred with left and margin-left, which are physical on purpose: they mean the middle.
  "[data-dock-lamp]{left:50%;bottom:-.5rem;width:2.75rem;height:1.375rem;margin-left:-1.375rem;",
  "background:radial-gradient(50% 100% at 50% 100%,color-mix(in oklab,var(--glowyx-dock-color) 45%,transparent),transparent);",
  "opacity:var(--glowyx-dock-lamp,0);transform:scaleX(var(--glowyx-dock-scale,1))}",
  // You are here: a line, where the others have a pool of light.
  "[data-dock-item][aria-current]:not([aria-current=false]) [data-dock-lamp]{bottom:-.375rem;width:1.5rem;height:3px;",
  "margin-left:-.75rem;border-radius:2px;background:var(--glowyx-dock-color);box-shadow:0 -4px 12px 1px var(--glowyx-dock-color)}",
  "[data-dock-item][aria-current]:not([aria-current=false]) [data-dock-lamp],",
  "[data-glowyx-dock]:not([data-following]) [data-dock-item]:focus-visible [data-dock-lamp]{opacity:1}",
  "@media (hover:hover){[data-glowyx-dock]:not([data-following]) [data-dock-item]:hover [data-dock-lamp]{opacity:1}}",
  // Where there is a hover and room, the labels float beyond the icons.
  "@media screen and (hover:hover) and (min-width:640px){",
  "[data-glowyx-dock] [data-dock-item]{padding:0}",
  "[data-glowyx-dock] [data-dock-label]{position:absolute;bottom:calc(100% + 6px);left:50%;",
  "border-radius:calc(var(--radius,1rem)*.875);background:var(--foreground,oklch(0.18 0.02 265));color:var(--background,oklch(0.99 0.003 260));",
  "padding:.25rem .625rem;font-size:.75rem;line-height:1rem;opacity:0;pointer-events:none;scale:.01;transform-origin:0 50%;",
  "transition:opacity .12s ease-out,scale 0s .12s;",
  "transform:translate3d(calc(-50% + var(--glowyx-dock-nudge,0px)),calc((1 - var(--glowyx-dock-scale,1))*2.75rem),0)}",
  "[data-glowyx-dock] [data-dock-item]:is([data-active],[data-beside]) [data-dock-label],",
  "[data-glowyx-dock]:not([data-following]) [data-dock-item]:is(:hover,:focus-visible) [data-dock-label]",
  "{opacity:1;pointer-events:auto;scale:1;transition:opacity .12s ease-out}",
  "[data-glowyx-dock][data-side=bottom] [data-dock-icon]{transform-origin:50% 0}",
  "[data-glowyx-dock][data-side=bottom] [data-dock-label]{bottom:auto;top:calc(100% + 6px);",
  "transform:translate3d(calc(-50% + var(--glowyx-dock-nudge,0px)),calc((var(--glowyx-dock-scale,1) - 1)*2.75rem),0)}",
  "[data-glowyx-dock][data-side=bottom] [data-dock-lamp]{bottom:auto;top:-.5rem;",
  "background:radial-gradient(50% 100% at 50% 0,color-mix(in oklab,var(--glowyx-dock-color) 45%,transparent),transparent)}",
  "[data-glowyx-dock][data-side=bottom] [data-dock-item][aria-current]:not([aria-current=false]) [data-dock-lamp]",
  "{top:-.375rem;background:var(--glowyx-dock-color);box-shadow:0 4px 12px 1px var(--glowyx-dock-color)}",
  "[data-glowyx-dock] [data-dock-item][data-dismissed][data-dismissed] [data-dock-label]",
  "{opacity:0;pointer-events:none;scale:.01;transition:opacity .12s ease-out,scale 0s .12s}}",
  "@media (forced-colors:active){[data-glowyx-dock][data-side] [data-dock-lamp]{background:none}",
  "[data-glowyx-dock][data-side] [data-dock-item][aria-current]:not([aria-current=false]) [data-dock-lamp]",
  "{background:Highlight;box-shadow:none;forced-color-adjust:none}}",
  "@media (forced-colors:active) and (hover:hover) and (min-width:640px){[data-dock-label]{border:1px solid CanvasText}}",
  "@media print{[data-dock-item],[data-dock-icon],[data-dock-cap]{transform:none}[data-dock-lamp]{opacity:0}}",
].join("");

export interface DockOwnProps {
  /** Names the bar for screen readers, such as "Main" or "Tools". */
  label: string;
  /** How big the icon under the pointer gets, from 1 to 2. `1` turns growing off. Default `1.4`. */
  magnification?: number | undefined;
  /** Where the labels show and which way the icons grow. Use `"bottom"` for a dock at the top of the page. Default `"top"`. */
  side?: "top" | "bottom" | undefined;
  /** Colour of the lamps. Default: the theme's cobalt glow. */
  color?: string | undefined;
}

export type DockProps = Omit<useRender.ComponentProps<"nav">, "ref"> & DockOwnProps;

/**
 * A bar of icon links or buttons that grow under the pointer, each over a small lamp. Its children
 * are DockItems. For tools instead of pages, pass `render={<div role="group" />}`.
 */
export const Dock = forwardRef<HTMLElement, DockProps>(function Dock(
  {
    label,
    magnification = 1.4,
    side = "top",
    color = cobalt,
    render,
    className,
    style,
    children,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);

  const own: Record<string, unknown> = {
    "aria-label": label,
    "data-glowyx-dock": "",
    "data-side": side,
    className: cn(
      "glowyx relative isolate box-border inline-block max-w-full rounded-xl border border-border bg-card p-2 text-card-foreground shadow-foreground/6 shadow-xs",
      className,
    ),
    style: { "--glowyx-dock-color": color, ...style } as CSSProperties,
    children: (
      <>
        {/* The bar's two halves, which slide apart over it as the icons grow. */}
        {(["start", "end"] as const).map((cap) => (
          <span
            key={cap}
            data-dock-cap={cap}
            aria-hidden="true"
            className="glowyx pointer-events-none absolute -inset-px -z-10 box-border rounded-[inherit]"
          />
        ))}
        {/* biome-ignore lint/a11y/noRedundantRoles: Safari drops the role from a list without markers */}
        <ul role="list" className="glowyx m-0 flex list-none flex-wrap justify-center gap-y-2 p-0">
          {children}
        </ul>
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-dock", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "nav",
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"nav">(props, own),
  });
});

export interface DockItemOwnProps {
  /** The item's name: its accessible name, and the label people see. */
  label: string;
  /** Makes the item a link. Without it, and without `render`, the item is a button. */
  href?: string | undefined;
  /** Turns a button off. Has no effect on a link. */
  disabled?: boolean | undefined;
}

export type DockItemProps = Omit<useRender.ComponentProps<"a">, "ref"> & DockItemOwnProps;

/**
 * One link or button of a Dock. Its child is an icon. For a router, pass its link in `render`. Mark
 * the page people are on with `aria-current="page"`.
 */
export const DockItem = forwardRef<HTMLElement, DockItemProps>(function DockItem(
  { label, href, disabled = false, render, className, children, ...props },
  ref,
) {
  const link = href !== undefined;

  const own: Record<string, unknown> = {
    "data-dock-item": "",
    className: cn(
      "glowyx group/dock-item relative m-0 box-border flex min-w-11 cursor-pointer flex-col items-center border-0 bg-transparent px-0.5 py-0 [font:inherit] text-muted-foreground no-underline outline-none transition-colors duration-150 hover:text-foreground focus-visible:text-foreground disabled:cursor-not-allowed disabled:opacity-50 data-active:text-foreground motion-reduce:transition-none [&[aria-current]:not([aria-current=false])]:text-foreground",
      className,
    ),
    children: (
      <>
        {/* Hidden, so that an icon with a title of its own isn't read as well as the label. */}
        <span
          data-dock-icon=""
          aria-hidden="true"
          className="glowyx -mx-0.5 flex size-11 items-center justify-center rounded-md group-focus-visible/dock-item:shadow-[0_0_0_calc(3px/var(--glowyx-dock-scale,1))_var(--ring,oklch(0.55_0.22_265))] group-focus-visible/dock-item:outline-hidden [&_svg:not([class*='size-'])]:size-5.5 [&_svg]:shrink-0"
        >
          {children}
        </span>
        <span
          data-dock-lamp=""
          aria-hidden="true"
          className="glowyx pointer-events-none absolute -z-10"
        />
        {/* The after: box fills the gap to a floating label, so that the pointer can reach it. */}
        <span
          data-dock-label=""
          className="glowyx box-border whitespace-nowrap pt-[3px] pb-0.5 text-[0.6875rem] leading-3.5 [@media(hover:hover)_and_(min-width:640px)]:after:absolute [@media(hover:hover)_and_(min-width:640px)]:after:inset-x-0 [@media(hover:hover)_and_(min-width:640px)]:after:-inset-y-3"
        >
          {label}
        </span>
      </>
    ),
  };
  if (link) own.href = href;
  else {
    // With `render` the caller chose the element: `type` on a router's link would be wrong.
    if (!render) own.type = "button";
    if (disabled) own.disabled = true;
  }

  const item = useRender({
    defaultTagName: link ? "a" : "button",
    render,
    ref,
    props: mergeProps<"a">(props, own),
  });
  return <li className="glowyx flex">{item}</li>;
});
