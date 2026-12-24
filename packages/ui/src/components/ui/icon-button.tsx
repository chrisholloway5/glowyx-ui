"use client";

import { cn } from "cn";
import {
  cloneElement,
  type ForwardedRef,
  forwardRef,
  isValidElement,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useContext,
  useId,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { hotkeyAria, hotkeyParts, isApple } from "../../lib/hotkey.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { ToggleStyleContext } from "../../lib/toggle-style.js";
import { Button, type ButtonProps } from "./button.js";
import { Toggle, type ToggleProps } from "./toggle.js";
import { Tooltip, TooltipContent, type TooltipContentProps, TooltipTrigger } from "./tooltip.js";
import { TooltipShortcut } from "./tooltip-extras.js";

type Size = "xs" | "sm" | "md" | "lg";
type Shape = "circle" | "square";

/** What both buttons have beside their own props. */
interface SharedProps {
  /** What the button does, in a word or two: its accessible name, and the words of its tooltip. */
  label: string;
  /** The icon. */
  children?: ReactNode | undefined;
  /** The side: `xs` 24px, `sm` 32px, `md` 40px, `lg` 44px. Default `"md"`. */
  size?: Size | undefined;
  /** The corners of a square follow `--radius`. Default `"circle"`. */
  shape?: Shape | undefined;
  /**
   * Whether the label shows in a tooltip. A string shows other words than the label, which screen
   * readers then read as the button's description. Default `true`.
   */
  tooltip?: boolean | string | undefined;
  /** The side the tooltip shows on. Default `"top"`. */
  tooltipSide?: TooltipContentProps["side"] | undefined;
  /** Whether a press hides the tooltip. Default `true`. */
  tooltipCloseOnPress?: boolean | undefined;
  /**
   * The keys that do the same, such as `"mod+k"`. They are shown in the tooltip and told to screen
   * readers. Listening for them is your part.
   */
  shortcut?: string | undefined;
  /**
   * A count at the corner, or `true` for a dot. A count of 0 or less shows nothing, and at the size
   * `xs` a count is a dot.
   */
  badge?: number | true | undefined;
  /** The highest count that is written out: from the next one on it says `99+`. Default `99`. */
  badgeMax?: number | undefined;
  /**
   * What the badge says to screen readers, from the whole count, or from `true` for a dot. Default
   * `"3 new"`, and `"New"` for a dot.
   */
  badgeLabel?: ((count: number | true) => string) | undefined;
}

export interface IconButtonOwnProps extends SharedProps {
  /** How much the button stands out. Default `"ghost"`. */
  variant?: "default" | "secondary" | "outline" | "ghost" | "destructive" | undefined;
  /**
   * Shows a spinner in the icon's place and blocks clicks, while focus and the name stay. Default
   * `false`.
   */
  loading?: boolean | undefined;
}

export type IconButtonProps = Omit<ButtonProps, keyof IconButtonOwnProps | "aria-label"> &
  IconButtonOwnProps;

export interface IconToggleOwnProps extends SharedProps {
  /** `"outline"` has a line around it before it is pressed too. Default `"ghost"`. */
  variant?: "ghost" | "outline" | undefined;
}

export type IconToggleProps<Value extends string = string> = Omit<
  ToggleProps<Value>,
  keyof IconToggleOwnProps | "aria-label"
> &
  IconToggleOwnProps;

const buttonSizes = { xs: "icon-xs", sm: "icon-sm", md: "icon", lg: "icon-lg" } as const;
/** A Toggle has no size of 24px: the classes below make one of its smallest. */
const toggleSizes = { xs: "icon-sm", sm: "icon-sm", md: "icon", lg: "icon-lg" } as const;
const smallToggle = "size-6 min-w-6 [&_svg:not([class*='size-'])]:size-3.5";

/** A full --radius would make a circle of the smallest. */
const squareCorners = {
  xs: "rounded-[calc(var(--radius)*0.375)]",
  sm: "rounded-[calc(var(--radius)*0.5)]",
  md: "rounded-[calc(var(--radius)*0.625)]",
  lg: "rounded-[calc(var(--radius)*0.75)]",
};

/**
 * The badge lies within the button's box, so that a box that scrolls doesn't cut it off or grow by it. On
 * a filled button it has the page's colours, or it would be lost on the fill.
 */
const badgeClasses = {
  base: [
    "pointer-events-none absolute rounded-full bg-primary ring-2 ring-background [print-color-adjust:exact]",
    "group-data-[variant=default]/icon-button:bg-background group-data-[variant=default]/icon-button:text-foreground group-data-[variant=default]/icon-button:ring-primary",
    "group-data-[variant=destructive]/icon-button:bg-background group-data-[variant=destructive]/icon-button:text-foreground group-data-[variant=destructive]/icon-button:ring-destructive",
  ].join(" "),
  // In forced colours it is all border: the one thing that a filled button and a pressed toggle, which
  // both take the fills off what is in them, leave in the colour of the text.
  forcedDot: "forced-colors:border-4",
  dot: {
    xs: "end-0.5 top-0.5 size-1.5",
    sm: "end-1.5 top-1.5 size-2",
    md: "end-2 top-2 size-2",
    lg: "end-2.5 top-2.5 size-2",
  },
  // The number is drawn by CSS. As text in the button it would be words on it that its name leaves out,
  // which people who press buttons by saying their name trip over.
  written:
    "flex items-center justify-center font-semibold text-primary-foreground leading-none tabular-nums before:content-[attr(data-count)] before:[direction:ltr] forced-colors:border",
  count: {
    xs: "",
    sm: "end-0 top-0 h-3.5 min-w-3.5 px-0.5 text-[0.625rem]",
    md: "end-0 top-0 h-4 min-w-4 px-1 text-[0.625rem]",
    lg: "end-0 top-0 h-[1.125rem] min-w-[1.125rem] px-1 text-[0.6875rem]",
  },
};

const defaultBadgeLabel = (count: number | true) => (count === true ? "New" : `${count} new`);

/** What a badge draws. Nothing for 0, a number below it and NaN, which a sum that isn't there yet gives. */
function shownBadge(badge: number | true | undefined): number | true | undefined {
  return badge === true || (badge !== undefined && badge >= 1) ? badge : undefined;
}

const sharedClasses = (size: Size, shape: Shape, badge: IconButtonOwnProps["badge"]) =>
  cn(
    "group/icon-button",
    shape === "circle" ? "rounded-full" : squareCorners[size],
    // It holds the badge. Only then, because it also draws the button over a sticky header.
    shownBadge(badge) && "relative",
  );

interface WithTooltipProps extends SharedProps {
  /** The button, without its name and its icon. */
  control: ReactElement;
  /** Set when a tooltip would be in the way, or could never be reached. */
  quiet: boolean;
  /** What describes the button besides. */
  describedBy: string | undefined;
  id: string | undefined;
}

/** Whether a menu, a dialog or another popup of the button's own is open. */
const isExpanded = (expanded: ButtonProps["aria-expanded"]) =>
  expanded === true || expanded === "true";

/** Names the button, puts the tooltip round it and the badge into it. */
const WithTooltip = forwardRef<HTMLButtonElement, WithTooltipProps>(function WithTooltip(
  {
    control,
    quiet,
    describedBy,
    id,
    label,
    children,
    size = "md",
    tooltip = true,
    tooltipSide,
    tooltipCloseOnPress = true,
    shortcut,
    badge,
    badgeMax = 99,
    badgeLabel = defaultBadgeLabel,
  },
  ref,
) {
  const ownId = useId();
  const count = shownBadge(badge);
  const dot = count === true || size === "xs";
  // Screen readers don't read a tooltip, so what only the tooltip says is told as a description.
  const hint = typeof tooltip === "string" && tooltip !== label ? tooltip : undefined;
  const described = [describedBy, hint && `${ownId}-hint`, count && `${ownId}-badge`];

  return (
    <Tooltip disabled={!tooltip || quiet}>
      <TooltipTrigger
        ref={ref}
        // The tooltip knows its trigger by the id, so it has to hear of the caller's.
        id={id}
        closeOnClick={tooltipCloseOnPress}
        render={cloneElement(
          control,
          {
            "aria-label": label,
            "aria-describedby": described.filter(Boolean).join(" ") || undefined,
            "aria-keyshortcuts": shortcut && hotkeyAria(shortcut),
          } as Partial<ButtonProps>,
          children,
          count && (
            <span
              aria-hidden="true"
              data-slot="icon-button-badge"
              data-count={dot ? undefined : count > badgeMax ? `${badgeMax}+` : Math.floor(count)}
              className={cn(
                badgeClasses.base,
                dot
                  ? [badgeClasses.dot[size], badgeClasses.forcedDot]
                  : [badgeClasses.written, badgeClasses.count[size]],
              )}
            />
          ),
          hint && (
            <span hidden id={`${ownId}-hint`}>
              {hint}
            </span>
          ),
          count && (
            <span hidden id={`${ownId}-badge`}>
              {badgeLabel(count)}
            </span>
          ),
        )}
      />
      <TooltipContent side={tooltipSide}>
        {typeof tooltip === "string" ? tooltip : label}
        {/* Only the browser draws a tooltip, so the keys are those of the reader's own computer. */}
        {shortcut && (
          <TooltipShortcut>{hotkeyParts(shortcut).join(isApple() ? "" : " ")}</TooltipShortcut>
        )}
      </TooltipContent>
    </Tooltip>
  );
});

/** Whether `render` is a link: a plain one, or a router's, which has its address in `href` or `to`. */
function isLink(render: IconButtonProps["render"]): render is ReactElement {
  if (!isValidElement<Record<string, unknown>>(render)) return false;
  return render.type === "a" || "href" in render.props || "to" in render.props;
}

/** A link that looks like the button. It stays a link: a Button would give it the role of a button. */
const IconLink = forwardRef<HTMLElement, PartProps<"a">>(function IconLink(props, ref) {
  return usePart("a", "icon-button", "", props, ref);
});

/**
 * A button with only an icon. Its `label` names it and shows in a tooltip. With `render={<a href="…" />}`
 * it is a link that looks the same.
 */
export const IconButton = forwardRef<HTMLElement, IconButtonProps>(function IconButton(
  {
    label,
    children,
    variant = "ghost",
    size = "md",
    shape = "circle",
    tooltip,
    tooltipSide,
    tooltipCloseOnPress,
    shortcut,
    badge,
    badgeMax,
    badgeLabel,
    loading = false,
    disabled,
    focusableWhenDisabled,
    nativeButton,
    className,
    render,
    id,
    "aria-describedby": describedBy,
    ...props
  },
  ref,
) {
  const own = { "data-slot": "icon-button", "data-variant": variant, "data-size": size };
  const classes = sharedClasses(size, shape, badge);
  const link = isLink(render);
  let control: ReactElement;
  if (link) {
    const merged = mergeClassName(
      [buttonVariants({ variant, size: buttonSizes[size] }), classes],
      className,
    );
    control = (
      <IconLink
        {...own}
        {...(props as PartProps<"a">)}
        render={render}
        className={typeof merged === "function" ? merged({ disabled: false }) : merged}
      />
    );
  } else {
    control = (
      <Button
        {...own}
        variant={variant}
        size={buttonSizes[size]}
        loading={loading}
        disabled={disabled}
        focusableWhenDisabled={focusableWhenDisabled}
        nativeButton={nativeButton}
        render={render}
        className={mergeClassName(classes, className)}
        {...props}
      />
    );
  }
  return (
    <WithTooltip
      ref={ref as ForwardedRef<HTMLButtonElement>}
      control={control}
      // A link can't be disabled, so its tooltip can always be reached.
      quiet={
        isExpanded(props["aria-expanded"]) || Boolean(disabled && !focusableWhenDisabled && !link)
      }
      describedBy={describedBy}
      {...{ id, label, size, tooltip, tooltipSide, tooltipCloseOnPress }}
      {...{ shortcut, badge, badgeMax, badgeLabel }}
    >
      {children}
    </WithTooltip>
  );
});

/**
 * A button with only an icon that stays pressed. Its `label` stays the same in both states: "Mute", and
 * not "Unmute", because the state is said besides.
 */
export const IconToggle = forwardRef<HTMLButtonElement, IconToggleProps>(function IconToggle(
  {
    label,
    children,
    variant: ownVariant,
    size: ownSize,
    shape = "circle",
    tooltip,
    tooltipSide,
    tooltipCloseOnPress,
    shortcut,
    badge,
    badgeMax,
    badgeLabel,
    className,
    id,
    "aria-describedby": describedBy,
    ...props
  },
  ref,
) {
  const group = useContext(ToggleStyleContext);
  const variant = ownVariant ?? (group.variant === "outline" ? "outline" : "ghost");
  const size = ownSize ?? (/sm$|lg$/.exec(group.size ?? "")?.[0] as Size | undefined) ?? "md";
  return (
    <WithTooltip
      ref={ref}
      control={
        <Toggle
          data-slot="icon-toggle"
          data-variant={variant}
          data-size={size}
          variant={variant === "ghost" ? "default" : variant}
          size={toggleSizes[size]}
          className={mergeClassName(
            [size === "xs" ? smallToggle : "", sharedClasses(size, shape, badge)],
            className,
          )}
          {...props}
        />
      }
      quiet={isExpanded(props["aria-expanded"]) || Boolean(props.disabled)}
      describedBy={describedBy}
      {...{ id, label, size, tooltip, tooltipSide, tooltipCloseOnPress }}
      {...{ shortcut, badge, badgeMax, badgeLabel }}
    >
      {children}
    </WithTooltip>
  );
  // forwardRef drops the type parameter, which checks `value` against the group's values.
}) as <Value extends string = string>(
  props: IconToggleProps<Value> & RefAttributes<HTMLButtonElement>,
) => ReactElement;
