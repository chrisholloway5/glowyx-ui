"use client";

import { cn } from "cn";
import { MinusIcon, PlusIcon } from "lucide-react";
import { forwardRef, useId } from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { textClasses } from "../../lib/type-classes.js";

export interface SidenoteAreaOwnProps {
  /**
   * The margin that the notes stand in. `alternate` uses both: the paragraphs that have notes take turns,
   * from 58rem on, and below that all stand at the end. Default `"end"`.
   */
  side?: "end" | "start" | "alternate" | undefined;
  /** Classes for the box around the text, whose width decides whether there is a margin. */
  containerClassName?: string | undefined;
}

export type SidenoteAreaProps = SidenoteAreaOwnProps & PartProps<"div">;

/*
 * How it works. The area keeps a margin free, and a note is a float that is pulled out into it. The float
 * takes no width in the text, so no line gets shorter, and `clear` puts it below the note before it.
 * Two variables say where, so that the area can choose for each paragraph:
 * - `--glowyx-sidenote-side`: `inline-end` or `inline-start`, for `float` and `clear`.
 * - `--glowyx-sidenote-at`: 1 at the end and 0 at the start, for the two margins.
 *
 * From 42rem on there are at least 26rem for the text, about 55 characters. A tablet held upright and a
 * printed page have that.
 */
const room = {
  end: "@[42rem]/sidenote:pe-[calc(var(--glowyx-sidenote-width,14rem)+2rem)]",
  start: "@[42rem]/sidenote:ps-[calc(var(--glowyx-sidenote-width,14rem)+2rem)]",
  both: "@[58rem]/sidenote:ps-[calc(var(--glowyx-sidenote-width,14rem)+2rem)]",
} as const;

const atEnd = "[--glowyx-sidenote-at:1] [--glowyx-sidenote-side:inline-end]";

const sides = {
  end: cn(atEnd, room.end),
  start: cn("[--glowyx-sidenote-at:0] [--glowyx-sidenote-side:inline-start]", room.start),
  alternate: cn(
    atEnd,
    room.end,
    room.both,
    "@[58rem]/sidenote:[&>:nth-child(even_of_:is([data-slot=sidenote],:has([data-slot=sidenote])))]:[--glowyx-sidenote-at:0] @[58rem]/sidenote:[&>:nth-child(even_of_:is([data-slot=sidenote],:has([data-slot=sidenote])))]:[--glowyx-sidenote-side:inline-start]",
  ),
} as const;

/**
 * A text with room for notes beside it. Its props go to the element that holds the text; the box around
 * that one is only there to be measured, since a container query never styles the container itself.
 */
export const SidenoteArea = forwardRef<HTMLElement, SidenoteAreaProps>(function SidenoteArea(
  { side = "end", containerClassName, ...props },
  ref,
) {
  return (
    <div
      data-slot="sidenote-container"
      // A container has no width of its own: without this one, it is 0 wide in a parent that shrinks to fit.
      className={cn(
        "@container/sidenote w-full min-w-0 [contain-intrinsic-inline-size:min(20rem,75vw)]",
        containerClassName,
      )}
    >
      {usePart(
        "div",
        "sidenote-area",
        // The last note may be longer than the text, and what follows begins below it.
        cn("box-border flow-root [counter-reset:glowyx-sidenote]", sides[side]),
        props,
        ref,
        { "data-side": side },
      )}
    </div>
  );
});

export interface SidenoteOwnProps {
  /** Whether a number ties the note to its place in the text, counted within the area. Default `"number"`. */
  mark?: "number" | "none" | undefined;
  /**
   * Where there is no margin: the mark opens the note under its line, or the note always stands there.
   * Default `"toggle"`.
   */
  narrow?: "toggle" | "inline" | undefined;
  /** Whether the note is open where there is no margin. In the margin it is always there. */
  open?: boolean | undefined;
  /** Whether it is open there at first. Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Runs when the mark opens or closes the note. */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** What a screen reader calls the note, and the button that opens it. Default `"Side note"`. */
  label?: string | undefined;
}

export type SidenoteProps = SidenoteOwnProps & PartProps<"span">;

const number = "before:content-[counter(glowyx-sidenote)] tabular-nums";

/** What only a screen with a script and without a margin needs: elsewhere there is nothing to open. */
const onlyToOpen = "@[42rem]/sidenote:hidden noscript:hidden print:hidden";

