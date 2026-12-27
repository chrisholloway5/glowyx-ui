import { cva } from "class-variance-authority";

const middleSize =
  "h-(--glowyx-button-height-md,var(--glowyx-control-md,--spacing(10))) gap-(--glowyx-button-gap,var(--glowyx-control-gap-md,--spacing(2))) px-(--glowyx-button-pad-md,var(--glowyx-control-pad-md,--spacing(5))) text-(length:--glowyx-button-text-md,var(--glowyx-control-text-md,--theme(--text-sm)))/[var(--tw-leading,--theme(--text-sm--line-height))] [&_svg:not([class*='size-'])]:size-(--glowyx-button-icon,var(--glowyx-icon-md,--spacing(4)))";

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
    "[:where(&:has(.sr-only))]:relative inline-flex shrink-0 cursor-(--glowyx-cursor-action,pointer) select-none items-center justify-center whitespace-nowrap",
    // A no-op under Tailwind's preflight; keeps a plain <a> in step with <Button> without it.
    "box-border no-underline",
    // Pill at the default radius; follows --radius down to square at 0.
    "rounded-(--glowyx-button-radius,var(--glowyx-radius-control,calc(var(--radius)*4))) font-(number:--glowyx-button-weight,--theme(--font-weight-medium))",
    "focus-visible:outline-hidden transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
    // The ring colour is set per variant, so the raw class string never carries two. The offset
    // keeps the ring clear of a fill of nearly its colour.
    "focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
    // disabled: is for a disabled fieldset, which sets no data-disabled on the buttons in it.
    "disabled:not-aria-busy:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:not-aria-busy:opacity-50",
    "data-disabled:not-aria-busy:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:not-aria-busy:opacity-50 aria-busy:cursor-progress",
    // In forced colours grey says disabled, and half of it could not be read.
    "forced-colors:disabled:not-aria-busy:border-[GrayText] forced-colors:disabled:not-aria-busy:text-[GrayText] forced-colors:disabled:not-aria-busy:opacity-100",
    "forced-colors:data-disabled:not-aria-busy:border-[GrayText] forced-colors:data-disabled:not-aria-busy:text-[GrayText] forced-colors:data-disabled:not-aria-busy:opacity-100",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        default: [
          // A theme, a brand preset or the contrast mode may say the colour under the pointer. Where
          // none does, the fill fades a little, which costs a label of 5:1 its 4.5.
          "bg-(--button-pressed,--theme(--color-primary)) text-primary-foreground shadow-xs [:where(&:not(:disabled,[data-disabled]))]:hover:bg-(--button-pressed,var(--primary-hover,color-mix(in_oklab,--theme(--color-primary)_90%,transparent))) focus-visible:ring-ring",
          // On a fill as dark as the text the layer of a press shows nothing. A theme may say another fill for
          // it, and only then this has a value: without one it is as if it weren't there.
          "[:where(&:not(:disabled,[data-disabled]))]:active:[--button-pressed:var(--primary-active)]",
          press.strong,
          forcedEdge,
        ],
        secondary: [
          "bg-secondary text-secondary-foreground [:where(&:not(:disabled,[data-disabled]))]:hover:bg-[color-mix(in_oklab,--theme(--color-secondary)_93%,--theme(--color-foreground))] focus-visible:ring-ring",
          press.soft,
          forcedEdge,
        ],
        outline: [
          "border-(length:--glowyx-button-line,var(--glowyx-line,1px)) border-input bg-background text-foreground [:where(&:not(:disabled,[data-disabled]))]:hover:forced-colors:border-[Highlight] [:where(&:not(:disabled,[data-disabled]))]:hover:bg-muted focus-visible:ring-ring",
          press.soft,
        ],
        ghost: [
          "text-foreground [:where(&:not(:disabled,[data-disabled]))]:hover:bg-muted focus-visible:ring-ring",
          press.soft,
        ],
        destructive: [
          "bg-(--glowyx-button-danger-fill,--theme(--color-destructive)) text-(color:--glowyx-button-danger-text,--theme(--color-destructive-foreground)) shadow-xs [:where(&)]:[--tw-inset-ring-shadow:var(--glowyx-button-danger-line,0_0_#0000)] [:where(&:not(:disabled,[data-disabled]))]:hover:bg-(--glowyx-button-danger-fill,var(--destructive-hover,--theme(--color-destructive)))/90 focus-visible:ring-destructive",
          press.strong,
          forcedEdge,
        ],
        link: "text-primary underline-offset-4 [:where(&:not(:disabled,[data-disabled]))]:hover:underline focus-visible:ring-ring",
      },
      size: {
        sm: "h-(--glowyx-button-height-sm,var(--glowyx-control-sm,--spacing(8))) gap-(--glowyx-button-gap,var(--glowyx-control-gap-sm,--spacing(1.5))) px-(--glowyx-button-pad-sm,var(--glowyx-control-pad-sm,--spacing(3.5))) text-(length:--glowyx-button-text-sm,var(--glowyx-control-text-sm,0.8125rem)) [&_svg:not([class*='size-'])]:size-(--glowyx-button-icon,var(--glowyx-icon-md,--spacing(4)))",
        md: middleSize,
        // shadcn/ui's name for its middle size, which its own components pass to Button.
        default: middleSize,
        lg: "h-(--glowyx-button-height-lg,var(--glowyx-control-lg,--spacing(11))) gap-(--glowyx-button-gap,var(--glowyx-control-gap-lg,--spacing(2))) px-(--glowyx-button-pad-lg,var(--glowyx-control-pad-lg,--spacing(6))) text-(length:--glowyx-button-text-lg,var(--glowyx-control-text-lg,--theme(--text-base)))/[var(--tw-leading,--theme(--text-base--line-height))] [&_svg:not([class*='size-'])]:size-(--glowyx-button-icon,var(--glowyx-icon-md,--spacing(4)))",
        "icon-xs":
          "size-(--glowyx-button-height-xs,var(--glowyx-control-xs,--spacing(6))) gap-(--glowyx-button-gap,var(--glowyx-control-gap-xs,--spacing(1))) text-(length:--glowyx-control-text-xs,--theme(--text-xs))/[var(--tw-leading,--theme(--text-xs--line-height))] [&_svg:not([class*='size-'])]:size-(--glowyx-button-icon,var(--glowyx-icon-sm,--spacing(3.5)))",
        "icon-sm":
          "size-(--glowyx-button-height-sm,var(--glowyx-control-sm,--spacing(8))) gap-(--glowyx-button-gap,var(--glowyx-control-gap-sm,--spacing(1.5))) text-(length:--glowyx-button-text-sm,var(--glowyx-control-text-sm,0.8125rem)) [&_svg:not([class*='size-'])]:size-(--glowyx-button-icon,var(--glowyx-icon-md,--spacing(4)))",
        icon: "size-(--glowyx-button-height-md,var(--glowyx-control-md,--spacing(10))) gap-(--glowyx-button-gap,var(--glowyx-control-gap-md,--spacing(2))) text-(length:--glowyx-button-text-md,var(--glowyx-control-text-md,--theme(--text-sm)))/[var(--tw-leading,--theme(--text-sm--line-height))] [&_svg:not([class*='size-'])]:size-(--glowyx-button-icon,var(--glowyx-icon-md,--spacing(4)))",
        "icon-lg":
          "size-(--glowyx-button-height-lg,var(--glowyx-control-lg,--spacing(11))) gap-(--glowyx-button-gap,var(--glowyx-control-gap-lg,--spacing(2))) text-(length:--glowyx-button-text-lg,var(--glowyx-control-text-lg,--theme(--text-base)))/[var(--tw-leading,--theme(--text-base--line-height))] [&_svg:not([class*='size-'])]:size-(--glowyx-button-icon,var(--glowyx-icon-md,--spacing(4)))",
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
