const mark = [
  "inline-flex size-4 shrink-0 items-center justify-center border-(length:--glowyx-line,1px) border-input bg-background text-primary-foreground",
  "transition-[color,background-color,border-color] duration-150 motion-reduce:transition-none",
  "data-checked:border-primary data-checked:bg-primary in-data-selected:border-primary in-data-selected:bg-primary",
  // Forced colours paint over the fill, and leave a tick in the colour of the page.
  "forced-colors:data-checked:bg-[Highlight] forced-colors:data-checked:text-[HighlightText]",
  "forced-colors:in-data-selected:bg-[Highlight] forced-colors:in-data-selected:text-[HighlightText]",
  // Classes that begin with `[&` stand last in the stylesheet, so these win over a chosen mark's.
  "forced-colors:[&:is([data-disabled],[data-disabled]_*)]:border-[GrayText]",
  "forced-colors:[&:is([data-disabled][data-checked],[data-disabled][data-selected]_*)]:bg-[GrayText]",
  "forced-colors:[&:is([data-disabled][data-checked],[data-disabled][data-selected]_*)]:text-[Canvas]",
  "[&_svg]:size-3 [&_svg]:shrink-0",
].join(" ");

/**
 * The frame of something a person picks as a whole: a card, a pill or a row, with a radio button, a
 * checkbox or a switch in it. An option of a list has no control inside: it says `data-selected`,
 * `data-disabled` and so on itself. All but `mark` goes on the frame.
 * Kept free of "use client" so any module can import it.
 */
export const choiceClasses = {
  /** At rest. The colours are variables, so that a `bg-*` or `border-*` in className wins in every state. */
  surface: [
    "relative flex min-w-0 cursor-(--glowyx-cursor-action,pointer) rounded-lg border-(length:--glowyx-line,1px) border-(color:--choice-edge) bg-(--choice-bg) text-start text-foreground shadow-xs",
    "[--choice-bg:var(--background)] [--choice-edge:var(--input)]",
    "transition-[border-color,background-color,box-shadow] duration-150 motion-reduce:transition-none",
  ].join(" "),
  /** Room and text. A pill or a row adds a height and a padding of its own after it. */
  size: {
    sm: "gap-2 p-3 text-[0.8125rem]/normal",
    md: "gap-3 p-4 text-sm",
    lg: "gap-3 p-5 text-base",
  },
  /**
   * Chosen. The border keeps its width and gets its second pixel from a ring inside it, because a
   * border that grows moves everything beside it.
   */
  selected: [
    "has-data-checked:inset-ring has-data-checked:inset-ring-(color:--choice-edge) has-data-checked:[--choice-edge:var(--primary)]",
    "has-data-checked:[--choice-bg:color-mix(in_oklab,var(--primary)_8%,var(--background))]",
    "data-selected:inset-ring data-selected:inset-ring-(color:--choice-edge) data-selected:[--choice-edge:var(--primary)]",
    "data-selected:[--choice-bg:color-mix(in_oklab,var(--primary)_8%,var(--background))]",
    // Forced colours paint over the fill and draw no ring.
    "forced-colors:has-data-checked:border-[Highlight] forced-colors:data-selected:border-[Highlight]",
  ].join(" "),
  /**
   * `data-invalid` and `aria-invalid` count on the frame only, not on the control inside: a group
   * that is wrong marks all its controls, and shouldn't turn every card red.
   */
  states: [
    // In :where, so that every other state wins over it.
    "[@media(hover:hover)]:[&:where(:hover:not([data-disabled],[data-readonly],:has([data-disabled],[data-readonly])))]:[--choice-edge:color-mix(in_oklab,var(--input)_60%,var(--foreground))]",
    // One ring, around the frame, and none on the control. A link or a text field in the frame
    // chooses nothing, so it keeps its own.
    "has-[:is([role=radio],[role=checkbox],[role=switch]):focus-visible]:ring-(length:--glowyx-ring-width,3px)",
    "has-[:is([role=radio],[role=checkbox],[role=switch]):focus-visible]:ring-ring",
    "has-[:is([role=radio],[role=checkbox],[role=switch]):focus-visible]:ring-offset-[length:var(--glowyx-ring-offset,2px)]",
    "has-[:is([role=radio],[role=checkbox],[role=switch]):focus-visible]:ring-offset-background",
    "has-[:is([role=radio],[role=checkbox],[role=switch]):focus-visible]:outline-hidden",
    // Forced colours would draw the control's outline too.
    "forced-colors:[&_:is([role=radio],[role=checkbox],[role=switch]):focus-visible]:outline-none",
    "[&_:is([role=radio],[role=checkbox],[role=switch]):focus-visible]:ring-0",
    "[&_:is([role=radio],[role=checkbox],[role=switch]):focus-visible]:ring-offset-0",
    "focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background focus-visible:outline-hidden",
    // Classes that begin with `[&` stand last in the stylesheet, so these win over a chosen frame's.
    "[&:is([data-invalid],[aria-invalid=true])]:[--choice-edge:var(--destructive)]",
    "forced-colors:data-invalid:border-dashed forced-colors:aria-invalid:border-dashed",
    // Read-only keeps its contrast and loses what invites a press.
    "[&:is([data-readonly],:has([data-readonly]))]:cursor-default",
    "[&:is([data-readonly],:has([data-readonly]))]:[--choice-bg:var(--muted)]",
    // The text stays selectable: it may be what says why. The control inside doesn't dim again.
    "has-data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) has-data-disabled:opacity-50 data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50",
    "[&_[data-slot][data-disabled]]:opacity-100",
    // Forced colours have a colour of their own for what is disabled, which a fade would weaken.
    "forced-colors:[&:is([data-disabled],:has([data-disabled]))]:border-[GrayText]",
    "forced-colors:[&:is([data-disabled],:has([data-disabled]))]:text-[GrayText]",
    "forced-colors:[&:is([data-disabled],:has([data-disabled]))]:opacity-100",
  ].join(" "),
  /**
   * The box of the tick or the dot, for a frame without a Checkbox or a RadioGroupItem in it. Put it
   * on Base UI's control, or on a span in an option that says `data-selected`. The box is there at
   * rest too, so that chosen never rests on colour alone; show the tick in it once it is chosen.
   */
  mark: {
    round: `rounded-full ${mark}`,
    square: `rounded-(--glowyx-radius-mark,min(calc(var(--radius)/3),0.375rem)) ${mark}`,
  },
};
