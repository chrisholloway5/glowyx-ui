import { cn } from "cn";
import { Children, forwardRef, isValidElement, type ReactNode } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { cobalt, coral } from "../../lib/glow.js";
import { EmptyStateAnnouncer } from "./empty-state-announcer.js";

export interface EmptyStateOwnProps {
  /** `sm` for a menu, a panel or a small card, `lg` for a whole page. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /**
   * `plain` stands in something that has a frame, `card` is a card of its own, `dashed` has a dashed
   * line, for a place that waits to be filled. Default `"plain"`.
   */
  variant?: "plain" | "card" | "dashed" | undefined;
  /** `stacked` is centred, `inline` has the picture beside the text and is lower. Default `"stacked"`. */
  layout?: "stacked" | "inline" | undefined;
  /**
   * Has a screen reader read the title and the description when they appear, and once after each
   * change. For the result of a search or a filter, not for what is there when the page opens. Default
   * `false`.
   */
  live?: boolean | undefined;
}

export type EmptyStateProps = EmptyStateOwnProps & PartProps<"div">;

/*
 * The sizes are variables that the parts read. A part then has one class for each measure, which a
 * class of the caller's replaces.
 */
const sizes = {
  sm: "p-(--glowyx-empty-state-pad,--spacing(4)) [--glowyx-empty-state-media:2rem] [--glowyx-empty-state-icon:1rem] [--glowyx-empty-state-title:0.875rem] [--glowyx-empty-state-text:0.8125rem] [--glowyx-empty-state-gap:0.75rem]",
  md: "p-(--glowyx-empty-state-pad,--spacing(6)) [--glowyx-empty-state-media:3rem] [--glowyx-empty-state-icon:1.375rem] [--glowyx-empty-state-title:1rem] [--glowyx-empty-state-text:0.875rem] [--glowyx-empty-state-gap:1rem]",
  lg: "p-(--glowyx-empty-state-pad,--spacing(8)) [--glowyx-empty-state-media:4rem] [--glowyx-empty-state-icon:1.75rem] [--glowyx-empty-state-title:1.25rem] [--glowyx-empty-state-text:1rem] [--glowyx-empty-state-gap:1.25rem]",
};

/** The least height when it isn't given one. In a menu it is as high as its text. */
const heights = { sm: "", md: "min-h-48", lg: "min-h-80" };

const variants = {
  plain: "",
  card: "rounded-(--glowyx-radius-card,--theme(--radius-xl)) border-(length:--glowyx-line,1px) border-border bg-card text-card-foreground shadow-foreground/6 shadow-xs",
  dashed:
    "rounded-(--glowyx-empty-state-radius,--theme(--radius-lg)) border border-input border-dashed",
};

const layouts = {
  stacked: "flex flex-col items-center justify-center text-center",
  // The picture spans the rows of all that may stand beside it. A row without a part has no height.
  inline:
    "grid grid-cols-[auto_minmax(0,1fr)] content-center justify-items-start text-start *:col-start-2 [&>[data-slot=empty-state-media]]:col-start-1 [&>[data-slot=empty-state-media]]:row-span-4 [&>[data-slot=empty-state-media]]:self-start [&>[data-slot=empty-state-media]]:me-(--glowyx-empty-state-gap)",
};

/**
 * What stands where a list, a table or a page has nothing to show, and what to do about it. Every part
 * may be left out. It fills the width it has, and in a flex column the height too.
 */
export const EmptyState = forwardRef<HTMLElement, EmptyStateProps>(function EmptyState(
  { size = "md", variant = "plain", layout = "stacked", live = false, children, ...props },
  ref,
) {
  return usePart(
    "div",
    "empty-state",
    cn(
      "relative w-full min-w-0 grow",
      layouts[layout],
      sizes[size],
      layout === "stacked" && heights[size],
      variants[variant],
    ),
    {
      ...props,
      children: (
        <>
          {children}
          {live && <EmptyStateAnnouncer />}
        </>
      ),
    },
    ref,
    { "data-size": size, "data-variant": variant, "data-layout": layout },
  );
});

export interface EmptyStateMediaOwnProps {
  /**
   * `chip` puts an icon on a round grey surface, `glow` adds a still, soft light behind it, `bare`
   * leaves a picture as it is. Default `"chip"`.
   */
  variant?: "chip" | "glow" | "bare" | undefined;
}

export type EmptyStateMediaProps = EmptyStateMediaOwnProps & PartProps<"div">;

