import { cn } from "cn";
import { Children, cloneElement, forwardRef, isValidElement, type ReactNode } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { Heading, type HeadingProps } from "./heading.js";
import { Text, type TextProps } from "./text.js";

export interface HeadingGroupOwnProps {
  /**
   * How large the heading and the lead look, with the space between them. One with a `size` of its own
   * keeps that. Default `"md"`.
   */
  size?: "sm" | "md" | "lg" | undefined;
  /** Default `"start"`. */
  align?: "start" | "center" | undefined;
  /** A HeadingEyebrow, a Heading and a HeadingLead. Each of them may be left out. */
  children?: ReactNode | undefined;
}

export type HeadingGroupProps = HeadingGroupOwnProps & PartProps<"hgroup">;

const headings = { sm: "title-lg", md: "title-xl", lg: "display-sm" } as const;
const leads = { sm: "body", md: "body-lg", lg: "lead" } as const;

/**
 * Only what has something above it has a space: close to the eyebrow, wider before the lead. A class of
 * the part's own wins. The `:not(br)` weighs just more than the margin of 0 that the stylesheet gives each part.
 */
const spaces = {
  sm: "[:where(&)>:not(br):where(:not([data-slot=heading],:first-child))]:mt-(--glowyx-heading-group-gap,--spacing(2)) [:where(&)>:not(br):where([data-slot=heading]:not(:first-child))]:mt-(--glowyx-heading-group-eyebrow-gap,--spacing(1))",
  md: "[:where(&)>:not(br):where(:not([data-slot=heading],:first-child))]:mt-(--glowyx-heading-group-gap,--spacing(3)) [:where(&)>:not(br):where([data-slot=heading]:not(:first-child))]:mt-(--glowyx-heading-group-eyebrow-gap,--spacing(2))",
  lg: "[:where(&)>:not(br):where(:not([data-slot=heading],:first-child))]:mt-(--glowyx-heading-group-gap,--spacing(4)) [:where(&)>:not(br):where([data-slot=heading]:not(:first-child))]:mt-(--glowyx-heading-group-eyebrow-gap,--spacing(3))",
};

/** The opening of a section: a small line, the heading, and an introduction. */
export const HeadingGroup = forwardRef<HTMLElement, HeadingGroupProps>(function HeadingGroup(
  { size = "md", align = "start", children, ...props },
  ref,
) {
  return usePart(
    "hgroup",
    "heading-group",
    cn("block min-w-0", spaces[size], align === "center" ? "text-center" : "text-start"),
    {
      ...props,
      // By their props and not by a context, which a server component couldn't give them.
      children: Children.map(children, (child) => {
        if (isValidElement<HeadingProps>(child) && child.type === Heading) {
          return child.props.size ? child : cloneElement(child, { size: headings[size] });
        }
        if (isValidElement<HeadingLeadProps>(child) && child.type === HeadingLead) {
          return child.props.size ? child : cloneElement(child, { size: leads[size] });
        }
        return child;
      }),
    },
    ref,
    { "data-size": size, "data-align": align },
  );
});

/** For a box that is narrower than the group. */
const middle = "[[data-slot=heading-group][data-align=center]>&]:mx-auto";

export interface HeadingEyebrowOwnProps {
  /** `line` has a short line before it, `pill` a thin edge around it. Default `"plain"`. */
  variant?: "plain" | "line" | "pill" | undefined;
  /** Default `"primary"`. */
  tone?: "primary" | "muted" | undefined;
  /** Stands before the words. It is decoration: screen readers leave it out. */
  icon?: ReactNode | undefined;
}

export type HeadingEyebrowProps = HeadingEyebrowOwnProps &
  Omit<TextProps, keyof HeadingEyebrowOwnProps | "size">;

const eyebrows = {
  plain: "",
  line: [
    "before:w-6 before:shrink-0 before:border-current before:border-t before:content-['']",
    // In the middle it has one on each side, or the words would stand beside it.
    "[[data-slot=heading-group][data-align=center]>&]:after:w-6 [[data-slot=heading-group][data-align=center]>&]:after:shrink-0 [[data-slot=heading-group][data-align=center]>&]:after:border-current [[data-slot=heading-group][data-align=center]>&]:after:border-t [[data-slot=heading-group][data-align=center]>&]:after:content-['']",
  ].join(" "),
  // Its corners are those of one line, also when the words need two.
  pill: "rounded-(--glowyx-heading-group-eyebrow-radius,--theme(--radius-2xl)) border border-border px-3 py-1 normal-case tracking-normal shadow-[0_0_1rem_-0.375rem_color-mix(in_oklab,--theme(--color-primary)_calc(100%_*_var(--glow-dark,0)),transparent)]",
};

/** The small line above a heading: what the section is about. A paragraph, and no heading itself. */
export const HeadingEyebrow = forwardRef<HTMLElement, HeadingEyebrowProps>(function HeadingEyebrow(
  { variant = "plain", tone = "primary", icon, className, children, ...props },
  ref,
) {
  return (
    <Text
      ref={ref}
      size="eyebrow"
      tone={tone}
      data-slot="heading-eyebrow"
      data-variant={variant}
      className={cn(
        "flex w-fit max-w-full items-center gap-2",
        middle,
        eyebrows[variant],
        className,
      )}
      {...props}
    >
      {icon && (
        <span
          aria-hidden="true"
          data-slot="heading-eyebrow-icon"
          className="flex shrink-0 [&_svg:not([class*='size-'])]:size-[1.25em]"
        >
          {icon}
        </span>
      )}
      {/* One box, or each word in <b> would be a column of its own. */}
      <span data-slot="heading-eyebrow-text" className="min-w-0">
        {children}
      </span>
    </Text>
  );
});

export type HeadingLeadProps = TextProps;

/** The introduction below a heading. Its lines hold at most 60 characters. */
export const HeadingLead = forwardRef<HTMLElement, HeadingLeadProps>(function HeadingLead(
  { size = "lead", tone = "muted", measure = 60, className, ...props },
  ref,
) {
  return (
    <Text
      ref={ref}
      size={size}
      tone={tone}
      measure={measure}
      data-slot="heading-lead"
      className={cn(middle, className)}
      {...props}
    />
  );
});
