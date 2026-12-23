import { cva } from "class-variance-authority";

const middleSize = "h-10 gap-2 px-5 text-sm";

/**
 * Forced colours paint every fill away, and a filled button would look like plain text. A line
 * drawn inside it takes no room, where a border would.
 */
const forcedEdge =
  "forced-colors:[:where(&)]:relative forced-colors:before:absolute forced-colors:before:inset-0 forced-colors:before:rounded-[inherit] forced-colors:before:border";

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
    "data-disabled:cursor-not-allowed data-disabled:not-aria-busy:opacity-50 aria-busy:cursor-progress",
    // In forced colours grey says disabled, and half of it could not be read.
    "forced-colors:data-disabled:not-aria-busy:border-[GrayText] forced-colors:data-disabled:not-aria-busy:text-[GrayText] forced-colors:data-disabled:not-aria-busy:opacity-100",
    "[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  {
    variants: {
      // A press mixes in the text colour: a fill that fades towards the page loses its label's contrast.
      variant: {
        default: [
          "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90 active:bg-[color-mix(in_oklab,var(--primary)_85%,var(--foreground))] focus-visible:ring-ring",
          forcedEdge,
        ],
        secondary: [
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklab,var(--secondary)_93%,var(--foreground))] active:bg-[color-mix(in_oklab,var(--secondary)_86%,var(--foreground))] focus-visible:ring-ring",
          forcedEdge,
        ],
        outline:
          "border border-input bg-background text-foreground hover:bg-muted active:bg-[color-mix(in_oklab,var(--muted)_90%,var(--foreground))] focus-visible:ring-ring",
        ghost:
          "text-foreground hover:bg-muted active:bg-[color-mix(in_oklab,var(--muted)_90%,var(--foreground))] focus-visible:ring-ring",
        destructive: [
          "bg-destructive text-destructive-foreground shadow-xs hover:bg-destructive/90 active:bg-[color-mix(in_oklab,var(--destructive)_85%,var(--foreground))] focus-visible:ring-destructive",
          forcedEdge,
        ],
        link: "text-primary underline-offset-4 hover:underline active:underline focus-visible:ring-ring",
      },
      size: {
        sm: "h-8 gap-1.5 px-3.5 text-[0.8125rem]",
        md: middleSize,
        // shadcn/ui's name for its middle size, which its own components pass to Button.
        default: middleSize,
        lg: "h-11 gap-2 px-6 text-base",
        "icon-xs": "size-6 gap-1 text-xs",
        "icon-sm": "size-8 gap-1.5 text-[0.8125rem]",
        icon: "size-10 gap-2 text-sm",
        "icon-lg": "size-11 gap-2 text-base",
      },
    },
    defaultVariants: { variant: "default", size: "md" },
  },
);
