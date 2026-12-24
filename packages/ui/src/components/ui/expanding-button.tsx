"use client";

import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { Button, type ButtonProps } from "./button.js";

type Size = "sm" | "md" | "lg";

export interface ExpandingButtonOwnProps {
  /** The icon. It stays where it is while the words come in beside it. */
  icon: ReactNode;
  /** What the button does, in a word or two: its words when it is open, and its name at all times. */
  label: string;
  /** Holds it open, such as for the current page or on a phone. Default `false`. */
  expanded?: boolean | undefined;
  /**
   * What opens it besides `expanded`: a pointer that rests on it and the keyboard's focus, or nothing.
   * Default `"hover"`.
   */
  expandOn?: "hover" | "none" | undefined;
  /** The side of the icon on which the words come in. Take `"start"` at the end of a page. Default `"end"`. */
  side?: "start" | "end" | undefined;
  /** Keeps room for the words at all times, so that nothing beside it moves. Default `false`. */
  reserve?: boolean | undefined;
  /** How much it stands out. Default `"default"`. */
  variant?: "default" | "secondary" | "outline" | "ghost" | "destructive" | undefined;
  /** Its height: `sm` 32px, `md` 40px, `lg` 44px. Default `"md"`. */
  size?: Size | undefined;
}

export type ExpandingButtonProps = Omit<
  ButtonProps,
  keyof ExpandingButtonOwnProps | "aria-label" | "children"
> &
  ExpandingButtonOwnProps;

/** A square of the button's height, less the border that every variant has or leaves room for. */
const iconSizes = {
  sm: "w-[calc(2rem-2px)]",
  md: "w-[calc(2.5rem-2px)]",
  lg: "w-[calc(2.75rem-2px)]",
};
const heights = { sm: "min-w-8", md: "min-w-10", lg: "min-w-11" };
/** Where Button's own spinner stands, in the middle of that square. */
const spinners = {
  start: {
    sm: "[&>[data-slot=button-spinner]]:end-[calc(0.5rem-1px)]",
    md: "[&>[data-slot=button-spinner]]:end-[calc(0.75rem-1px)]",
    lg: "[&>[data-slot=button-spinner]]:end-[calc(0.875rem-1px)]",
  },
  end: {
    sm: "[&>[data-slot=button-spinner]]:start-[calc(0.5rem-1px)]",
    md: "[&>[data-slot=button-spinner]]:start-[calc(0.75rem-1px)]",
    lg: "[&>[data-slot=button-spinner]]:start-[calc(0.875rem-1px)]",
  },
};

/**
 * The words take part in the button's width by a share that goes from 0 to 1, so nobody has to know how
 * wide they are in any language. It opens after 80 ms and closes after 150, so that a pointer passing
 * over a row of them opens none.
 */
const track = {
  base: "grid grid-cols-[0fr] opacity-0 transition-[grid-template-columns,opacity] delay-150 duration-250 ease-out motion-reduce:duration-0",
  held: "group-data-expanded/expanding-button:grid-cols-[1fr] group-data-expanded/expanding-button:opacity-100",
  hover:
    "group-hover/expanding-button:grid-cols-[1fr] group-hover/expanding-button:opacity-100 group-hover/expanding-button:delay-80 group-focus-visible/expanding-button:grid-cols-[1fr] group-focus-visible/expanding-button:opacity-100 group-focus-visible/expanding-button:delay-0",
};

/** The filled one has a light under it while it is open. */
const light = {
  held: "data-expanded:shadow-[0_0.5rem_1.5rem_-0.5rem_color-mix(in_oklab,var(--glow-1,transparent)_70%,transparent)]",
  hover:
    "[:where(&:not(:disabled,[data-disabled]))]:hover:shadow-[0_0.5rem_1.5rem_-0.5rem_color-mix(in_oklab,var(--glow-1,transparent)_70%,transparent)]",
};

const words = "max-w-[min(20rem,calc(100vw-6rem))] truncate";
const ends = { start: "ps-4", end: "pe-4" };
/** The square leaves more room beside the icon than a Button does between its icon and its words. */
const near = { start: "-me-1", end: "-ms-1" };

