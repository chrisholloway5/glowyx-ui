/**
 * Classes the controls a person types or picks in share: Input, Textarea, Select's trigger, and the
 * frames of Combobox and Number Field.
 * Kept free of "use client" so any module can import it.
 */

/** The height, padding and text of a control. Its heights are Button's: 32, 40 and 44px. */
export type FieldSize = "sm" | "md" | "lg";

export const fieldClasses = {
  box: [
    "w-full min-w-0 rounded-(--glowyx-radius-field,--theme(--radius-md)) border-(length:--glowyx-line,1px) border-input text-foreground shadow-xs",
    // A state changes the variable, not the class, so that any `bg-*` in className still wins.
    "bg-(--field-bg) [--field-bg:var(--background)]",
    "transition-[color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
  ].join(" "),
  height: {
    sm: "h-(--glowyx-control-sm,--spacing(8))",
    md: "h-(--glowyx-control-md,--spacing(10))",
    lg: "h-(--glowyx-control-lg,--spacing(11))",
  },
  padding: {
    sm: "px-(--glowyx-pad-field-sm,--spacing(2.5))",
    md: "px-(--glowyx-pad-field-md,--spacing(3))",
    lg: "px-(--glowyx-pad-field-lg,--spacing(4))",
  },
  // iOS zooms into a field whose text is under 16px, so a small screen and a finger both get 16px.
  // Those change variables, so that any `text-*` size in className wins on every screen.
  text: {
    sm: "text-(length:--field-text)/normal [--field-text:1rem] sm:[--field-text:var(--glowyx-control-text-sm,0.8125rem)] pointer-coarse:[--field-text:1rem]",
    md: [
      "text-(length:--field-text)/(--field-leading)",
      "[--field-text:1rem] sm:[--field-text:var(--glowyx-control-text-md,0.875rem)] pointer-coarse:[--field-text:1rem]",
      "[--field-leading:1.5rem] sm:[--field-leading:1.25rem] pointer-coarse:[--field-leading:1.5rem]",
    ].join(" "),
    lg: "text-(length:--field-text)/[var(--tw-leading,--theme(--text-base--line-height))] [--field-text:--theme(--text-base)] sm:[--field-text:var(--glowyx-control-text-lg,--theme(--text-base))] pointer-coarse:[--field-text:--theme(--text-base)]",
  },
  typing:
    "placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground",
  /** The states of a box that takes the focus itself. */
  states: [
    "focus-visible:border-ring focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:outline-hidden",
    "aria-invalid:border-destructive aria-invalid:ring-(length:--glowyx-ring-width,3px) aria-invalid:ring-destructive/25",
    "data-invalid:border-destructive data-invalid:ring-(length:--glowyx-ring-width,3px) data-invalid:ring-destructive/25",
    // Focused while invalid: the ring turns full-strength red, so focus still shows.
    "aria-invalid:focus-visible:ring-destructive data-invalid:focus-visible:ring-destructive",
    // Forced colours paint over the red and draw no ring, so the border itself changes.
    "forced-colors:aria-invalid:border-2 forced-colors:aria-invalid:border-dashed",
    "forced-colors:data-invalid:border-2 forced-colors:data-invalid:border-dashed",
    // Not `read-only:`, which also matches a file input.
    "[&[readonly]]:[--field-bg:var(--muted)] data-readonly:[--field-bg:var(--muted)]",
    "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-50 data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50",
    // Forced colours have a colour of their own for what is disabled, which a fade would weaken.
    "forced-colors:disabled:border-[GrayText] forced-colors:disabled:text-[GrayText] forced-colors:disabled:opacity-100",
    "forced-colors:data-disabled:border-[GrayText] forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
  ].join(" "),
  /** The same states on a frame, where the focus is on the input inside. */
  frameStates: [
    "focus-within:border-ring focus-within:ring-(length:--glowyx-ring-width,3px) focus-within:ring-ring focus-within:outline-hidden",
    "has-aria-invalid:border-destructive has-aria-invalid:ring-(length:--glowyx-ring-width,3px) has-aria-invalid:ring-destructive/25",
    "data-invalid:border-destructive data-invalid:ring-(length:--glowyx-ring-width,3px) data-invalid:ring-destructive/25",
    "has-aria-invalid:focus-within:ring-destructive data-invalid:focus-within:ring-destructive",
    "forced-colors:has-aria-invalid:border-2 forced-colors:has-aria-invalid:border-dashed",
    "forced-colors:data-invalid:border-2 forced-colors:data-invalid:border-dashed",
    "data-readonly:[--field-bg:var(--muted)]",
    // By its input, which a native `<fieldset disabled>` disables too. Not `has-disabled:`, which a
    // step button at its limit would match.
    "has-[input:disabled]:cursor-(--glowyx-cursor-disabled,not-allowed) has-[input:disabled]:opacity-50",
    "forced-colors:has-[input:disabled]:border-[GrayText] forced-colors:has-[input:disabled]:text-[GrayText] forced-colors:has-[input:disabled]:opacity-100",
    // A disabled frame dims its input and buttons with it, so they don't dim themselves again.
    "has-[input:disabled]:[&_[data-slot][data-disabled]]:opacity-100",
  ].join(" "),
};
