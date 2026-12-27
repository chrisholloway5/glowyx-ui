"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { Toggle as BaseToggle } from "@base-ui/react/toggle";
import { cn } from "cn";
import { SmilePlusIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useOptimisticValue } from "../../hooks/use-optimistic-value.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "./popover.js";
import { Toggle } from "./toggle.js";
import { ToggleGroup } from "./toggle-group.js";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip.js";

/** Something people can react with. */
export interface ReactionChoice {
  id: string;
  /** A character or a drawing. Screen readers get the name instead. */
  symbol: ReactNode;
  /** What it means, in a word. */
  name: string;
}

export interface ReactionItem extends Partial<ReactionChoice> {
  /** One of `choices`, or any other together with a `symbol` and a `name`. */
  id: string;
  /** How many people chose it, the visitor included. */
  count: number;
  /** Whether the visitor is one of them. Default `false`. */
  mine?: boolean | undefined;
  /** Names of others who chose it. There may be fewer than the count: the rest is told as a number. */
  people?: readonly string[] | undefined;
}

/** Who chose a reaction. */
export interface ReactionPeople {
  mine: boolean;
  names: readonly string[];
  /** How many more there are. */
  others: number;
}

/** All words that Reactions writes. `format` writes a number in the language of the counts. */
export interface ReactionsLabels {
  /** Names the button that opens the picker, and the picker. */
  add: string;
  /** Names a reaction. The count comes as it is shown, such as "1.2K". */
  reaction: (reaction: { name: string; count: string }) => string;
  /** Says who chose a reaction. */
  people: (people: ReactionPeople, format: (value: number) => string) => string;
  /** Names the button that shows those beyond `max`. */
  more: (count: number) => string;
  /** Names the button of the summary. `format` writes the total as it is shown there. */
  summary: (total: number, format: (value: number) => string) => string;
  /** What a screen reader says when a reaction wasn't saved. */
  failed: (name: string) => string;
}

const defaultLabels: ReactionsLabels = {
  add: "Add a reaction",
  reaction: ({ name, count }) => `${name}, ${count}`,
  people: ({ mine, names, others }, format) => {
    const all = [...(mine ? ["You"] : []), ...names];
    if (others > 0) all.push(others === 1 ? "1 other" : `${format(others)} others`);
    const last = all.pop() ?? "";
    return all.length > 0 ? `${all.join(", ")} and ${last}` : last;
  },
  more: (count) => `Show ${count} more`,
  summary: (total, format) => (total === 1 ? "1 reaction" : `${format(total)} reactions`),
  failed: (name) => `${name} was not saved`,
};

// ---- The drawings.

const inks = {
  face: "[--reactions-fill:--theme(--color-warning)] [--reactions-ink:--theme(--color-warning-foreground)]",
  blue: "[--reactions-fill:--theme(--color-primary)]",
  red: "[--reactions-fill:--theme(--color-destructive)]",
};
const fill = "var(--reactions-fill)";
const ink = "var(--reactions-ink)";
const line = { fill: "none", stroke: ink, strokeWidth: 1.8, strokeLinecap: "round" } as const;

function Drawing({ look, children }: { look: keyof typeof inks; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      data-slot="reaction-drawing"
      className={cn("size-[1.15em]", inks[look])}
    >
      {children}
    </svg>
  );
}
const face = <circle cx="12" cy="12" r="10.5" fill={fill} />;
const eyes = (
  <>
    <circle cx="8.4" cy="9.6" r="1.5" fill={ink} />
    <circle cx="15.6" cy="9.6" r="1.5" fill={ink} />
  </>
);

