"use client";

import { Menu as BaseMenu } from "@base-ui/react/menu";
import { cn } from "cn";
import {
  Children,
  type CSSProperties,
  createContext,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useScrollState } from "../../hooks/use-scroll-state.js";
import { useThemeScope } from "../../hooks/use-theme-scope.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { edgeInsetStyle } from "../../lib/edge-inset.js";
import { type Space, spaceSteps } from "../../lib/layout-props.js";
import { type ClassName, mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { withoutScript } from "../../lib/script-address.js";
import { isLink } from "../../lib/unwrap-element.js";
import { PlusToggleIcon } from "../icons/plus-toggle-icon.js";
import { Button, type ButtonProps } from "./button.js";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip.js";

type Position = "bottom-end" | "bottom-start" | "top-end" | "top-start";
type Size = "md" | "lg";
type Direction = "up" | "down" | "start" | "end";

export interface FloatingButtonOwnProps {
  /** The corner it stands in. Default `"bottom-end"`. */
  position?: Position | undefined;
  /** How far it is from the edges. A number counts quarter rems. Default `6`. */
  offset?: Space | undefined;
  /** `"fixed"` in the window, or `"absolute"` in the nearest positioned box. Default `"fixed"`. */
  strategy?: "fixed" | "absolute" | undefined;
  /** `"round"` holds an icon alone, and needs an `aria-label`. `"pill"` holds words too. Default `"round"`. */
  shape?: "round" | "pill" | undefined;
  /** Its height: 48 or 56px. Default `"md"`. */
  size?: Size | undefined;
  /** `"default"` is filled with the primary colour, `"surface"` looks like a popup. Default `"default"`. */
  variant?: "default" | "surface" | undefined;
  /**
   * Goes while people scroll down and comes back when they turn round. It stays while it has the
   * keyboard's focus, or is open. Default `false`.
   */
  hideOnScroll?: boolean | undefined;
  /** For `hideOnScroll`: the area that scrolls, when it isn't the page. */
  target?: RefObject<HTMLElement | null> | undefined;
}

export type FloatingButtonProps = FloatingButtonOwnProps &
  Omit<ButtonProps, keyof FloatingButtonOwnProps>;

/** As far in on both sides as the screen's notch needs, on whichever it is. */
const corners = {
  end: "end-[max(env(safe-area-inset-left,0px),env(safe-area-inset-right,0px))]",
  start: "start-[max(env(safe-area-inset-left,0px),env(safe-area-inset-right,0px))]",
};

const sizes = {
  round: {
    md: "size-(--glowyx-speed-dial-size,--spacing(12)) [&_svg:not([class*='size-'])]:size-5",
    lg: "size-(--glowyx-speed-dial-size,--spacing(14)) [&_svg:not([class*='size-'])]:size-6",
  },
  pill: {
    md: "h-auto min-h-12 gap-2.5 px-5 py-1.5 text-base [&_svg:not([class*='size-'])]:size-5",
    lg: "h-auto min-h-14 gap-3 px-6 py-2 text-base [&_svg:not([class*='size-'])]:size-6",
  },
};

const looks = {
  // Its light lies under it, and grows under a pointer.
  default:
    "shadow-[0_0.5rem_1.5rem_-0.25rem_color-mix(in_oklab,var(--glow-1,transparent)_55%,transparent)] hover:shadow-[0_0.5rem_1.75rem_0_color-mix(in_oklab,var(--glow-1,transparent)_75%,transparent)]",
  surface: `border border-border bg-popover text-popover-foreground hover:bg-[color-mix(in_oklab,--theme(--color-popover)_94%,--theme(--color-foreground))] ${popupClasses.shadow}`,
};

const away = {
  // It stays a stop for Tab and for screen readers: the focus brings it back.
  base: "data-away:[&:not(:focus-visible,[data-popup-open])]:pointer-events-none data-away:[&:not(:focus-visible,[data-popup-open])]:opacity-0",
  bottom: "data-away:[&:not(:focus-visible,[data-popup-open])]:translate-y-4",
  top: "data-away:[&:not(:focus-visible,[data-popup-open])]:-translate-y-4",
};

/** For a button that doesn't care where the page is. */
const nothing: RefObject<HTMLElement | null> = { current: null };

/** A link that looks like the button. It stays a link: a Button would give it the role of a button. */
const FloatingLink = forwardRef<HTMLElement, PartProps<"a">>(function FloatingLink(props, ref) {
  return usePart("a", "floating-button", "", props, ref);
});

/**
 * A button for the main action of a screen, in a corner over the page. It makes room for bars at its
 * edge that call `useEdgeInset`. Put it early in the page, such as first in `main`, so that Tab and
 * screen readers come to it before a long list. With `render={<a href="…" />}` it is a link.
 */
export const FloatingButton = forwardRef<HTMLElement, FloatingButtonProps>(function FloatingButton(
  {
    position = "bottom-end",
    offset = 6,
    strategy = "fixed",
    shape = "round",
    size = "md",
    variant = "default",
    hideOnScroll = false,
    target,
    render,
    className,
    style,
    ...props
  },
  ref,
) {
  const { direction, atStart } = useScrollState({ target: hideOnScroll ? target : nothing });
  const edge = position.startsWith("bottom") ? "bottom" : "top";
  const side = position.endsWith("end") ? "end" : "start";
  const room = spaceSteps(offset).base ?? "0px";
  const own = {
    "data-slot": "floating-button",
    "data-variant": variant,
    "data-size": size,
    "data-shape": shape,
    "data-position": position,
    "data-away": hideOnScroll && direction === "forward" && !atStart ? "" : undefined,
  };
  const place = (state: { disabled: boolean }): CSSProperties => ({
    // Bars are at the window's edge, and a box of its own has none of them.
    ...(strategy === "fixed" ? edgeInsetStyle(edge) : { [edge]: 0 }),
    [edge === "bottom" ? "marginBottom" : "marginTop"]: room,
    [side === "end" ? "marginInlineEnd" : "marginInlineStart"]: room,
    ...(typeof style === "function" ? style(state) : style),
  });
  const classes = cn(
    "group/floating-button z-30 print:hidden",
    strategy === "fixed" ? "fixed" : "absolute",
    corners[side],
    // Long words of another language take a second line instead of leaving the screen.
    "max-w-[calc(100%-2rem)] whitespace-normal text-center",
    sizes[shape][size],
    looks[variant],
    "transition-[color,background-color,border-color,box-shadow,bottom,top,translate,opacity] motion-reduce:transition-none",
    away.base,
    away[edge],
  );
  const buttonVariant = variant === "surface" ? "ghost" : "default";

  if (isLink(render)) {
    const link = mergeClassName(
      [buttonVariants({ variant: buttonVariant }), classes],
      className as ClassName<unknown>,
    );
    return (
      <FloatingLink
        ref={ref}
        {...own}
        render={render}
        className={link({ disabled: false })}
        {...(props as PartProps<"a">)}
        style={place({ disabled: false })}
      />
    );
  }
  return (
    <Button
      ref={ref}
      {...own}
      variant={buttonVariant}
      render={render}
      className={mergeClassName(classes, className)}
      {...props}
      style={place}
    />
  );
});

interface Dial {
  position: Position;
  size: Size;
  /** Which way it opens. */
  direction: Direction;
  hasTooltips: boolean;
  /** The trigger says where it stands, and the content which way it opens. */
  place: (position: Position, size: Size) => void;
  turn: (direction: Direction | undefined, labels: "visible" | "tooltip") => void;
}

const DialContext = createContext<Dial | null>(null);

function useDial(part: string): Dial {
  const dial = useContext(DialContext);
  if (!dial) throw new Error(`Glowyx UI: ${part} must be inside a SpeedDial.`);
  return dial;
}

export type SpeedDialProps = Omit<BaseMenu.Root.Props, "orientation">;

/** Holds the open state of a floating button and of the few actions that come out of it. */
export function SpeedDial(props: SpeedDialProps): ReactElement {
  const [position, setPosition] = useState<Position>("bottom-end");
  const [size, setSize] = useState<Size>("md");
  const [asked, setAsked] = useState<Direction | undefined>(undefined);
  const [labels, setLabels] = useState<"visible" | "tooltip">("visible");
  const direction = asked ?? (position.startsWith("bottom") ? "up" : "down");
  const isRow = direction === "start" || direction === "end";
  const dial = useMemo<Dial>(
    () => ({
      position,
      size,
      direction,
      // Names beside each other would lie on each other.
      hasTooltips: isRow || labels === "tooltip",
      place(nextPosition, nextSize) {
        setPosition(nextPosition);
        setSize(nextSize);
      },
      turn(nextDirection, nextLabels) {
        setAsked(nextDirection);
        setLabels(nextLabels);
      },
    }),
    [position, size, direction, isRow, labels],
  );
  return (
    <DialContext.Provider value={dial}>
      <BaseMenu.Root orientation={isRow ? "horizontal" : "vertical"} {...props} />
    </DialContext.Provider>
  );
}

export interface SpeedDialTriggerOwnProps {
  /** The icon while it is closed. It gives way to a cross. Default: a plus. */
  icon?: ReactNode | undefined;
}

export type SpeedDialTriggerProps = SpeedDialTriggerOwnProps &
  Omit<FloatingButtonProps, "render"> &
  Pick<BaseMenu.Trigger.Props, "disabled">;

const swap =
  "col-start-1 row-start-1 grid place-items-center transition-[opacity,rotate] duration-150 motion-reduce:transition-none";

/**
 * The floating button that opens the actions. Its icon turns into a cross while they are open. A round
 * one needs an `aria-label`; with the shape `pill` its children are the words.
 */
export const SpeedDialTrigger = forwardRef<HTMLButtonElement, SpeedDialTriggerProps>(
  function SpeedDialTrigger({ icon, children, disabled, ...props }, ref) {
    const { place } = useDial("SpeedDialTrigger");
    const { position = "bottom-end", size = "md" } = props;
    useIsomorphicLayoutEffect(() => place(position, size), [place, position, size]);
    return (
      <BaseMenu.Trigger
        ref={ref}
        data-slot="speed-dial-trigger"
        disabled={disabled}
        render={
          <FloatingButton data-slot="speed-dial-trigger" {...props}>
            {icon === undefined ? (
              <PlusToggleIcon to="cross" className="size-6" />
            ) : (
              <span aria-hidden="true" data-slot="speed-dial-trigger-icon" className="grid">
                <span
                  data-slot="speed-dial-trigger-closed"
                  className={cn(
                    swap,
                    "group-data-popup-open/floating-button:rotate-90 group-data-popup-open/floating-button:opacity-0",
                  )}
                >
                  {icon}
                </span>
                <span
                  data-slot="speed-dial-trigger-open"
                  className={cn(
                    swap,
                    "-rotate-90 opacity-0 group-data-popup-open/floating-button:rotate-0 group-data-popup-open/floating-button:opacity-100",
                  )}
                >
                  <PlusToggleIcon on to="cross" className="size-6" />
                </span>
              </span>
            )}
            {children}
          </FloatingButton>
        }
      />
    );
  },
);

export interface SpeedDialContentOwnProps {
  /** Which way the actions come out. Default: away from the edge, so `"up"` from a bottom corner. */
  direction?: Direction | undefined;
  /**
   * Whether the names stand beside the actions, or show under a pointer and with the focus. On a
   * touch screen nobody sees the latter. With the directions `start` and `end` they are always
   * tooltips. Default `"visible"`.
   */
  labels?: "visible" | "tooltip" | undefined;
}

export type SpeedDialContentProps = SpeedDialContentOwnProps &
  BaseMenu.Popup.Props &
  Pick<BaseMenu.Portal.Props, "container"> &
  Pick<BaseMenu.Positioner.Props, "sideOffset" | "collisionPadding">;

const sides = { up: "top", down: "bottom", start: "inline-start", end: "inline-end" } as const;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warnOfMany(count: number): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  console.warn(
    `Glowyx UI: a SpeedDial with ${count} actions is hard to read. Keep it to six, or open a Menu from a FloatingButton.`,
  );
}

