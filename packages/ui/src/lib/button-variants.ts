import { cva } from "class-variance-authority";

const middleSize = "h-10 gap-2 px-5 text-sm [&_svg:not([class*='size-'])]:size-4";

/**
 * Forced colours paint every fill away, and a filled button would look like plain text. A line
 * drawn inside it takes no room, where a border would. Browsers light up a real border under the
 * pointer, so this one does the same.
 */
const forcedEdge =
  "[:where(&:not(:disabled,[data-disabled]))]:hover:forced-colors:before:border-[Highlight] forced-colors:[:where(&)]:relative forced-colors:before:absolute forced-colors:before:inset-0 forced-colors:before:rounded-[inherit] forced-colors:before:border";

/**
 * A press lays the page's text colour thinly over whatever fill is there, the caller's or a gradient
 * included. Fading the fill towards the page instead would cost the label its contrast.
 *
 * `[:where(&:not(:disabled,[data-disabled]))]:` keeps a button that is out of use still, in a
 * disabled fieldset too, and adds no specificity, so the caller's own hover: and active: win.
 * `--theme()` reads the theme's colours: the variables behind them can hold bare HSL channels.
 */
const press = {
  strong:
    "[:where(&:not(:disabled,[data-disabled]))]:active:inset-shadow-[0_0_0_999px_--theme(--color-foreground/20%)]",
  soft: "[:where(&:not(:disabled,[data-disabled]))]:active:inset-shadow-[0_0_0_999px_--theme(--color-foreground/10%)]",
  // For an icon in the brand colour over its hover fill, which a stronger one would bring too close.
  faint:
    "[:where(&:not(:disabled,[data-disabled]))]:active:inset-shadow-[0_0_0_999px_--theme(--color-foreground/8%)]",
};

/**
 * Button classes for any element, such as a link that should look like a button.
 * Kept free of "use client" so server components can call it.
 */
export const buttonVariants = cva(
  [
    // Not a utility: it marks the element as ours, as data-slot marks a part, so that styles.css can
    // keep its utilities to our own elements. A link styled with these classes has no data-slot.
    "glowyx",
    // relative holds hidden text, or it would escape a scrolling container. Only then, because it
    // also draws the button over a sticky header. In :where() it loses to the caller's sr-only.
    "[:where(&:has(.sr-only))]:relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center whitespace-nowrap",
    // A no-op under Tailwind's preflight; keeps a plain <a> in step with <Button> without it.
    "box-border no-underline",
    // Pill at the default radius; follows --radius down to square at 0.
    "rounded-[calc(var(--radius)*4)] font-medium",
    "focus-visible:outline-hidden transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
    // The ring colour is set per variant, so the raw class string never carries two. The offset
    // keeps the ring clear of a fill of nearly its colour.
    "focus-visible:ring-[3px] focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    // disabled: is for a disabled fieldset, which sets no data-disabled on the buttons in it.
    "disabled:not-aria-busy:cursor-not-allowed disabled:not-aria-busy:opacity-50",
    "data-disabled:not-aria-busy:cursor-not-allowed data-disabled:not-aria-busy:opacity-50 aria-busy:cursor-progress",
    // In forced colours grey says disabled, and half of it could not be read.
    "forced-colors:disabled:not-aria-busy:border-[GrayText] forced-colors:disabled:not-aria-busy:text-[GrayText] forced-colors:disabled:not-aria-busy:opacity-100",
    "forced-colors:data-disabled:not-aria-busy:border-[GrayText] forced-colors:data-disabled:not-aria-busy:text-[GrayText] forced-colors:data-disabled:not-aria-busy:opacity-100",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        default: [
          "bg-primary text-primary-foreground shadow-xs [:where(&:not(:disabled,[data-disabled]))]:hover:bg-primary/90 focus-visible:ring-ring",
          press.strong,
          forcedEdge,
        ],
        secondary: [
          "bg-secondary text-secondary-foreground [:where(&:not(:disabled,[data-disabled]))]:hover:bg-[color-mix(in_oklab,--theme(--color-secondary)_93%,--theme(--color-foreground))] focus-visible:ring-ring",
          press.soft,
          forcedEdge,
        ],
        outline: [
          "border border-input bg-background text-foreground [:where(&:not(:disabled,[data-disabled]))]:hover:forced-colors:border-[Highlight] [:where(&:not(:disabled,[data-disabled]))]:hover:bg-muted focus-visible:ring-ring",
          press.soft,
        ],
        ghost: [
          "text-foreground [:where(&:not(:disabled,[data-disabled]))]:hover:bg-muted focus-visible:ring-ring",
          press.soft,
        ],
        destructive: [
          "bg-destructive text-destructive-foreground shadow-xs [:where(&:not(:disabled,[data-disabled]))]:hover:bg-destructive/90 focus-visible:ring-destructive",
          press.strong,
          forcedEdge,
        ],
        link: "text-primary underline-offset-4 [:where(&:not(:disabled,[data-disabled]))]:hover:underline focus-visible:ring-ring",
      },
      size: {
        sm: "h-8 gap-1.5 px-3.5 text-[0.8125rem] [&_svg:not([class*='size-'])]:size-4",
        md: middleSize,
        // shadcn/ui's name for its middle size, which its own components pass to Button.
        default: middleSize,
        lg: "h-11 gap-2 px-6 text-base [&_svg:not([class*='size-'])]:size-4",
        "icon-xs": "size-6 gap-1 text-xs [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-8 gap-1.5 text-[0.8125rem] [&_svg:not([class*='size-'])]:size-4",
        icon: "size-10 gap-2 text-sm [&_svg:not([class*='size-'])]:size-4",
        "icon-lg": "size-11 gap-2 text-base [&_svg:not([class*='size-'])]:size-4",
      },
    },
    compoundVariants: [
      { variant: "link", size: ["sm", "md", "default", "lg"], class: press.soft },
      {
        // There is no text to underline under a pointer, so it takes a fill, a little under ghost's.
        variant: "link",
        size: ["icon-xs", "icon-sm", "icon", "icon-lg"],
        class: ["[:where(&:not(:disabled,[data-disabled]))]:hover:bg-muted/80", press.faint],
      },
    ],
    defaultVariants: { variant: "default", size: "md" },
  },
);
