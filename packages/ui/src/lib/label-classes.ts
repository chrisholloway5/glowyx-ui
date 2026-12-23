/** The look every label shares: Label, and the label parts of Field, Select, Slider and Progress. */
export const labelClasses = [
  "inline-flex items-center gap-2 font-medium text-foreground text-sm leading-snug select-none",
  "has-disabled:cursor-not-allowed has-disabled:opacity-50",
  "has-data-disabled:cursor-not-allowed has-data-disabled:opacity-50",
  // The label dims a disabled control inside it, so the control does not dim itself again.
  "[&_[data-slot][data-disabled]]:opacity-100",
].join(" ");
