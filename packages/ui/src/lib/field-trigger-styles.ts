import { type FieldSize, fieldClasses } from "./field-styles.js";

/**
 * The closed look of a select that is drawn by hand: a frame, a button that fills it, and a button
 * beside that one to clear the value, because a button can't hold another. Shared by Field Trigger
 * and Searchable Select. Add `fieldVariants` to the frame.
 * Kept free of "use client" so any module can import it.
 */
export const fieldTriggerClasses = {
  /** Says `data-disabled`, `data-readonly` and `data-invalid` itself. */
  frame: [
    "relative flex",
    fieldClasses.box,
    fieldClasses.states,
    // The focus is on the button inside. While its popup is open the focus is in there, and the ring
    // says where that belongs.
    "has-[>[role=combobox]:is(:focus-visible,[data-popup-open])]:border-ring",
    "has-[>[role=combobox]:is(:focus-visible,[data-popup-open])]:ring-(length:--glowyx-ring-width,3px)",
    "has-[>[role=combobox]:is(:focus-visible,[data-popup-open])]:ring-ring",
    "data-invalid:has-[>[role=combobox]:is(:focus-visible,[data-popup-open])]:border-destructive",
    "data-invalid:has-[>[role=combobox]:is(:focus-visible,[data-popup-open])]:ring-destructive",
    // Forced colours draw no ring.
    "forced-colors:has-[>[role=combobox]:is(:focus-visible,[data-popup-open])]:outline-2 forced-colors:has-[>[role=combobox]:is(:focus-visible,[data-popup-open])]:outline-[Highlight]",
    // A native disabled fieldset disables the button without a word to the frame.
    "has-[>[role=combobox]:disabled]:cursor-(--glowyx-cursor-disabled,not-allowed) has-[>[role=combobox]:disabled]:opacity-50",
    "forced-colors:has-[>[role=combobox]:disabled]:border-[GrayText] forced-colors:has-[>[role=combobox]:disabled]:text-[GrayText] forced-colors:has-[>[role=combobox]:disabled]:opacity-100",
  ].join(" "),
  /**
   * It lies over the frame's border, so that a popup as wide as this button (`--anchor-width`) is as
   * wide as the field, and lines up with it.
   */
  button: [
    "m-[calc(var(--glowyx-line,1px)*-1)] flex min-w-0 flex-1 items-center gap-2 rounded-[inherit] border-0 bg-transparent text-start text-inherit [font:inherit]",
    "cursor-default select-none whitespace-nowrap outline-none disabled:cursor-(--glowyx-cursor-disabled,not-allowed)",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ].join(" "),
  /** SelectTrigger's, and the pixel of the border below it. */
  padding: {
    sm: "px-[calc(var(--glowyx-fields-pad,var(--glowyx-pad-field-sm,--spacing(2.5)))+var(--glowyx-line,1px))]",
    md: "px-[calc(var(--glowyx-fields-pad,var(--glowyx-pad-field-md,--spacing(3)))+var(--glowyx-line,1px))]",
    lg: "px-[calc(var(--glowyx-fields-pad,var(--glowyx-pad-field-lg,--spacing(4)))+var(--glowyx-line,1px))]",
  } satisfies Record<FieldSize, string>,
  /** An icon before the value, and the arrow after it. */
  icon: "flex shrink-0 text-muted-foreground forced-colors:text-inherit",
  iconSize: {
    sm: "[&>svg]:size-3.5",
    md: "[&>svg]:size-4",
    lg: "[&>svg]:size-4",
  } satisfies Record<FieldSize, string>,
  value: [
    "min-w-0 flex-1 truncate",
    // An icon or a picture beside the words.
    "has-[>*]:flex has-[>*]:items-center has-[>*]:gap-2 [:where(&)>:where(svg)]:size-4 [:where(&)>:where(span:last-child)]:min-w-0 [:where(&)>:where(span:last-child)]:truncate",
  ].join(" "),
  placeholder: "text-muted-foreground forced-colors:text-[GrayText]",
  /** Keeps the clear button's place in the row, whether it is there or not. */
  clearPlace: "-me-1 w-6 shrink-0",
  /** 24px, beside the arrow. */
  clear: [
    "absolute inset-y-0 my-auto inline-flex size-6 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-(--glowyx-radius-control,calc(var(--radius)*4)) bg-transparent text-muted-foreground",
    "focus-visible:outline-hidden transition-[color,background-color,box-shadow] duration-150 motion-reduce:transition-none",
    "hover:bg-(--field-hover,--theme(--color-muted)) hover:text-foreground",
    "focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [[data-readonly]>&]:invisible [[data-disabled]>&]:invisible",
  ].join(" "),
  clearSize: {
    sm: "end-[calc(var(--glowyx-pad-field-sm,0.625rem)+1rem)] [&_svg]:size-3.5",
    md: "end-[calc(var(--glowyx-pad-field-md,0.75rem)+1.125rem)] [&_svg]:size-4",
    lg: "end-[calc(var(--glowyx-pad-field-lg,1rem)+1.125rem)] [&_svg]:size-4",
  } satisfies Record<FieldSize, string>,
};