/** Holds the actions. Two to six of them: for a single one use a FloatingButton alone. */
export const SpeedDialContent = forwardRef<HTMLDivElement, SpeedDialContentProps>(
  function SpeedDialContent(
    {
      direction: asked,
      labels = "visible",
      container,
      sideOffset = 0,
      collisionPadding,
      className,
      children,
      ...props
    },
    ref,
  ) {
    const { direction, turn, position, size } = useDial("SpeedDialContent");
    useIsomorphicLayoutEffect(() => turn(asked, labels), [turn, asked, labels]);
    const count = Children.count(children);
    useEffect(() => {
      if (count > 6) warnOfMany(count);
    }, [count]);

    const isRow = direction === "start" || direction === "end";
    return (
      <BaseMenu.Portal container={container} className={useThemeScope()}>
        <BaseMenu.Positioner
          data-slot="speed-dial-positioner"
          // It has no surface, so a press between the actions is a press outside.
          className={cn(popupClasses.positioner, "pointer-events-none")}
          side={sides[direction]}
          sideOffset={sideOffset}
          collisionPadding={collisionPadding}
          align={isRow ? "center" : position.endsWith("end") ? "end" : "start"}
          // The middle of the circles above the middle of the button. A circle and the padding beside it
          // reach 2.125rem from there, and the button is 3 or 3.5rem high, whatever a rem is.
          alignOffset={
            isRow ? 0 : ({ anchor }) => anchor.height * (0.5 - 2.125 / (size === "lg" ? 3.5 : 3))
          }
        >
          <BaseMenu.Popup
            ref={ref}
            data-slot="speed-dial-content"
            data-direction={direction}
            className={mergeClassName(
              [
                "group/speed-dial flex max-h-(--available-height) max-w-(--available-width) gap-(--glowyx-speed-dial-gap,--spacing(2)) overflow-auto p-3 outline-none [scrollbar-width:thin]",
                "*:pointer-events-auto",
                "transition-opacity duration-100 ease-out data-ending-style:opacity-0 motion-reduce:transition-none",
                isRow ? "flex-row" : "flex-col",
              ],
              className,
            )}
            {...props}
          >
            {children}
          </BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    );
  },
);