/** Whether `render` is a link: a plain one, or a router's, which has its address in `href` or `to`. */
function isLink(render: ExpandingButtonProps["render"]): render is ReactElement {
  if (!isValidElement<Record<string, unknown>>(render)) return false;
  return render.type === "a" || "href" in render.props || "to" in render.props;
}

/** A link that looks like the button. It stays a link: a Button would give it the role of a button. */
const ExpandingLink = forwardRef<HTMLElement, PartProps<"a">>(function ExpandingLink(props, ref) {
  return usePart("a", "expanding-button", "", props, ref);
});

/**
 * An icon button that opens to show its words under a pointer, with the keyboard's focus, or for as long
 * as `expanded` says. With `render={<a href="…" />}` it is a link that looks the same.
 */
export const ExpandingButton = forwardRef<HTMLElement, ExpandingButtonProps>(
  function ExpandingButton(
    {
      icon,
      label,
      expanded = false,
      expandOn = "hover",
      side = "end",
      reserve = false,
      variant = "default",
      size = "md",
      loading = false,
      disabled,
      focusableWhenDisabled,
      nativeButton,
      render,
      className,
      ...props
    },
    ref,
  ) {
    const hovers = expandOn === "hover";
    const link = isLink(render);
    // Only a button can be at work, or out of use.
    const busy = loading && !link;
    const classes = cn(
      "group/expanding-button justify-start gap-0",
      variant === "outline" ? "px-0" : "px-px",
      side === "start" && "flex-row-reverse",
      heights[size],
      "transition-[color,background-color,border-color,box-shadow]",
      variant === "default" && [light.held, hovers && light.hover],
      busy && ["[&>[data-slot=button-spinner]]:absolute", spinners[side][size]],
    );
    const own = {
      "data-slot": "expanding-button",
      "data-variant": variant,
      "data-size": size,
      "data-side": side,
      "data-expanded": expanded ? "" : undefined,
    };
    const content = (
      <>
        <span
          aria-hidden="true"
          data-slot="expanding-button-icon"
          className={cn(
            "flex shrink-0 items-center justify-center",
            iconSizes[size],
            busy && "invisible",
          )}
        >
          {icon}
        </span>
        <span
          data-slot="expanding-button-track"
          className={cn(track.base, near[side], track.held, hovers && track.hover)}
        >
          {/* It is as wide as its words from the start and gets uncovered, so nothing is ever squeezed. */}
          <span data-slot="expanding-button-clip" className="flex min-w-0 overflow-hidden">
            <span
              data-slot="expanding-button-label"
              className={cn("block shrink-0", words, ends[side])}
            >
              {label}
            </span>
          </span>
        </span>
      </>
    );

    const button = link ? (
      <ExpandingLink
        {...own}
        {...(props as PartProps<"a">)}
        ref={ref}
        render={render}
        className={cn(
          buttonVariants({ variant, size }),
          classes,
          typeof className === "function" ? className({ disabled: false }) : className,
        )}
      >
        {content}
      </ExpandingLink>
    ) : (
      <Button
        {...own}
        ref={ref as ForwardedRef<HTMLElement>}
        variant={variant}
        size={size}
        loading={loading}
        disabled={disabled}
        focusableWhenDisabled={focusableWhenDisabled}
        nativeButton={nativeButton}
        render={render}
        className={mergeClassName(classes, className)}
        {...props}
      >
        {content}
      </Button>
    );
    if (!reserve) return button;
    return (
      <span data-slot="expanding-button-room" className="inline-grid max-w-full">
        {/* As wide as the open button. The words are drawn by CSS, so that they stand in the page once. */}
        <span
          aria-hidden="true"
          data-slot="expanding-button-twin"
          data-label={label}
          className={cn(
            "invisible col-start-1 row-start-1 flex px-px font-medium",
            size === "sm" ? "text-[0.8125rem]" : size === "lg" ? "text-base" : "text-sm",
            "after:block after:max-w-[min(20rem,calc(100vw-6rem))] after:truncate after:pe-3 after:content-[attr(data-label)]",
          )}
        >
          <span
            data-slot="expanding-button-twin-icon"
            className={cn("shrink-0", iconSizes[size])}
          />
        </span>
        <span
          data-slot="expanding-button-place"
          className={cn("col-start-1 row-start-1 flex min-w-0", side === "start" && "justify-end")}
        >
          {button}
        </span>
      </span>
    );
  },
);