const chip =
  "size-(--glowyx-empty-state-media) rounded-full forced-colors:border [&>svg:not([class*='size-'])]:size-(--glowyx-empty-state-icon)";

const mediaVariants = {
  chip: `${chip} bg-muted text-muted-foreground`,
  // Two shadows, since a shadow takes no room and never makes a page scroll.
  glow: `${chip} border border-border bg-card text-foreground [box-shadow:var(--glowyx-empty-state-glow)]`,
  bare: "max-w-full",
};

const strength = "calc(38% + 12% * var(--glow-dark, 0))";
const glow = [
  `-0.5rem -0.25rem 1.75rem color-mix(in oklab, ${cobalt} ${strength}, transparent)`,
  `0.5rem 0.375rem 1.75rem color-mix(in oklab, ${coral} ${strength}, transparent)`,
].join(", ");

/** Whether something in it has a text of its own for screen readers. */
function saysSomething(node: ReactNode): boolean {
  return Children.toArray(node).some((child) => {
    if (!isValidElement<Record<string, unknown>>(child)) return false;
    const { alt, label, children } = child.props;
    return Boolean(
      alt || label || child.props["aria-label"] || saysSomething(children as ReactNode),
    );
  });
}

/**
 * An icon, a picture or a few Avatars. Screen readers pass over it, unless something in it has an `alt`
 * text, a `label` or an `aria-label`.
 */
export const EmptyStateMedia = forwardRef<HTMLElement, EmptyStateMediaProps>(
  function EmptyStateMedia({ variant = "chip", style, ...props }, ref) {
    return usePart(
      "div",
      "empty-state-media",
      cn("flex shrink-0 items-center justify-center", mediaVariants[variant]),
      {
        ...props,
        style: variant === "glow" ? { "--glowyx-empty-state-glow": glow, ...style } : style,
      } as PartProps<"div">,
      ref,
      {
        "data-variant": variant,
        "aria-hidden": saysSomething(props.children) ? undefined : true,
      },
    );
  },
);

/** A long word breaks, also in a table, whose columns are as wide as their longest word. */
const text = "min-w-0 max-w-[40ch] text-balance wrap-anywhere";
/** Under a picture there is more room than under another line of text. */
const underMedia =
  "[[data-layout=stacked]>[data-slot=empty-state-media]+&]:mt-(--glowyx-empty-state-gap)";

export type EmptyStateTitleProps = PartProps<"h3">;

/** What is missing, in a few words. An `h3`: give it another level with `render={<h2 />}`. */
export const EmptyStateTitle = forwardRef<HTMLElement, EmptyStateTitleProps>(
  function EmptyStateTitle(props, ref) {
    return usePart(
      "h3",
      "empty-state-title",
      cn(text, underMedia, "font-medium text-(length:--glowyx-empty-state-title) leading-snug"),
      props,
      ref,
    );
  },
);

export type EmptyStateDescriptionProps = PartProps<"p">;

/** Why it is empty, or what will stand here. */
export const EmptyStateDescription = forwardRef<HTMLElement, EmptyStateDescriptionProps>(
  function EmptyStateDescription(props, ref) {
    return usePart(
      "p",
      "empty-state-description",
      cn(
        text,
        underMedia,
        "[[data-slot=empty-state-title]+&]:mt-1 text-(length:--glowyx-empty-state-text) text-muted-foreground leading-normal",
        "[:where(&)_:where(a:not([data-slot],.glowyx))]:text-foreground [:where(&)_:where(a:not([data-slot],.glowyx))]:underline [:where(&)_:where(a:not([data-slot],.glowyx))]:underline-offset-4",
      ),
      props,
      ref,
    );
  },
);

export type EmptyStateActionsProps = PartProps<"div">;

/** What to do now: a Button, and perhaps a second one or a link. */
export const EmptyStateActions = forwardRef<HTMLElement, EmptyStateActionsProps>(
  function EmptyStateActions(props, ref) {
    return usePart(
      "div",
      "empty-state-actions",
      cn(
        "not-first:mt-(--glowyx-empty-state-gap) flex w-full max-w-full flex-wrap items-center gap-2 [[data-layout=stacked]>&]:justify-center",
        // Below 22.5rem of its own width each of several takes a whole line. A sum does it and not a
        // container query: a container has no width of its own, and would shut a popup around it.
        "[&>:not(:only-child)]:min-w-[clamp(0px,(22.5rem_-_100%)_*_999,100%)]",
      ),
      props,
      ref,
    );
  },
);
