import { type Status, statusClasses } from "./status-styles.js";

/** What a message is about: one of the statuses, or the brand's own colour. */
export type Tone = Status | "brand";

/** How much a surface stands out: tinted, a line around it, filled, or no box at all. */
export type ToneVariant = "soft" | "outline" | "solid" | "plain";

/*
 * Kept free of "use client" so any module can import it. Tailwind only writes the classes it finds
 * spelled out, so every tone is a literal.
 *
 * `--theme()` reads the theme's colours: the variables behind them can hold bare HSL channels.
 * `--glow-dark` is 0 in light mode and 1 in dark, where a tint has to be deeper to lift from the page.
 */

/**
 * The classes of a box in each look and tone: its fill, its line and its text colour. A solid one has
 * a clear line, which forced colours draw when they take the fill away.
 *
 * Text on a soft surface keeps the card's colour: a status colour on its own tint is hard to read.
 * Yellow has 1.6:1 on white, so where a line has to tell the tone it is a darker amber in light mode.
 */
export const toneSurfaces: Record<ToneVariant, Record<Tone, string>> = {
  soft: {
    default:
      "border border-border bg-[color-mix(in_oklab,--theme(--color-foreground)_calc(4%_+_2%_*_var(--glow-dark,0)),--theme(--color-card))] text-card-foreground",
    brand:
      "border border-primary/35 bg-[color-mix(in_oklab,--theme(--color-primary)_calc(10%_+_6%_*_var(--glow-dark,0)),--theme(--color-card))] text-card-foreground",
    info: "border border-info/35 bg-[color-mix(in_oklab,--theme(--color-info)_calc(10%_+_6%_*_var(--glow-dark,0)),--theme(--color-card))] text-card-foreground",
    success:
      "border border-success/35 bg-[color-mix(in_oklab,--theme(--color-success)_calc(10%_+_6%_*_var(--glow-dark,0)),--theme(--color-card))] text-card-foreground",
    // More of it than of the others in light mode: a tenth of yellow can't be told from white.
    warning:
      "border border-warning/60 bg-[color-mix(in_oklab,--theme(--color-warning)_calc(18%_-_4%_*_var(--glow-dark,0)),--theme(--color-card))] text-card-foreground",
    error:
      "border border-destructive/35 bg-[color-mix(in_oklab,--theme(--color-destructive)_calc(10%_+_6%_*_var(--glow-dark,0)),--theme(--color-card))] text-card-foreground",
  },
  outline: {
    default: "border border-input bg-card text-card-foreground",
    brand: "border border-primary bg-card text-card-foreground",
    info: "border border-info bg-card text-card-foreground",
    success: "border border-success bg-card text-card-foreground",
    warning:
      "border border-[color-mix(in_oklab,--theme(--color-warning)_calc(65%_+_35%_*_var(--glow-dark,0)),--theme(--color-warning-foreground))] bg-card text-card-foreground",
    error: "border border-destructive bg-card text-card-foreground",
  },
  solid: {
    default: "border border-transparent bg-foreground text-background [print-color-adjust:exact]",
    brand:
      "border border-transparent bg-primary text-primary-foreground [print-color-adjust:exact]",
    info: "border border-transparent bg-info text-info-foreground [print-color-adjust:exact]",
    success:
      "border border-transparent bg-success text-success-foreground [print-color-adjust:exact]",
    warning:
      "border border-transparent bg-warning text-warning-foreground [print-color-adjust:exact]",
    error:
      "border border-transparent bg-destructive text-destructive-foreground [print-color-adjust:exact]",
  },
  plain: {
    default: "border-s-3 border-input text-foreground",
    brand: "border-s-3 border-primary text-foreground",
    info: "border-s-3 border-info text-foreground",
    success: "border-s-3 border-success text-foreground",
    warning:
      "border-s-3 border-[color-mix(in_oklab,--theme(--color-warning)_calc(65%_+_35%_*_var(--glow-dark,0)),--theme(--color-warning-foreground))] text-foreground",
    error: "border-s-3 border-destructive text-foreground",
  },
};

/**
 * Sets `--glowyx-tone` to a colour that keeps 3:1 on the page and on a card, for what draws with one
 * colour: a ring, a bar, a dot.
 */
export const toneRing: Record<Tone, string> = {
  default: "[--glowyx-tone:--theme(--color-muted-foreground)]",
  brand: "[--glowyx-tone:--theme(--color-primary)]",
  info: "[--glowyx-tone:--theme(--color-info)]",
  success: "[--glowyx-tone:--theme(--color-success)]",
  warning:
    "[--glowyx-tone:color-mix(in_oklab,--theme(--color-warning)_calc(65%_+_35%_*_var(--glow-dark,0)),--theme(--color-warning-foreground))]",
  error: "[--glowyx-tone:--theme(--color-destructive)]",
};

/**
 * The colours of a filled chip in each tone, worn with `statusChip`. The default one is a tint of the
 * text colour, so that it shows on a soft surface too, which `muted` hardly does.
 */
export const toneChip: Record<Tone, string> = {
  ...statusClasses,
  default: "bg-foreground/10 text-foreground",
  brand: "bg-primary text-primary-foreground",
};

/** The chip on a solid surface of the same tone: its two colours the other way round. */
export const toneChipOnSolid: Record<Tone, string> = {
  default: "bg-background text-foreground",
  brand: "bg-primary-foreground text-primary",
  info: "bg-info-foreground text-info",
  success: "bg-success-foreground text-success",
  warning: "bg-warning-foreground text-warning",
  error: "bg-destructive-foreground text-destructive",
};

/**
 * For a solid surface: a Button inside it that has no fill of its own takes the surface's text colour
 * for its line, its label and its focus ring. Under a pointer it has a thin veil of that colour. A filled
 * Button keeps its own ring, which shows on every tone together with the offset inside it. Found by
 * Button's mark, since a trigger that renders a Button gives it a data-slot of its own.
 */
export const quietButtonsOnSolid = [
  "[&_.glowyx:is([data-variant=outline],[data-variant=ghost],[data-variant=link])]:[--ring:currentColor]",
  "[&_.glowyx:is([data-variant=outline],[data-variant=ghost],[data-variant=link])]:bg-transparent",
  "[&_.glowyx:is([data-variant=outline],[data-variant=ghost],[data-variant=link])]:text-inherit",
  "[&_.glowyx[data-variant=outline]]:border-current/70",
  "[&_.glowyx:is([data-variant=outline],[data-variant=ghost]):not(:disabled,[data-disabled])]:hover:bg-current/8",
].join(" ");
