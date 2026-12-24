/**
 * The small box of a chosen value inside a field, with a button that removes it.
 * Kept free of "use client" so any module can import it.
 */

/** `default` is a quiet fill, `primary` a tint for a value that stands out from the rest. */
export type ChipTone = "default" | "primary";

export const chipClasses = {
  /**
   * The inside of a field that holds chips and perhaps an input, in place of `fieldClasses.height`
   * and `padding`. With one row of chips it is exactly as high as Input at the same size, and it
   * grows from there. `--chip-row-y` is what stands above and below them.
   */
  row: {
    sm: "flex min-h-(--glowyx-control-sm,--spacing(8)) flex-wrap items-center gap-x-1 gap-y-0.5 px-1 py-(--chip-row-y) [--chip-row-y:calc((var(--glowyx-control-sm,--spacing(8))_-_2px_-_--spacing(5.5))/2)]",
    md: "flex min-h-(--glowyx-control-md,--spacing(10)) flex-wrap items-center gap-x-1 gap-y-0.5 px-1.5 py-(--chip-row-y) [--chip-row-y:calc((var(--glowyx-control-md,--spacing(10))_-_2px_-_--spacing(6.5))/2)]",
    lg: "flex min-h-(--glowyx-control-lg,--spacing(11)) flex-wrap items-center gap-x-1.5 gap-y-0.5 px-1.5 py-(--chip-row-y) [--chip-row-y:calc((var(--glowyx-control-lg,--spacing(11))_-_2px_-_--spacing(7.5))/2)]",
  },
  /** The box. One that takes the focus itself, as Combobox's chips do, shows it. */
  chip: [
    // Without a button at its end, it has as much room there as at its start.
    "inline-flex min-w-0 max-w-full items-center gap-1 rounded-(--glowyx-field-trigger-chip-radius,--theme(--radius-sm)) border-(length:--glowyx-line,1px) ps-2 pe-2 has-[button]:pe-1",
    "focus-visible:border-ring focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:outline-hidden",
    "forced-colors:data-disabled:border-[GrayText] forced-colors:data-disabled:text-[GrayText]",
  ].join(" "),
  tone: {
    // --chip-bg comes from a soft field, whose own fill is muted.
    default: "border-border bg-(--chip-bg,var(--muted)) text-foreground",
    primary:
      "border-[color-mix(in_oklab,var(--primary)_35%,var(--background))] bg-[color-mix(in_oklab,var(--primary)_12%,var(--background))] text-foreground",
  } satisfies Record<ChipTone, string>,
  /** 22, 26 and 30px. */
  size: {
    sm: "h-5.5 text-xs/5",
    md: "h-6.5 text-[0.8125rem]/6",
    lg: "h-7.5 text-sm/7",
  },
  /** The text. A long one is cut, so say it in full in `title`. */
  label: "min-w-0 truncate",
  /**
   * The button, for a 12px icon. It draws 16px and takes a press on 24. Name it after its chip:
   * "Remove Berlin".
   */
  remove: [
    "relative inline-flex size-4 shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-full bg-transparent text-muted-foreground",
    "after:absolute after:-inset-1 after:content-['']",
    "hover:bg-foreground/12 hover:text-foreground",
    "focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
    "disabled:pointer-events-none forced-colors:disabled:text-[GrayText]",
    "[&_svg]:pointer-events-none [&_svg]:size-3 [&_svg]:shrink-0",
  ].join(" "),
  /**
   * A value that can't stay as it is. Add it after `tone`. Dashed, so it doesn't rest on colour
   * alone, and with the page's fill, because the red text is too weak on a soft field's chip.
   */
  invalid: "border-dashed border-destructive bg-background text-destructive",
};