/** They come out one after another, the one next to the button first. The rest comes with the sixth. */
const steps = {
  fromEnd:
    "[&:nth-last-child(2)]:delay-30 [&:nth-last-child(3)]:delay-60 [&:nth-last-child(4)]:delay-90 [&:nth-last-child(5)]:delay-120 [&:nth-last-child(n+6)]:delay-150",
  fromStart: "nth-2:delay-30 nth-3:delay-60 nth-4:delay-90 nth-5:delay-120 nth-[n+6]:delay-150",
};

const itemClasses = {
  base: [
    "group/speed-dial-item flex max-w-full shrink-0 cursor-(--glowyx-cursor-action,pointer) select-none items-center gap-2.5 text-sm no-underline outline-none data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed)",
    "transition-[opacity,scale,translate] duration-150 ease-out group-data-starting-style/speed-dial:scale-75 group-data-starting-style/speed-dial:opacity-0 motion-reduce:transition-none",
  ].join(" "),
  circle: [
    "flex size-(--glowyx-speed-dial-action-size,--spacing(11)) shrink-0 items-center justify-center rounded-full border border-border bg-popover text-popover-foreground shadow-md transition-[color,background-color,border-color] duration-150 motion-reduce:transition-none [&_svg:not([class*='size-'])]:size-5",
    "group-data-highlighted/speed-dial-item:border-(color:--glowyx-speed-dial-action-fill,--theme(--color-primary)) group-data-highlighted/speed-dial-item:bg-(--glowyx-speed-dial-action-fill,--theme(--color-primary)) group-data-highlighted/speed-dial-item:text-primary-foreground",
    "group-data-disabled/speed-dial-item:border-border! group-data-disabled/speed-dial-item:bg-muted! group-data-disabled/speed-dial-item:text-muted-foreground!",
    "group-data-disabled/speed-dial-item:group-data-highlighted/speed-dial-item:border-foreground!",
    "forced-colors:group-data-highlighted/speed-dial-item:bg-[Highlight] forced-colors:group-data-highlighted/speed-dial-item:text-[HighlightText] forced-colors:group-data-highlighted/speed-dial-item:forced-color-adjust-none",
    "forced-colors:group-data-disabled/speed-dial-item:bg-[Canvas]! forced-colors:group-data-disabled/speed-dial-item:text-[GrayText]!",
  ].join(" "),
  label: [
    "min-w-0 max-w-64 rounded-[calc(var(--radius)*1.25)] border border-border bg-popover px-3 py-1.5 font-medium text-popover-foreground shadow-md wrap-break-word",
    "group-data-highlighted/speed-dial-item:border-primary",
    "group-data-disabled/speed-dial-item:border-border! group-data-disabled/speed-dial-item:text-muted-foreground",
    "group-data-disabled/speed-dial-item:group-data-highlighted/speed-dial-item:border-foreground!",
    "forced-colors:group-data-highlighted/speed-dial-item:border-[Highlight] forced-colors:group-data-disabled/speed-dial-item:text-[GrayText]",
  ].join(" "),
};

