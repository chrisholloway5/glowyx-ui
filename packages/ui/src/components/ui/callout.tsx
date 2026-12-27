import { cn } from "cn";
import { LightbulbIcon } from "lucide-react";
import { type ForwardedRef, forwardRef, type ReactNode } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { statusChip, statusIcons } from "../../lib/status-styles.js";
import {
  quietButtonsOnSolid,
  type Tone,
  type ToneVariant,
  toneChip,
  toneChipOnSolid,
  toneSurfaces,
} from "../../lib/tone-styles.js";

export interface CalloutOwnProps {
  /** What it is about, which sets the colour and the icon. Default `"default"`, which has no icon. */
  tone?: Tone | undefined;
  /** How much it stands out: tinted, a line around it, filled, or only a rule at its start. Default `"soft"`. */
  variant?: ToneVariant | undefined;
  /** The text's size, and the padding and the icon that go with it. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The icon at the start. Each tone but the default one brings its own; null shows none. */
  icon?: ReactNode | undefined;
  /**
   * The word that a screen reader reads before the text, since it can't see the colour. Default
   * `"Warning:"` for a warning, `"Error:"` for an error, and none for the other tones. Null reads none.
   */
  toneLabel?: string | null | undefined;
}

export type CalloutProps = CalloutOwnProps & PartProps<"div">;

const icons = { ...statusIcons, brand: LightbulbIcon };

const toneLabels: Partial<Record<Tone, string>> = { warning: "Warning:", error: "Error:" };

/** The icon is as high as a line of text, so it is level with the first one, however large text is. */
const sizeClasses = {
  sm: {
    box: "gap-2.5 text-[0.8125rem] leading-5",
    pad: "p-(--glowyx-callout-pad,--spacing(3))",
    chip: "size-5 [&>svg]:size-3",
  },
  md: { box: "gap-3 text-sm leading-6", pad: "p-(--glowyx-callout-pad,--spacing(4))", chip: "" },
  lg: {
    box: "gap-3.5 text-base leading-7",
    pad: "p-(--glowyx-callout-pad,--spacing(5))",
    chip: "size-7 [&>svg]:size-4",
  },
} as const;

/** Only the rule at its start: the padding is what keeps the text off it. */
const plainPad = { sm: "py-0.5 ps-3", md: "py-0.5 ps-4", lg: "py-1 ps-5" } as const;

/**
 * Text written into a callout, with or without Tailwind's reset and with or without the typography
 * plugin's `prose` around it. What stands in `:where()` loses to any class of the caller's.
 */
const prose = [
  // The padding looks even only if the first and the last thing bring no margin of their own.
  "[&>:first-child]:mt-0 [&>:last-child]:mb-0",
  "[:where(&)>:where(p,ul,ol,dl,pre,blockquote,table):where(:not(:first-child))]:mt-2",
  "[:where(&)>:where(ul,ol)]:ps-5 [:where(&)>:where(ul)]:list-disc [:where(&)>:where(ol)]:list-decimal",
  // A wide code block scrolls in the callout instead of widening it.
  "[:where(&)>:where(pre)]:max-w-full [:where(&)>:where(pre)]:overflow-x-auto [&_pre]:[overflow-wrap:normal]",
].join(" ");

/**
 * A note, a tip or a warning that is part of the page. It has no live role, so that a page with four
 * of them doesn't begin with a screen reader reading all four: for something that has just happened
 * use Alert.
 */
export const Callout = forwardRef<HTMLDivElement, CalloutProps>(function Callout(
  {
    tone = "default",
    variant = "soft",
    size = "md",
    icon,
    toneLabel,
    role = "note",
    children,
    ...props
  },
  ref,
) {
  const ToneIcon = tone === "default" ? undefined : icons[tone];
  const mark = icon === undefined && ToneIcon ? <ToneIcon /> : icon;
  const word = toneLabel === undefined ? toneLabels[tone] : toneLabel;
  const { box, pad, chip } = sizeClasses[size];
  const solid = variant === "solid";
  const body = (
    <>
      {mark != null && mark !== false && (
        <span
          data-slot="callout-icon"
          aria-hidden="true"
          className={cn(statusChip, (solid ? toneChipOnSolid : toneChip)[tone], chip)}
        >
          {mark}
        </span>
      )}
      {word && (
        <span data-slot="callout-tone" className="sr-only">
          {`${word} `}
        </span>
      )}
      <div data-slot="callout-body" className={cn("min-w-0 flex-1", prose)}>
        {children}
      </div>
    </>
  );
  return usePart(
    "div",
    "callout",
    cn(
      // The typography plugin leaves out what has this class: its colours are made for the page, and
      // some can't be read on a filled callout.
      "not-prose",
      holdHiddenInputs,
      // relative holds the hidden word, or it would escape a scrolling container.
      "[:where(&:has(>.sr-only))]:relative wrap-break-word flex min-w-0 items-start",
      box,
      variant === "plain"
        ? plainPad[size]
        : cn("rounded-(--glowyx-callout-radius,--theme(--radius-lg))", pad),
      toneSurfaces[variant][tone],
      // The primary colour on a tint can be hard to read, so a link has the text's colour and a line.
      "[:where(&)_:where(a:not([data-slot],.glowyx))]:text-inherit [:where(&)_:where(a:not([data-slot],.glowyx))]:underline [:where(&)_:where(a:not([data-slot],.glowyx))]:underline-offset-4",
      solid && quietButtonsOnSolid,
    ),
    { ...props, role, children: body },
    ref as ForwardedRef<HTMLElement>,
    { "data-tone": tone, "data-variant": variant, "data-size": size },
  );
});

export type CalloutTitleProps = PartProps<"div">;

/** Its first line. Give it `render={<h3 />}` where it should stand in the page's outline. */
export const CalloutTitle = forwardRef<HTMLDivElement, CalloutTitleProps>(
  function CalloutTitle(props, ref) {
    return usePart(
      "div",
      "callout-title",
      // The size and the line of the callout, also on a heading that the page styles.
      "mb-0.5 font-semibold text-[length:inherit] text-inherit leading-[inherit]",
      props,
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

export type CalloutContentProps = PartProps<"div">;

/** The text: paragraphs, lists, code, links, a table. */
export const CalloutContent = forwardRef<HTMLDivElement, CalloutContentProps>(
  function CalloutContent(props, ref) {
    return usePart(
      "div",
      "callout-content",
      cn("min-w-0", prose),
      props,
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

export type CalloutActionsProps = PartProps<"div">;

/** A row for one or two Buttons or links under the text. It takes no room while it is empty. */
export const CalloutActions = forwardRef<HTMLDivElement, CalloutActionsProps>(
  function CalloutActions(props, ref) {
    return usePart(
      "div",
      "callout-actions",
      "mt-3 flex flex-wrap items-center gap-2 empty:hidden",
      props,
      ref as ForwardedRef<HTMLElement>,
    );
  },
);
