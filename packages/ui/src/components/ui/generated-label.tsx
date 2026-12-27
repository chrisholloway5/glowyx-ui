"use client";

import { cn } from "cn";
import { CheckIcon, PencilIcon, SparkleIcon, Undo2Icon } from "lucide-react";
import { createContext, forwardRef, type ReactNode, useContext, useRef, useState } from "react";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { formatDate } from "../../lib/date-format.js";
import type { PlainDate } from "../../lib/date-utils.js";
import { cobalt, coral, sun } from "../../lib/glow.js";
import { handFocusOn } from "../../lib/hand-focus-on.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { epochOf, type InstantLike, type TimeZoneId, toWallTime } from "../../lib/time-zone.js";
import { Badge } from "./badge.js";
import { Button } from "./button.js";
import { IconButton } from "./icon-button.js";
import {
  Popover,
  PopoverContent,
  type PopoverContentProps,
  PopoverTitle,
  PopoverTrigger,
} from "./popover.js";

type State = "generated" | "edited" | "reviewed";

export interface GeneratedLabelLabels {
  /** Default `"AI-generated"`. */
  generated: string;
  /** Default `"AI-generated, edited by a person"`. */
  edited: string;
  /** Null stands for what isn't given. Default `"AI-generated, checked by Mara Lind on 12 Dec 2026"`. */
  reviewed: (by: string | null, date: string | null) => string;
  /** The name of the button, from the words above. Default `"AI-generated, show details"`. */
  showDetails: (words: string) => string;
  /** Default `"Back to the generated text"`. */
  revert: string;
}

const english: GeneratedLabelLabels = {
  generated: "AI-generated",
  edited: "AI-generated, edited by a person",
  reviewed: (by, date) => {
    if (!by) return `AI-generated, checked ${date ? `on ${date}` : "by a person"}`;
    return `AI-generated, checked by ${by}${date ? ` on ${date}` : ""}`;
  },
  showDetails: (words) => `${words}, show details`,
  revert: "Back to the generated text",
};

export interface GeneratedLabelOwnProps {
  /** What the tag says, or the sentence. Default `"AI"`, and for a sentence the words of `labels`. */
  label?: string | undefined;
  /** A tag with a word, a tag with an icon alone, or a sentence without a frame. Default `"text"`. */
  variant?: "text" | "icon" | "sentence" | undefined;
  /** A tag 16, 20 or 22px high, or a sentence of 11, 12 or 13px. A button takes the press a little around it too. Default `"md"`. */
  size?: "xs" | "sm" | "md" | undefined;
  /** Whether it is still as the machine wrote it, a person has changed it, or one has checked it. Default `"generated"`. */
  state?: State | undefined;
  /** Who has checked it. */
  reviewedBy?: string | undefined;
  /** When that was. The day is written. */
  reviewedAt?: InstantLike | null | undefined;
  /** Adds a way back to the generated text once `state` is `edited`. It works for as long as a returned promise does. */
  onRevert?: (() => unknown) | undefined;
  /** The words, for another language. The tag alone is read as a word by some voices, so these are read in its place. */
  labels?: Partial<GeneratedLabelLabels> | undefined;
  /** The language of the day. Default: that of DateSettingsProvider, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The time zone of the day. Default: that of DateSettingsProvider, else the visitor's. */
  timeZone?: TimeZoneId | undefined;
  /** A GeneratedLabelContent. It makes a button of the label, which without one is plain text. */
  children?: ReactNode | undefined;
}

export type GeneratedLabelProps = GeneratedLabelOwnProps & PartProps<"span">;

const tags = {
  xs: "h-4 gap-0.5 px-1 text-[0.625rem] [&>svg]:size-2.5",
  sm: "h-5 gap-1 px-1.5 text-[0.6875rem] [&>svg]:size-3",
  md: "h-[1.375rem] gap-1 px-2 text-xs [&>svg]:size-[0.8125rem]",
};

const sentences = {
  xs: "gap-1 text-[0.6875rem]/4 [&>svg]:size-3",
  sm: "gap-1 text-xs/4 [&>svg]:size-3.5",
  md: "gap-1.5 text-[0.8125rem]/5 [&>svg]:size-4",
};

/** For a tag and a sentence that can be pressed. 24px high at every size: from within a line of 1px, 5px out. */
const press =
  "cursor-(--glowyx-cursor-action,pointer) after:absolute after:-inset-[0.3125rem] after:content-[''] focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring";