/** What people can react with when `choices` names nothing else. */
export const defaultReactions: readonly ReactionChoice[] = [
  {
    id: "like",
    name: "Like",
    symbol: (
      <Drawing look="blue">
        <rect x="1.5" y="10" width="5" height="11.5" rx="1.5" fill={fill} />
        <path
          fill={fill}
          d="M8.2 10.6 12 3c.4-.9 1.2-1.4 2.1-1.4 1.6 0 2.7 1.5 2.3 3L15.2 9h4.9c1.7 0 2.8 1.6 2.4 3.1l-2 7.1c-.3 1.4-1.4 2.3-2.8 2.3H9.7c-.8 0-1.5-.7-1.5-1.5z"
        />
      </Drawing>
    ),
  },
  {
    id: "love",
    name: "Love",
    symbol: (
      <Drawing look="red">
        <path
          fill={fill}
          d="M12 21.8C5 17.2 1.3 13.4 1.3 8.7c0-3.4 2.6-5.9 5.7-5.9 2 0 3.9 1.1 5 2.9 1.1-1.8 3-2.9 5-2.9 3.1 0 5.7 2.5 5.7 5.9 0 4.7-3.7 8.5-10.7 13.1z"
        />
      </Drawing>
    ),
  },
  {
    id: "laugh",
    name: "Laugh",
    symbol: (
      <Drawing look="face">
        {face}
        <path {...line} d="M6.4 10.2c.7-1.7 3-1.7 3.7 0M13.9 10.2c.7-1.7 3-1.7 3.7 0" />
        <path fill={ink} d="M6.3 13h11.4c.3 0 .5.3.5.6a6.2 6.2 0 0 1-12.4 0c0-.3.2-.6.5-.6z" />
      </Drawing>
    ),
  },
  {
    id: "wow",
    name: "Wow",
    symbol: (
      <Drawing look="face">
        {face}
        {eyes}
        <ellipse cx="12" cy="16" rx="2.5" ry="3.1" fill={ink} />
      </Drawing>
    ),
  },
  {
    id: "sad",
    name: "Sad",
    symbol: (
      <Drawing look="face">
        {face}
        {eyes}
        <path {...line} d="M8 17.4c1.7-2.6 6.3-2.6 8 0" />
      </Drawing>
    ),
  },
  {
    id: "thanks",
    name: "Thanks",
    symbol: (
      <Drawing look="face">
        <path
          fill={fill}
          d="M11.4 3.2c0-1.4-1.7-1.8-2.2-.5L6.4 11l-4 5.6c-.3.4-.2.9.1 1.2l3.7 3.7c.4.4 1 .4 1.4 0l3-3.2c.5-.6.8-1.3.8-2zM12.6 3.2c0-1.4 1.7-1.8 2.2-.5l2.8 8.3 4 5.6c.3.4.2.9-.1 1.2l-3.7 3.7c-.4.4-1 .4-1.4 0l-3-3.2c-.5-.6-.8-1.3-.8-2z"
        />
      </Drawing>
    ),
  },
];

// ---- One reaction.

type Size = "sm" | "md";
type Variant = "pill" | "plain";

const pillClasses = {
  base: [
    "inline-flex shrink-0 select-none items-center justify-center rounded-full border border-transparent font-medium text-foreground tabular-nums leading-none [-webkit-touch-callout:none]",
    "transition-[color,background-color,border-color,opacity,box-shadow] duration-150 motion-reduce:transition-none",
  ].join(" "),
  button: [
    "cursor-(--glowyx-cursor-action,pointer) focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
    "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50 forced-colors:border-[ButtonBorder] forced-colors:data-disabled:border-[GrayText] forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
  ].join(" "),
  variant: { pill: "bg-muted", plain: "bg-transparent" },
  hover: "not-data-disabled:hover:border-input not-data-disabled:hover:text-foreground",
  // A line as well, since the tint alone is too faint.
  mine: "border-(color:--glowyx-reactions-fill,--theme(--color-primary)) bg-(--glowyx-reactions-fill,--theme(--color-primary))/12 not-data-disabled:hover:border-(color:--glowyx-reactions-fill,--theme(--color-primary))",
  // A fill of the system's, since the tint is gone there.
  mineForced:
    "forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none",
  size: {
    sm: "h-(--glowyx-reactions-height,--spacing(6)) min-w-8 gap-1 px-2 text-xs",
    md: "h-(--glowyx-reactions-height,--spacing(7)) min-w-9 gap-1.5 px-2.5 text-[0.8125rem]",
  },
  symbol: { sm: "text-sm", md: "text-base" },
};

