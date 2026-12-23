/** The look every label shares: Label, and the label parts of Field, Select, Slider and Progress. */
export const labelClasses = [
  "inline-flex items-center gap-2 font-medium text-foreground text-sm leading-snug select-none",
  "has-disabled:cursor-not-allowed has-disabled:opacity-50",
  "has-data-disabled:cursor-not-allowed has-data-disabled:opacity-50",
  // Forced colours have a colour of their own for what is disabled, which a fade would weaken.
  "forced-colors:has-disabled:text-[GrayText] forced-colors:has-disabled:opacity-100",
  "forced-colors:has-data-disabled:text-[GrayText] forced-colors:has-data-disabled:opacity-100",
  "forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
  // The label dims a disabled control inside it, so the control does not dim itself again.
  "[&_[data-slot][data-disabled]]:opacity-100",
].join(" ");