function useItem(part: string, icon: ReactNode, children: ReactNode) {
  const { direction, hasTooltips, position } = useDial(part);
  const atEnd = position.endsWith("end");
  const isRow = direction === "start" || direction === "end";
  const classes = cn(
    itemClasses.base,
    direction === "up" || direction === "start" ? steps.fromEnd : steps.fromStart,
    // The circle on the button's side, the name towards the middle of the screen.
    atEnd ? "flex-row-reverse" : "flex-row",
    !isRow && (atEnd ? "self-end" : "self-start"),
    hasTooltips && "relative rounded-full",
  );
  const content = (
    <>
      <span aria-hidden="true" data-slot="speed-dial-item-icon" className={itemClasses.circle}>
        {icon}
      </span>
      <span
        data-slot="speed-dial-item-label"
        className={hasTooltips ? "sr-only" : itemClasses.label}
      >
        {children}
      </span>
    </>
  );
  const withTooltip = (item: ReactElement) =>
    hasTooltips ? (
      <Tooltip
        // One press of Escape closes the actions, and not only the name of one.
        onOpenChange={(_, details) => {
          if (details.reason === "escape-key") details.allowPropagation();
        }}
      >
        <TooltipTrigger delay={0} closeDelay={0} render={item} />
        <TooltipContent
          side={
            isRow
              ? position.startsWith("bottom")
                ? "top"
                : "bottom"
              : atEnd
                ? "inline-start"
                : "inline-end"
          }
        >
          {children}
        </TooltipContent>
      </Tooltip>
    ) : (
      item
    );
  return { classes, content, withTooltip };
}

