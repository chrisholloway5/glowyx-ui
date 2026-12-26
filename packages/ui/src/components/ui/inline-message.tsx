import { cn } from "cn";
import { Children, type ForwardedRef, forwardRef, type ReactNode } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type Status, statusChip, statusClasses } from "../../lib/status-styles.js";
import { Spinner } from "./spinner.js";

export interface InlineMessageOwnProps {
  /** The state it tells, which sets the icon. Default `"default"`, which has none. */
  tone?: Status | "loading" | undefined;
  /** The text's size: `sm` 13px, `md` 14px. Default `"sm"`. */
  size?: "sm" | "md" | undefined;
  /** An icon in place of the tone's. Null shows none. */
  icon?: ReactNode | undefined;
  /**
   * Has a screen reader read each new text: when it is quiet (`"polite"`) or at once (`"assertive"`).
   * Keep the message mounted, with no children while there is nothing to say: one that is mounted
   * together with its text is often not read. Default `false`.
   */
  live?: false | "polite" | "assertive" | undefined;
  /**
   * The word that a screen reader reads before the text, since it can't see the icon. Default
   * `"Warning:"` for a warning, `"Error:"` for an error, and none for the other tones. It is left out
   * when the text begins with it. Null reads none.
   */
  toneLabel?: string | null | undefined;
}

export type InlineMessageProps = InlineMessageOwnProps & PartProps<"span">;

/** The signs in 10px: the round icons of `statusIcons` would be a ring in a circle at this size. */
const signs: Record<Exclude<Status, "default">, string> = {
  info: "M5 1.6v.01M5 4.4v4",
  success: "m1.8 5.3 2.2 2.2 4.2-4.8",
  warning: "M5 1.6v4M5 8.4v.01",
  error: "m2.2 2.2 5.6 5.6M7.8 2.2 2.2 7.8",
};

const toneLabels: Partial<Record<Status | "loading", string>> = {
  warning: "Warning:",
  error: "Error:",
};

/** Whether the text says the word itself: "Error 502" needs no "Error:" before it. */
function beginsWith(children: ReactNode, word: string): boolean {
  const [first] = Children.toArray(children);
  let bare = word.toLowerCase();
  while (/[\s:：.]$/.test(bare)) bare = bare.slice(0, -1);
  return typeof first === "string" && first.trimStart().toLowerCase().startsWith(bare);
}

/** One short line with a status icon, beside what it is about. For the error of a field use FieldError. */
export const InlineMessage = forwardRef<HTMLSpanElement, InlineMessageProps>(function InlineMessage(
  {
    tone = "default",
    size = "sm",
    icon,
    live = false,
    toneLabel,
    role = live ? (live === "assertive" ? "alert" : "status") : undefined,
    children,
    ...props
  },
  ref,
) {
  // "" is how many a state says that there is no message.
  const empty = Children.toArray(children).every((child) => child === "");
  const word = toneLabel === undefined ? toneLabels[tone] : toneLabel;
  let mark = icon;
  if (icon === undefined) {
    if (tone === "loading") mark = <Spinner />;
    else if (tone !== "default") {
      mark = (
        <span
          data-slot="inline-message-chip"
          className={cn(statusChip, "size-4 [&>svg]:size-2.5", statusClasses[tone])}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 10 10"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d={signs[tone]} />
          </svg>
        </span>
      );
    }
  }
  const body = !empty && (
    <>
      {mark != null && mark !== false && (
        <span
          data-slot="inline-message-icon"
          aria-hidden="true"
          // The same box for every icon, a line high, so that the text stays put when the tone changes.
          className={cn(
            "flex w-4 shrink-0 items-center justify-center [&>svg:not([class*='size-'])]:size-4",
            size === "sm" ? "h-5" : "h-6",
          )}
        >
          {mark}
        </span>
      )}
      <span
        data-slot="inline-message-text"
        // self-baseline: the text's line is the message's, and not the lower edge of the icon.
        className="wrap-break-word min-w-0 self-baseline whitespace-normal"
        suppressHydrationWarning={props.suppressHydrationWarning}
      >
        {word && !beginsWith(children, word) && (
          <span data-slot="inline-message-tone" className="sr-only">
            {`${word} `}
          </span>
        )}
        {children}
      </span>
    </>
  );
  return usePart(
    "span",
    "inline-message",
    cn(
      "[:where(&:has(.sr-only))]:relative",
      size === "sm" ? "text-[0.8125rem] leading-5" : "text-sm leading-6",
      empty
        ? // Out of the flow, so that it takes no gap either. Hidden, it would be no live region.
          "absolute size-0 overflow-hidden"
        : "inline-flex max-w-full items-start gap-1.5",
      "[:where(&)_:where(a:not([data-slot],.glowyx))]:text-inherit [:where(&)_:where(a:not([data-slot],.glowyx))]:underline [:where(&)_:where(a:not([data-slot],.glowyx))]:underline-offset-4",
      // A link Button in the line is part of the text, and still 24px high to a finger.
      "[&_.glowyx[data-variant=link]]:-my-0.5 [&_.glowyx[data-variant=link]]:h-6 [&_.glowyx[data-variant=link]]:px-0 [&_.glowyx[data-variant=link]]:text-[length:inherit]",
    ),
    {
      ...(live && { "aria-atomic": true }),
      ...props,
      role,
      children: body || null,
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-tone": tone, "data-size": size },
  );
});
