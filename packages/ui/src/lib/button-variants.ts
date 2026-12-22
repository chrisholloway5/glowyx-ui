import { cva } from "class-variance-authority";

/**
 * Button classes for any element, such as a link that should look like a button.
 * Kept free of "use client" so server components can call it.
 */
export const buttonVariants = cva(
  [
    "inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap",
    // Pill at the default radius; follows --radius down to square at 0.
    "rounded-[calc(var(--radius)*4)] font-medium text-sm",
    "outline-hidden transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
    "focus-visible:ring-[3px] focus-visible:ring-ring/50",
    "data-disabled:cursor-not-allowed data-disabled:not-aria-busy:opacity-50 aria-busy:cursor-progress",
    "[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        outline: "border border-input bg-background text-foreground hover:bg-muted",
        ghost: "text-foreground hover:bg-muted",
        destructive:
          "bg-destructive text-destructive-foreground shadow-xs hover:bg-destructive/90 focus-visible:ring-destructive/40",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-8 gap-1.5 px-3.5 text-[0.8125rem]",
        md: "h-10 px-5",
        lg: "h-11 px-6 text-base",
        icon: "size-10",
      },
    },
    defaultVariants: { variant: "default", size: "md" },
  },
);