export interface SpeedDialItemOwnProps {
  /** Its picture. */
  icon: ReactNode;
}

export type SpeedDialItemProps = SpeedDialItemOwnProps & BaseMenu.Item.Props;

/** An action: pass `onClick`. Its children are its name. For another page use SpeedDialLinkItem. */
export const SpeedDialItem = forwardRef<HTMLDivElement, SpeedDialItemProps>(function SpeedDialItem(
  { icon, className, children, ...props },
  ref,
) {
  const { classes, content, withTooltip } = useItem("SpeedDialItem", icon, children);
  return withTooltip(
    <BaseMenu.Item
      ref={ref}
      data-slot="speed-dial-item"
      className={mergeClassName(classes, className)}
      {...props}
    >
      {content}
    </BaseMenu.Item>,
  );
});

export type SpeedDialLinkItemProps = SpeedDialItemOwnProps & BaseMenu.LinkItem.Props;

/** An action that goes to another page. */
export const SpeedDialLinkItem = forwardRef<HTMLAnchorElement, SpeedDialLinkItemProps>(
  function SpeedDialLinkItem(
    // Base UI leaves the menu open, over the new page of an app that changes pages by itself.
    { icon, className, children, closeOnClick = true, ...props },
    ref,
  ) {
    const { classes, content, withTooltip } = useItem("SpeedDialLinkItem", icon, children);
    return withTooltip(
      <BaseMenu.LinkItem
        ref={ref}
        data-slot="speed-dial-link-item"
        closeOnClick={closeOnClick}
        className={mergeClassName(classes, className)}
        {...withoutScript(props, "menuitem")}
      >
        {content}
      </BaseMenu.LinkItem>,
    );
  },
);