const noteClasses = cn(
  textClasses({ size: "caption" }),
  // It may stand in a quote or a title, whose look isn't meant for it.
  "wrap-break-word box-border break-inside-avoid text-start indent-0 text-muted-foreground not-italic normal-case whitespace-normal",
  // A float over the full width finds no room in its line and stands below it, and the text goes on there.
  // The line around it is seen in forced colours only, which take the fill away.
  "float-start clear-both my-2 w-full rounded-md border border-transparent bg-muted px-3 py-2.5",
  "@[42rem]/sidenote:[clear:var(--glowyx-sidenote-side)] @[42rem]/sidenote:[float:var(--glowyx-sidenote-side)]",
  "@[42rem]/sidenote:mt-[0.3rem] @[42rem]/sidenote:mb-(--glowyx-sidenote-gap,1rem) @[42rem]/sidenote:w-(--glowyx-sidenote-width,14rem)",
  "@[42rem]/sidenote:ms-[calc(2rem-(1-var(--glowyx-sidenote-at))*(var(--glowyx-sidenote-width,14rem)+4rem))] @[42rem]/sidenote:me-[calc(2rem-var(--glowyx-sidenote-at)*(var(--glowyx-sidenote-width,14rem)+4rem))]",
  "@[42rem]/sidenote:rounded-none @[42rem]/sidenote:border-0 @[42rem]/sidenote:border-s @[42rem]/sidenote:border-border @[42rem]/sidenote:bg-transparent @[42rem]/sidenote:py-0 @[42rem]/sidenote:ps-3 @[42rem]/sidenote:pe-0",
  "transition-colors duration-150 motion-reduce:transition-none @[42rem]/sidenote:hover:border-primary @[42rem]/sidenote:[[data-slot=sidenote-mark]:hover+&]:border-primary",
);

/**
 * A note in the margin, written in the text where it belongs. It is a span, so that it may stand in a
 * paragraph; its props go to the note, not to the mark before it.
 */
export const Sidenote = forwardRef<HTMLElement, SidenoteProps>(function Sidenote(
  {
    mark = "number",
    narrow = "toggle",
    open: givenOpen,
    defaultOpen = false,
    onOpenChange,
    label = "Side note",
    children,
    ...props
  },
  ref,
) {
  const [open, setOpen] = useControllableState({
    value: givenOpen,
    defaultValue: defaultOpen,
    onValueChange: onOpenChange,
    name: "open",
  });
  const ownId = useId();
  const id = props.id ?? ownId;
  const numbered = mark === "number";
  const toggles = narrow === "toggle";
  const Sign = open ? MinusIcon : PlusIcon;

  const note = usePart(
    "span",
    "sidenote",
    cn(
      noteClasses,
      toggles && !open && "hidden @[42rem]/sidenote:block noscript:block print:block",
    ),
    {
      ...props,
      id,
      children: (
        <>
          {numbered && (
            <span
              data-slot="sidenote-number"
              aria-hidden="true"
              // A box of its own keeps it before the words where they run against the text around them.
              className={cn(number, "me-1.5 inline-block font-medium text-primary")}
            />
          )}
          {children}
        </>
      ),
    },
    ref,
    {
      role: "note",
      "aria-label": label,
      "data-mark": mark,
      "data-narrow": narrow,
      "data-open": !toggles || open ? "" : undefined,
    },
  );

  return (
    <>
      {(numbered || toggles) && (
        <span
          data-slot="sidenote-mark"
          className={cn(
            "whitespace-nowrap",
            numbered ? "[counter-increment:glowyx-sidenote]" : onlyToOpen,
          )}
        >
          {/* A word joiner: no line ends between it and the word before, nor between it and the mark. */}
          {"\u2060"}
          {numbered && (
            <span
              data-slot="sidenote-number"
              aria-hidden="true"
              className={cn(
                number,
                "ms-px align-super font-medium text-[0.7em] text-primary leading-none",
                toggles && "hidden @[42rem]/sidenote:inline noscript:inline print:inline",
              )}
            />
          )}
          {toggles && (
            <button
              data-slot="sidenote-trigger"
              type="button"
              aria-expanded={open}
              aria-controls={id}
              onClick={() => setOpen(!open)}
              className={cn(
                // 24px to press, which the margins take back, so that no line gets higher or longer.
                "group/sidenote relative -mx-0.5 -my-3 inline-flex h-6 min-w-6 cursor-(--glowyx-cursor-action,pointer) select-none items-center justify-center rounded-md px-1 align-[0.25em] focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
                onlyToOpen,
              )}
            >
              <span className="sr-only" data-slot="sidenote-label">
                {label}{" "}
              </span>
              <span
                data-slot="sidenote-chip"
                className={cn(
                  "inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 font-medium text-[0.6875rem] leading-none transition-colors duration-150 motion-reduce:transition-none forced-colors:border",
                  open
                    ? "bg-primary text-primary-foreground forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none"
                    : "bg-primary/10 text-[color-mix(in_oklab,--theme(--color-primary)_75%,--theme(--color-foreground))] group-hover/sidenote:bg-primary/20",
                  numbered ? number : "px-0",
                )}
              >
                {!numbered && (
                  <Sign aria-hidden="true" data-slot="sidenote-icon" className="size-3" />
                )}
              </span>
            </button>
          )}
        </span>
      )}
      {note}
    </>
  );
});