/** `1234` as "1.2K", and in full for names. */
function useCounts(locale: Intl.LocalesArgument | undefined) {
  const language = useFormatLocale(locale);
  return useMemo(() => {
    const short = new Intl.NumberFormat(language, {
      notation: "compact",
      maximumFractionDigits: 1,
    });
    const full = new Intl.NumberFormat(language);
    return {
      short: (count: number) => (count > 999 ? short : full).format(count),
      full: (count: number) => full.format(count),
    };
  }, [language]);
}

/** Shown at most, so that a popup stays one that is read at a glance. */
const NAMES = 10;

/** "You, Ana Silva and 4 others", or nothing where nobody is known by name. */
function sentence(
  { count, mine = false, people = [] }: Pick<ReactionItem, "count" | "mine" | "people">,
  labels: ReactionsLabels,
  format: (value: number) => string,
): string | undefined {
  const names = people.slice(0, NAMES);
  if (count < 1 || (!mine && names.length === 0)) return undefined;
  const others = Math.max(0, count - Number(mine) - names.length);
  return labels.people({ mine, names, others }, format);
}

export interface ReactionButtonOwnProps {
  /** A character or a drawing. */
  symbol: ReactNode;
  /** What it means. Screen readers read this and the count. */
  name: string;
  /** How many people chose it, the visitor included. Over 999 it is short: 1.2K. */
  count: number;
  /** Whether the visitor chose it. Default `false`. */
  pressed?: boolean | undefined;
  onPressedChange?: ((pressed: boolean) => void) | undefined;
  /** Names of others who chose it. They show on hover, on focus and after a long press. */
  people?: readonly string[] | undefined;
  /** 24 or 28 px high. Default `"md"`. */
  size?: Size | undefined;
  /** A grey pill, or no box until it is one's own. Default `"pill"`. */
  variant?: Variant | undefined;
  /** Shows it without a button. Default `false`. */
  readOnly?: boolean | undefined;
  disabled?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<ReactionsLabels> | undefined;
  /** The language of the count. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
}

export type ReactionButtonProps = Omit<
  ComponentPropsWithoutRef<"button">,
  keyof ReactionButtonOwnProps | "children" | "value"
> &
  ReactionButtonOwnProps;

/** How long a finger rests on a reaction before the names show, in ms. */
const REST = 450;

/** A reaction with its count: a toggle button. */
export const ReactionButton = forwardRef<HTMLButtonElement, ReactionButtonProps>(
  function ReactionButton(
    {
      symbol,
      name,
      count,
      pressed = false,
      onPressedChange,
      people,
      size = "md",
      variant = "pill",
      readOnly = false,
      disabled,
      labels,
      locale,
      className,
      ...props
    },
    ref,
  ) {
    const id = useId();
    const counts = useCounts(locale);
    const reduced = useReducedMotion();
    const words = { ...defaultLabels, ...labels };
    const [open, setOpen] = useState(false);
    const drawn = useRef<HTMLSpanElement>(null);
    const rest = useRef<ReturnType<typeof setTimeout>>(undefined);
    const rested = useRef(false);
    useEffect(() => () => clearTimeout(rest.current), []);
    // The names that a finger has called up stay when it is lifted, until it touches something else. An iPhone tells
    // the tooltip nothing of a tap beside everything that can be pressed.
    useEffect(() => {
      if (!open) return;
      const button = drawn.current?.closest("button");
      const page = drawn.current?.ownerDocument ?? document;
      const close = ({ pointerType, target }: PointerEvent) => {
        if (pointerType !== "mouse" && !button?.contains(target as Node)) setOpen(false);
      };
      page.addEventListener("pointerdown", close, true);
      return () => page.removeEventListener("pointerdown", close, true);
    }, [open]);

    // As it is written, since whoever speaks to the computer says what they see.
    const label = words.reaction({ name, count: counts.short(count) });
    const who = sentence({ count, mine: pressed, people }, words, counts.full);
    const classes = cn(
      pillClasses.base,
      pillClasses.variant[variant],
      pillClasses.size[size],
      !readOnly && [pillClasses.button, pillClasses.hover],
      pressed && [pillClasses.mine, pillClasses.mineForced],
      className,
    );
    const content = (
      <>
        <span
          ref={drawn}
          aria-hidden="true"
          data-slot="reaction-symbol"
          className={cn(
            "inline-flex shrink-0 items-center justify-center leading-none",
            pillClasses.symbol[size],
          )}
        >
          {symbol}
        </span>
        <span aria-hidden="true" suppressHydrationWarning>
          {counts.short(count)}
        </span>
      </>
    );

    if (readOnly) {
      return (
        <Tooltip disabled={!who}>
          <TooltipTrigger
            ref={ref}
            render={<span />}
            data-slot="reaction-button"
            data-readonly=""
            data-pressed={pressed ? "" : undefined}
            className={cn("relative", classes)}
            {...(props as object)}
          >
            {content}
            <span data-slot="reaction-text" className="sr-only" suppressHydrationWarning>
              {who ? `${label}, ${who}` : label}
            </span>
          </TooltipTrigger>
          <TooltipContent>{who}</TooltipContent>
        </Tooltip>
      );
    }

    const stop = () => clearTimeout(rest.current);
    const own: ComponentPropsWithoutRef<"button"> = {
      onPointerDown: (event) => {
        rested.current = false;
        stop();
        if (event.pointerType === "mouse" || !who) return;
        rest.current = setTimeout(() => {
          rested.current = true;
          setOpen(true);
        }, REST);
      },
      onPointerUp: stop,
      onPointerCancel: stop,
      onPointerLeave: stop,
      onContextMenu: (event) => {
        // What a long press on a phone would open, over the names.
        if (rested.current) event.preventDefault();
      },
      onClickCapture: (event) => {
        // The end of a long press is no press. One with the keyboard has no `detail`.
        if (!rested.current || event.detail === 0) return;
        rested.current = false;
        event.preventDefault();
        event.stopPropagation();
      },
    };

    return (
      <Tooltip open={open && who !== undefined} onOpenChange={setOpen}>
        <TooltipTrigger
          closeOnClick={false}
          render={
            <BaseToggle
              ref={ref}
              pressed={pressed}
              disabled={disabled}
              onPressedChange={(next) => {
                onPressedChange?.(next);
                if (!next || reduced) return;
                drawn.current?.animate?.(
                  [
                    { transform: "scale(1)" },
                    { transform: "scale(1.4)", offset: 0.4 },
                    { transform: "scale(1)" },
                  ],
                  { duration: 260, easing: "ease-out" },
                );
              }}
            />
          }
          // eslint-disable-next-line -- it wants what an earlier render or an event left there
          {...mergeProps<"button">(own, props)}
          data-slot="reaction-button"
          data-variant={variant}
          data-size={size}
          aria-label={label}
          suppressHydrationWarning
          aria-describedby={who && `${id}-people`}
          className={classes}
        >
          {content}
          {who && (
            <span id={`${id}-people`} hidden suppressHydrationWarning>
              {who}
            </span>
          )}
        </TooltipTrigger>
        <TooltipContent>{who}</TooltipContent>
      </Tooltip>
    );
  },
);

// ---- The picker.

export interface ReactionAddOwnProps {
  /** What to choose from. Default: like, love, laugh, wow, sad and thanks. */
  choices?: readonly ReactionChoice[] | undefined;
  /** The ids that the visitor has chosen. */
  value?: readonly string[] | undefined;
  /** Called with what was pressed, and whether the visitor has chosen it now. */
  onToggle?: ((choice: ReactionChoice, mine: boolean) => void) | undefined;
  /** One reaction for each person. Default `false`. */
  single?: boolean | undefined;
  /** 24 or 28 px high. Default `"md"`. */
  size?: Size | undefined;
  /** Default `"pill"`. */
  variant?: Variant | undefined;
  /** Names the button and the picker. Default `"Add a reaction"`. */
  label?: string | undefined;
  /** Draws a picker of your own in the popover, such as one of all emoji. Call `choose` with the choice. */
  renderPicker?: ((choose: (choice: ReactionChoice) => void) => ReactNode) | undefined;
}

export type ReactionAddProps = Omit<
  ComponentPropsWithoutRef<"button">,
  keyof ReactionAddOwnProps | "children"
> &
  ReactionAddOwnProps;

/** The button with the small face, and the picker it opens. */
export const ReactionAdd = forwardRef<HTMLButtonElement, ReactionAddProps>(function ReactionAdd(
  {
    choices = defaultReactions,
    value = [],
    onToggle,
    single = false,
    size = "md",
    variant = "pill",
    label = defaultLabels.add,
    renderPicker,
    className,
    ...props
  },
  ref,
) {
  const [open, setOpen] = useState(false);
  const choose = (choice: ReactionChoice) => {
    setOpen(false);
    onToggle?.(choice, !value.includes(choice.id));
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        ref={ref}
        data-slot="reaction-add"
        aria-label={label}
        className={cn(
          pillClasses.base,
          pillClasses.button,
          pillClasses.variant[variant],
          pillClasses.size[size],
          "text-muted-foreground data-popup-open:text-foreground",
          pillClasses.hover,
          "px-1.5",
          className,
        )}
        {...props}
      >
        <SmilePlusIcon
          aria-hidden="true"
          data-slot="reaction-add-icon"
          className={size === "sm" ? "size-3.5" : "size-4"}
        />
      </PopoverTrigger>
      <PopoverContent
        aria-label={label}
        className="w-auto max-w-[min(18rem,var(--available-width))] p-1.5"
      >
        {renderPicker ? (
          renderPicker(choose)
        ) : (
          <ToggleGroup
            aria-label={label}
            multiple={!single}
            size="icon"
            value={value.filter((id) => choices.some((choice) => choice.id === id))}
            onValueChange={(next) => {
              // With `single`, a new one also takes the last one out.
              const added = choices.find(({ id }) => next.includes(id) && !value.includes(id));
              const choice =
                added ?? choices.find(({ id }) => value.includes(id) && !next.includes(id));
              if (choice) choose(choice);
            }}
            className="gap-1"
          >
            {choices.map(({ id, symbol, name }) => (
              <Toggle key={id} value={id} aria-label={name} title={name} className="text-xl">
                <span
                  aria-hidden="true"
                  data-slot="reaction-symbol"
                  className="inline-flex leading-none"
                >
                  {symbol}
                </span>
              </Toggle>
            ))}
          </ToggleGroup>
        )}
      </PopoverContent>
    </Popover>
  );
});

// ---- All of them.

export interface ReactionsOwnProps {
  /** What they are about, for screen readers: "Reactions to Ana's comment". */
  label: string;
  /** The reactions so far. */
  items: readonly ReactionItem[];
  /**
   * Saves the visitor's choice. It shows at once; if the promise is rejected, it goes back. Of fast
   * presses only the last is sent. With `single`, a new choice takes the place of the last one, and this
   * is called for the new one alone. Without it, nobody can react.
   */
  onToggle?: ((id: string, mine: boolean) => unknown) | undefined;
  /** What the picker offers. Default: like, love, laugh, wow, sad and thanks. */
  choices?: readonly ReactionChoice[] | undefined;
  /** One reaction for each person. Default `false`. */
  single?: boolean | undefined;
  /** So many reactions are shown. The rest is behind a button. Default 8. */
  max?: number | undefined;
  /** 24 or 28 px high. Default `"md"`. */
  size?: Size | undefined;
  /**
   * `"summary"` joins the most frequent three and the sum, and lists all of them in a popover. It has
   * no buttons to react with. Default `"pill"`.
   */
  variant?: Variant | "summary" | undefined;
  /** Whether there is a button that adds a reaction. Default `true`. */
  showAdd?: boolean | undefined;
  /** Draws a picker of your own in the popover. Call `choose` with the choice. */
  renderPicker?: ReactionAddOwnProps["renderPicker"] | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /** Shows the reactions without buttons. Default `false`. */
  readOnly?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<ReactionsLabels> | undefined;
  /** The language of the counts. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
}

export type ReactionsProps = Omit<PartProps<"div">, "children" | "onToggle"> & ReactionsOwnProps;

const sameSet = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id) => b.includes(id));
const sameOrder = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id, index) => id === b[index]);

/** How long after a finger the row stays as it is, in ms: long enough for a second press. */
const LINGER = 1500;

/** What the visitor chose, shown at once and sent behind the scenes. */
function useChoices(
  { items, onToggle, single = false }: ReactionsOwnProps,
  onFailure: (id: string) => void,
) {
  const saved = items.filter((item) => item.mine).map((item) => item.id);
  /** What the server had after the last answer, as long as `items` say nothing new. */
  const known = useRef({ saved, value: saved as readonly string[] });

  const choices = useOptimisticValue<readonly string[]>({
    value: saved,
    isEqual: sameSet,
    onCommit: (next) => {
      const before = sameSet(known.current.saved, saved) ? known.current.value : saved;
      const added = next.filter((id) => !before.includes(id));
      const removed = before.filter((id) => !next.includes(id));
      // The new one of a person who has only one says it all.
      const changes = [
        ...(single && added.length > 0 ? [] : removed).map((id) => ({ id, mine: false })),
        ...added.map((id) => ({ id, mine: true })),
      ];
      const answers = changes.map(async ({ id, mine }) => onToggle?.(id, mine));
      return Promise.allSettled(answers).then((results) => {
        const failed = changes.filter((_, index) => results[index]?.status === "rejected");
        const back = (value: readonly string[]) => {
          if (single && failed.length > 0) return sameSet(value, next) ? before : value;
          const kept = value.filter((id) => !failed.some((it) => it.id === id && it.mine));
          const again = failed
            .filter((it) => !it.mine && !kept.includes(it.id))
            .map(({ id }) => id);
          return [...kept, ...again];
        };
        const value = back(next);
        known.current = { saved, value };
        if (failed.length > 0) {
          // Also out of a choice that waits, or it would be sent along with the next one.
          choices.set(back);
          for (const { id } of failed) onFailure(id);
        }
        return { value };
      });
    },
  });
  return choices;
}

/**
 * Small reactions with their counts below a message, a comment or a post, and a button that adds one.
 * They keep the order in which they came, whatever the counts are.
 */
export const Reactions = forwardRef<HTMLDivElement, ReactionsProps>(
  function Reactions(allProps, forwardedRef) {
    const {
      label,
      items,
      onToggle,
      choices = defaultReactions,
      single = false,
      max = 8,
      size = "md",
      variant = "pill",
      showAdd = true,
      renderPicker,
      disabled,
      readOnly: givenReadOnly = false,
      labels,
      locale,
      ...props
    } = allProps;
    const words = { ...defaultLabels, ...labels };
    const readOnly = givenReadOnly || onToggle === undefined;
    const { announce, region } = useAnnounce();

    /** What was shown once, for one that is no longer among the items. */
    const memory = useRef(new Map<string, ReactionChoice>());
    const known = (id: string): ReactionChoice => {
      const item = items.find((item) => item.id === id);
      const choice = choices.find((choice) => choice.id === id) ?? memory.current.get(id);
      return {
        id,
        symbol: item?.symbol ?? choice?.symbol ?? id,
        name: item?.name ?? choice?.name ?? id,
      };
    };
    useIsomorphicLayoutEffect(() => {
      for (const { id } of items) memory.current.set(id, known(id));
    });

    const mine = useChoices(allProps, (id) => announce(words.failed(known(id).name)));
    const countOf = (id: string) => {
      const item = items.find((item) => item.id === id);
      return (item?.count ?? 0) + Number(mine.value.includes(id)) - Number(item?.mine ?? false);
    };

    // While somebody is at it, nothing goes away: the next one would slide under the finger.
    const [pointed, setPointed] = useState(false);
    const [focused, setFocused] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    useEffect(() => () => clearTimeout(timer.current), []);
    const held = pointed || focused;

    const [order, setOrder] = useState<readonly string[]>([]);
    const kept = order.filter((id) => countOf(id) > 0 || held);
    const fresh = [...items.map(({ id }) => id), ...mine.value].filter(
      (id, index, all) => !kept.includes(id) && all.indexOf(id) === index && countOf(id) > 0,
    );
    const ids = [...kept, ...fresh];
    if (!sameOrder(ids, order)) setOrder(ids);

    const [expanded, setExpanded] = useState(false);
    const visible = expanded ? ids : ids.slice(0, max);
    const root = useRef<HTMLElement>(null);
    const ref = useMergedRefs<HTMLElement>(forwardedRef as ForwardedRef<HTMLElement>, root);

    const toggle = (id: string) => {
      // Whoever chose it in the picker wants to see it.
      if (!visible.includes(id) && ids.length >= max) setExpanded(true);
      mine.set((last) => {
        if (last.includes(id)) return last.filter((other) => other !== id);
        return single ? [id] : [...last, id];
      });
    };

    const empty = ids.length === 0 && (variant === "summary" || readOnly || !showAdd);
    const summary = variant === "summary";
    const element = usePart(
      "div",
      "reactions",
      "relative flex min-w-0 flex-wrap items-center gap-(--glowyx-reactions-gap,--spacing(1.5))",
      mergeProps<"div">(
        // eslint-disable-next-line -- it wants what an earlier render or an event left there
        {
          onPointerEnter: () => {
            clearTimeout(timer.current);
            setPointed(true);
          },
          // Once more, because React 18 draws what comes of entering only after a click that follows at once.
          onPointerDown: () => setPointed(true),
          onPointerLeave: (event) => {
            clearTimeout(timer.current);
            if (event.pointerType === "mouse") setPointed(false);
            else timer.current = setTimeout(() => setPointed(false), LINGER);
          },
          onFocus: (event) => setFocused(event.target.matches(":focus-visible")),
          onBlur: (event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
          },
        },
        {
          ...(props as ComponentPropsWithoutRef<"div">),
          children: summary ? (
            <Summary
              label={label}
              words={words}
              size={size}
              locale={locale}
              items={ids.map((id) => ({
                // eslint-disable-next-line -- it wants what an earlier render or an event left there
                ...known(id),
                count: countOf(id),
                mine: mine.value.includes(id),
                people: items.find((item) => item.id === id)?.people,
              }))}
            />
          ) : (
            <TooltipProvider>
              {/* eslint-disable-next-line -- it wants what an earlier render or an event left there */}
              {visible.map((id) => (
                <ReactionButton
                  key={id}
                  {...known(id)}
                  id={undefined}
                  count={countOf(id)}
                  pressed={mine.value.includes(id)}
                  onPressedChange={() => toggle(id)}
                  people={items.find((item) => item.id === id)?.people}
                  size={size}
                  variant={variant}
                  readOnly={readOnly}
                  disabled={disabled}
                  labels={labels}
                  locale={locale}
                />
              ))}
              {ids.length > visible.length && (
                <button
                  type="button"
                  data-slot="reactions-more"
                  aria-label={words.more(ids.length - visible.length)}
                  className={cn(
                    pillClasses.base,
                    pillClasses.button,
                    pillClasses.variant[variant],
                    pillClasses.size[size],
                    pillClasses.hover,
                    "text-muted-foreground",
                  )}
                  onClick={() => {
                    flushSync(() => setExpanded(true));
                    // The button is gone, and the focus would be with it.
                    const all = root.current?.querySelectorAll<HTMLElement>(
                      "[data-slot=reaction-button]",
                    );
                    all?.[visible.length]?.focus({ preventScroll: true });
                  }}
                >
                  {/* Or a page from right to left writes "3+". */}
                  <span dir="ltr">+{ids.length - visible.length}</span>
                </button>
              )}
              {showAdd && !readOnly && (
                <ReactionAdd
                  choices={choices}
                  value={mine.value}
                  onToggle={(choice) => {
                    memory.current.set(choice.id, choice);
                    toggle(choice.id);
                  }}
                  single={single}
                  size={size}
                  variant={variant}
                  label={words.add}
                  renderPicker={renderPicker}
                  disabled={disabled}
                />
              )}
              {region}
            </TooltipProvider>
          ),
        },
      ),
      ref as ForwardedRef<HTMLElement>,
      {
        role: "group",
        "aria-label": label,
        "data-variant": variant,
        "data-size": size,
      },
    );
    return empty ? null : element;
  },
);

interface SummaryProps {
  label: string;
  words: ReactionsLabels;
  size: Size;
  locale: Intl.LocalesArgument | undefined;
  items: readonly (ReactionChoice & ReactionItem)[];
}

function Summary({ label, words, size, locale, items }: SummaryProps) {
  const counts = useCounts(locale);
  const total = items.reduce((sum, { count }) => sum + count, 0);
  const most = [...items].sort((a, b) => b.count - a.count);
  return (
    <Popover>
      <PopoverTrigger
        data-slot="reactions-summary"
        aria-label={words.summary(total, counts.short)}
        className={cn(
          pillClasses.base,
          pillClasses.button,
          pillClasses.size[size],
          "-mx-1 px-1 text-muted-foreground hover:text-foreground",
        )}
        suppressHydrationWarning
      >
        <span data-slot="reactions-symbols" aria-hidden="true" className="flex items-center">
          {most.slice(0, 3).map(({ id, symbol }, index) => (
            <span
              key={id}
              data-slot="reaction-symbol"
              style={{ zIndex: 3 - index }}
              className={cn(
                "relative flex items-center justify-center rounded-full bg-background ring-2 ring-background not-first:-ms-0.5",
                pillClasses.symbol[size],
              )}
            >
              {symbol}
            </span>
          ))}
        </span>
        <span aria-hidden="true" suppressHydrationWarning>
          {counts.short(total)}
        </span>
      </PopoverTrigger>
      <PopoverContent className="w-64" align="start">
        <PopoverTitle>{label}</PopoverTitle>
        <ul data-slot="reactions-list" className="m-0 flex list-none flex-col gap-2 p-0">
          {most.map(({ id, symbol, name, ...item }) => {
            const who = sentence(item, words, counts.full);
            return (
              <li key={id} data-slot="reactions-list-item" className="flex gap-2.5 text-sm">
                <span
                  data-slot="reaction-symbol"
                  aria-hidden="true"
                  className="flex h-5 shrink-0 items-center text-base leading-none"
                >
                  {symbol}
                </span>
                <span data-slot="reaction-text" className="min-w-0 flex-1">
                  {name}
                  {who && (
                    <span
                      data-slot="reaction-people"
                      className="block text-muted-foreground text-xs"
                    >
                      {who}
                    </span>
                  )}
                </span>
                <span
                  data-slot="reaction-count"
                  className="shrink-0 text-muted-foreground tabular-nums"
                >
                  {counts.full(item.count)}
                </span>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