/** A hairline of the three lights around a soft fill, which is solid, or they would shine through it. */
const lit = {
  background: `linear-gradient(color-mix(in oklab, ${cobalt} 8%, var(--background)) 0 0) padding-box, linear-gradient(105deg, ${cobalt}, ${coral}, ${sun}) border-box`,
};

/** What the label says of itself, for the heading of its details. */
const WordsContext = createContext<string | null>(null);

/** The way back. It is a part of its own, since the focus has to go on when it goes. */
function Revert({
  label,
  isText,
  onRevert,
}: {
  label: string;
  isText: boolean;
  onRevert: () => unknown;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [isWorking, setIsWorking] = useState(false);
  useIsomorphicLayoutEffect(() => {
    const button = ref.current;
    if (button) return () => handFocusOn(button);
  }, []);

  const shared = {
    ref,
    "data-slot": "generated-label-revert",
    loading: isWorking,
    onClick: () => {
      const answer = onRevert();
      if (typeof (answer as PromiseLike<unknown> | undefined)?.then !== "function") return;
      setIsWorking(true);
      void Promise.resolve(answer).finally(() => setIsWorking(false));
    },
  };
  return isText ? (
    <Button
      {...shared}
      type="button"
      variant="ghost"
      size="sm"
      className="-my-1 h-6 px-2 text-xs print:hidden"
    >
      {label}
    </Button>
  ) : (
    // It is higher than the tag, but the line stays as high as it was.
    <IconButton {...shared} label={label} size="xs" className="-my-1 print:hidden">
      <Undo2Icon />
    </IconButton>
  );
}

/**
 * Marks what a machine wrote. Alone it is plain text; a GeneratedLabelContent in it makes it a button
 * that explains how that came about. Put it beside a heading or a field's label and not into it, and in
 * a table once into the column's header. Whoever copies the text doesn't get the label along.
 */
export const GeneratedLabel = forwardRef<HTMLElement, GeneratedLabelProps>(function GeneratedLabel(
  {
    label,
    variant = "text",
    size = "md",
    state = "generated",
    reviewedBy,
    reviewedAt,
    onRevert,
    labels: ownLabels,
    locale: ownLocale,
    timeZone: ownZone,
    children,
    ...props
  },
  ref,
) {
  const { locale, timeZone } = useDateSettings({ locale: ownLocale, timeZone: ownZone });
  const labels = { ...english, ...ownLabels };
  const isSentence = variant === "sentence";
  const isEdited = state === "edited";
  let words = isSentence ? label : undefined;
  if (words === undefined && state === "reviewed") {
    const day = reviewedAt == null ? null : toWallTime(epochOf(reviewedAt), timeZone).slice(0, 10);
    words = labels.reviewed(reviewedBy || null, day && formatDate(day as PlainDate, { locale }));
  }
  words ??= labels[isEdited ? "edited" : "generated"];

  const spark = (
    <SparkleIcon
      aria-hidden="true"
      data-slot="generated-label-spark"
      style={isEdited ? undefined : { color: cobalt }}
    />
  );
  const Mark = isEdited ? PencilIcon : CheckIcon;
  const face = isSentence ? (
    <>
      {spark}
      <span
        data-slot="generated-label-words"
        className="min-w-0 wrap-break-word"
        suppressHydrationWarning
      >
        {words}
      </span>
    </>
  ) : (
    <>
      {variant === "icon" ? (
        spark
      ) : (
        <span aria-hidden="true" data-slot="generated-label-text" className="min-w-0 truncate">
          {label ?? "AI"}
        </span>
      )}
      {state !== "generated" && (
        <Mark
          aria-hidden="true"
          data-slot="generated-label-mark"
          className={isEdited ? "" : "text-success"}
        />
      )}
      {variant === "icon" && (
        <span aria-hidden="true" data-slot="generated-label-print" className="hidden print:inline">
          {words}
        </span>
      )}
    </>
  );
  const look = {
    "data-slot": "generated-label-tag",
    style: isSentence || isEdited ? undefined : lit,
  };
  const classes = isSentence
    ? cn(
        "relative inline-flex min-w-0 items-start rounded-xs text-start text-muted-foreground [&>svg]:mt-0.5 [&>svg]:shrink-0",
        sentences[size],
      )
    : cn(
        "relative min-w-0 shrink py-0",
        tags[size],
        isEdited ? "text-muted-foreground" : "border-transparent",
      );

  return usePart(
    "span",
    "generated-label",
    cn(
      "relative inline-flex min-w-0 max-w-full select-none items-center gap-1 align-middle",
      isSentence && "flex-wrap",
    ),
    {
      ...props,
      children: (
        <>
          {children != null && children !== false ? (
            <Popover>
              <PopoverTrigger
                {...look}
                aria-label={labels.showDetails(words)}
                render={
                  isSentence ? undefined : (
                    <Badge variant="outline" render={<button type="button" />} />
                  )
                }
                className={cn(
                  classes,
                  press,
                  isSentence
                    ? "underline decoration-dotted underline-offset-4 hover:text-foreground hover:decoration-solid"
                    : "transition-shadow duration-150 hover:shadow-[0_0_0.5rem_color-mix(in_oklab,var(--glow-1,var(--primary))_40%,transparent)] data-popup-open:shadow-[0_0_0.5rem_color-mix(in_oklab,var(--glow-1,var(--primary))_40%,transparent)] motion-reduce:transition-none",
                )}
                suppressHydrationWarning
              >
                {face}
              </PopoverTrigger>
              <WordsContext.Provider value={words}>{children}</WordsContext.Provider>
            </Popover>
          ) : isSentence ? (
            <span {...look} className={classes}>
              {face}
            </span>
          ) : (
            <Badge {...look} variant="outline" title={words} className={classes}>
              {face}
              <span data-slot="generated-label-words" className="sr-only">
                {words}
              </span>
            </Badge>
          )}
          {isEdited && onRevert && (
            <Revert label={labels.revert} isText={isSentence} onRevert={onRevert} />
          )}
        </>
      ),
    },
    ref,
    { "data-variant": variant, "data-size": size, "data-state": state },
  );
});

export interface GeneratedLabelContentOwnProps {
  /** Its heading. Default: what the label says, such as `"AI-generated, edited by a person"`. */
  label?: string | undefined;
}

export type GeneratedLabelContentProps = GeneratedLabelContentOwnProps & PopoverContentProps;

/**
 * What a press on the label shows: which model wrote it, from what, how sure it is, who has checked it.
 * It says only what you put into it.
 */
export const GeneratedLabelContent = forwardRef<HTMLDivElement, GeneratedLabelContentProps>(
  function GeneratedLabelContent({ label, align = "start", className, children, ...props }, ref) {
    const words = useContext(WordsContext);
    if (words === null) {
      throw new Error("Glowyx UI: GeneratedLabelContent must be used inside a GeneratedLabel.");
    }
    return (
      <PopoverContent
        ref={ref}
        data-slot="generated-label-content"
        align={align}
        className={mergeClassName("text-sm print:hidden", className)}
        {...props}
      >
        <PopoverTitle>{label ?? words}</PopoverTitle>
        {children}
      </PopoverContent>
    );
  },
);

export interface GeneratedSurfaceOwnProps {
  /** Whether it shines. Default `true`. */
  active?: boolean | undefined;
  /** As at the label: half as bright once it is reviewed, and dark once a person has edited it. Default `"generated"`. */
  state?: State | undefined;
}

export type GeneratedSurfaceProps = GeneratedSurfaceOwnProps & PartProps<"div">;

/** A light at the top edge, stronger where the page is dark. */
const light = (color: string, at: number, percent: number) =>
  `radial-gradient(50% 3.5rem at ${at}% 0, color-mix(in oklab, ${color} calc(${percent}% * (1 + var(--glow-dark, 0))), transparent), transparent)`;

/**
 * A box with a faint light at its top edge, to go with a GeneratedLabel. With `render` a Card, an input
 * or a table's cell takes it on. It is decoration: the words are in the label.
 */
export const GeneratedSurface = forwardRef<HTMLElement, GeneratedSurfaceProps>(
  function GeneratedSurface({ active = true, state = "generated", ...props }, ref) {
    const isLit = active && state !== "edited";
    const strength = state === "reviewed" ? 0.5 : 1;
    return usePart("div", "generated-surface", "in-[.wireframe]:bg-none!", props, ref, {
      "data-active": isLit ? "" : undefined,
      "data-state": state,
      style: isLit
        ? {
            backgroundImage: [
              light(cobalt, 20, 10 * strength),
              light(coral, 60, 6 * strength),
              light(sun, 90, 6 * strength),
            ].join(),
          }
        : undefined,
    });
  },
);
