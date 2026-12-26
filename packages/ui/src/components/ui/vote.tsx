"use client";

import { Toggle as BaseToggle } from "@base-ui/react/toggle";
import { cn } from "cn";
import { ArrowBigDownIcon, ArrowBigUpIcon } from "lucide-react";
import { forwardRef, type ReactNode, useEffect, useId, useMemo, useRef, useState } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useOptimisticValue } from "../../hooks/use-optimistic-value.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { ThumbToggleIcon } from "../icons/favorite-icons.js";
import { InlineMessage } from "./inline-message.js";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "./popover.js";

/** Up, down, or none. */
export type VoteValue = 1 | -1 | 0;

export interface VoteLabels {
  /** The names of the two buttons with `down`. Default "Vote up" and "Vote down". */
  up: string;
  down: string;
  /** The sum in words, for screen readers. Default "42 votes" and "1 vote". */
  votes: (count: number, written: string) => string;
  /** Takes the place of the sum with `hideCount="until-voted"`. Default "the votes show once you have voted". */
  hidden: string;
  /** The visitor's own vote, where there are no buttons. Default "you voted up" and "you voted down". */
  votedUp: string;
  votedDown: string;
  /** Shown when saving has failed. A function gets what was thrown. Default "Your vote was not saved. Try again." */
  failed: string | ((error: unknown) => string);
}

const english: VoteLabels = {
  up: "Vote up",
  down: "Vote down",
  votes: (count, written) => `${written} ${Math.abs(count) === 1 ? "vote" : "votes"}`,
  hidden: "the votes show once you have voted",
  votedUp: "you voted up",
  votedDown: "you voted down",
  failed: "Your vote was not saved. Try again.",
};

export interface VoteOwnProps {
  /** What a vote is for, in a list different for each: "Vote for: shared calendar". */
  label: string;
  /** The visitor's vote as your server has it: 1 is up, -1 down, 0 none. */
  value?: VoteValue | undefined;
  /** The visitor's vote at the start. Default `0`. */
  defaultValue?: VoteValue | undefined;
  /** The sum as your server has it, the vote in `value` included. A new vote moves it at once. Without it no number shows. */
  count?: number | null | undefined;
  /** The sum at the start, which the component then moves itself. With `defaultValue` it has that vote in it. */
  defaultCount?: number | undefined;
  /**
   * Saves a vote. Return a promise: the vote and the sum show at once, and go back with a message when the promise is
   * rejected. While one is on its way, only the last press is kept.
   */
  onValueChange?: ((value: VoteValue) => unknown) | undefined;
  /** Whether people can also vote against it. Default `false`. */
  down?: boolean | undefined;
  /** The number below the arrow, or beside it. Default `"stacked"`. */
  layout?: "stacked" | "row" | undefined;
  /** Default `"outline"`. */
  variant?: "outline" | "ghost" | "soft" | undefined;
  /** The height in a row: `sm` 32px, `md` 40px, `lg` 44px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Default `"arrow"`. */
  icon?: "arrow" | "thumb" | undefined;
  /** Shows no sum until the visitor has voted, so that others don't sway them, or never. */
  hideCount?: "until-voted" | "always" | undefined;
  /** How the sum is written. Default: shortened, so that 1,234 is 1.2K. */
  format?: Intl.NumberFormatOptions | undefined;
  /** Default: the visitor's, once the page is awake, and en-US until then. */
  locale?: Intl.LocalesArgument | undefined;
  /** Shows the sum and the visitor's own vote without buttons. Default `false`. */
  readOnly?: boolean | undefined;
  /** Dims it and takes it out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** Why the visitor can't vote, such as "Sign in to vote". A press then shows this and doesn't vote. */
  reason?: ReactNode | undefined;
  /** The words, for another language. */
  labels?: Partial<VoteLabels> | undefined;
}

export type VoteProps = VoteOwnProps & Omit<PartProps<"div">, keyof VoteOwnProps | "children">;

type Size = NonNullable<VoteOwnProps["size"]>;
type Layout = NonNullable<VoteOwnProps["layout"]>;

const variants = {
  outline:
    "border-input bg-background shadow-xs data-[value=down]:bg-muted data-[value=up]:border-(color:--glowyx-vote-fill,--theme(--color-primary)) data-[value=up]:bg-(--glowyx-vote-fill,--theme(--color-primary))/12",
  ghost: "border-transparent",
  soft: "border-transparent bg-muted data-[value=down]:bg-[color-mix(in_oklab,var(--muted)_88%,var(--foreground))] data-[value=up]:bg-(--glowyx-vote-fill,--theme(--color-primary))/12",
};

const layouts = {
  row: "rounded-(--glowyx-vote-radius,var(--glowyx-radius-control,calc(var(--radius)*4)))",
  stacked:
    "h-fit flex-col rounded-[min(var(--glowyx-vote-radius,var(--glowyx-radius-control,calc(var(--radius)*4))),--spacing(4))]",
};

const rows = {
  sm: "h-(--glowyx-control-sm,--spacing(8)) text-(length:--glowyx-control-text-sm,0.8125rem)",
  md: "h-(--glowyx-control-md,--spacing(10)) text-(length:--glowyx-control-text-md,--theme(--text-sm))",
  lg: "h-(--glowyx-control-lg,--spacing(11)) text-(length:--glowyx-control-text-lg,--theme(--text-base))",
};
// As wide as "12.4K", so that they stand in line in a list.
const columns = { sm: "min-w-10 text-xs", md: "min-w-12 text-sm", lg: "min-w-14 text-base" };

/** The room around an icon and the number that stand together, in one button or in none. */
const together = {
  row: { sm: "gap-1 ps-2 pe-2.5", md: "gap-1.5 ps-2.5 pe-3.5", lg: "gap-2 ps-3 pe-4" },
  stacked: { sm: "px-1.5 py-1", md: "gap-0.5 px-1.5 py-1.5", lg: "gap-0.5 px-2 py-2" },
};
/** One of two buttons, with the number between them. */
const apart = {
  row: { sm: "w-8", md: "w-10", lg: "w-11" },
  stacked: { sm: "h-7", md: "h-8", lg: "h-9" },
};

const buttonClasses = [
  "relative inline-flex shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-[inherit]",
  "transition-[color,background-color] duration-150 motion-reduce:transition-none",
  "focus-visible:z-1 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
  "not-disabled:hover:bg-foreground/6 not-disabled:active:bg-foreground/12 not-disabled:not-aria-pressed:hover:text-foreground",
  "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-50 forced-colors:disabled:text-[GrayText] forced-colors:disabled:opacity-100",
].join(" ");

/** The colour of a side. The number has its own. */
const inkOf = (side: 1 | -1, isOn: boolean) =>
  isOn ? (side > 0 ? "text-primary" : "text-foreground") : "text-muted-foreground";

const iconSizes = { sm: "size-4", md: "size-5", lg: "size-6" };

interface IconProps {
  icon: "arrow" | "thumb";
  side: 1 | -1;
  isOn: boolean;
  size: Size;
}

/** Filled where it is chosen, so that it isn't told by its colour alone. */
function SideIcon({ icon, side, isOn, size }: IconProps) {
  if (icon === "thumb") {
    return <ThumbToggleIcon direction={side > 0 ? "up" : "down"} on={isOn} size={size} />;
  }
  const Arrow = side > 0 ? ArrowBigUpIcon : ArrowBigDownIcon;
  return (
    <Arrow
      aria-hidden="true"
      data-slot="vote-icon"
      className={cn(
        "shrink-0 transition-[fill] duration-150 motion-reduce:transition-none",
        iconSizes[size],
        isOn ? "fill-current" : "fill-transparent",
      )}
    />
  );
}

const noteClasses = "w-max max-w-[min(20rem,var(--available-width))] px-3 py-2 text-sm";

interface SideProps extends IconProps {
  /** The name of one of two. Without it, what is in it names it. */
  name?: string | undefined;
  describedBy?: string | undefined;
  isDisabled: boolean;
  reason: ReactNode;
  onPress: (isOn: boolean) => void;
  className: string;
  children?: ReactNode | undefined;
}

function Side({
  name,
  describedBy,
  isDisabled,
  reason,
  onPress,
  className,
  children,
  ...icon
}: SideProps) {
  const { side, isOn } = icon;
  const own = {
    "data-slot": side > 0 ? "vote-up" : "vote-down",
    "aria-label": name,
    "aria-describedby": describedBy,
    className: cn(buttonClasses, inkOf(side, isOn), className),
  };
  const content = (
    <>
      <SideIcon {...icon} />
      {children}
    </>
  );
  if (reason) {
    return (
      <Popover>
        <PopoverTrigger {...own} aria-pressed={isOn || undefined}>
          {content}
        </PopoverTrigger>
        <PopoverContent data-slot="vote-reason" className={noteClasses}>
          <PopoverTitle render={<div />} className="font-normal">
            {reason}
          </PopoverTitle>
        </PopoverContent>
      </Popover>
    );
  }
  return (
    <BaseToggle {...own} pressed={isOn} disabled={isDisabled} onPressedChange={onPress}>
      {content}
    </BaseToggle>
  );
}

/** Writes numbers with a real minus sign, for which many languages have a hyphen in Intl. */
function writer(locale: Intl.LocalesArgument, options: Intl.NumberFormatOptions) {
  const format = new Intl.NumberFormat(locale, options);
  return (number: number) =>
    format
      .formatToParts(number)
      .map(({ type, value }) => (type === "minusSign" ? value.replace("-", "−") : value))
      .join("");
}

const isPromise = (answer: unknown): answer is PromiseLike<unknown> =>
  typeof (answer as PromiseLike<unknown> | null)?.then === "function";

/** Votes for an idea, an answer or a comment, with their sum: only up, or up and down. */
export const Vote = forwardRef<HTMLElement, VoteProps>(function Vote(
  {
    label,
    value,
    defaultValue = 0,
    count,
    defaultCount,
    onValueChange,
    down = false,
    layout = "stacked",
    variant = "outline",
    size = "md",
    icon = "arrow",
    hideCount,
    format,
    locale,
    readOnly = false,
    disabled = false,
    reason,
    labels,
    ...props
  },
  ref,
) {
  const root = useRef<HTMLElement>(null);
  const wholeId = useId();
  const words = { ...english, ...labels };
  const { announce, region } = useAnnounce({ delay: 100 });

  const [start] = useState({ value: defaultValue, count: defaultCount });
  const saved = value ?? start.value;
  const latest = useRef(saved);
  useIsomorphicLayoutEffect(() => {
    latest.current = saved;
  });
  const vote = useOptimisticValue<VoteValue>({
    value: saved,
    onCommit: async (next) => {
      const answer = onValueChange?.(next);
      if (isPromise(answer)) {
        await answer;
      } else if (value !== undefined) {
        // An owner who holds the value and returns no promise may refuse, and open a sign-in instead. A moment later the
        // props tell.
        await new Promise((resolve) => setTimeout(resolve));
        return { value: latest.current };
      }
      return undefined;
    },
  });
  const mine = vote.value;

  const given = count === undefined ? start.count : count;
  // A sum that comes without a `value` has the vote in it that showed when it came.
  const [seen, setSeen] = useState({ given, mine });
  if (!Object.is(seen.given, given)) setSeen({ given, mine });
  const others =
    (given ?? Number.NaN) - (value ?? (Object.is(seen.given, given) ? seen.mine : mine));
  const sum = others + mine;
  const hasCount = Number.isFinite(sum) && hideCount !== "always";
  const isHidden = hasCount && hideCount === "until-voted" && mine === 0 && !readOnly;

  const language = useFormatLocale(locale);
  const write = useMemo(
    () => writer(language, { notation: "compact", ...format }),
    [language, format],
  );
  const shown = hasCount ? write(sum) : "";
  const whole =
    hasCount && Math.abs(sum) > 999
      ? writer(language, {
          numberingSystem: format?.numberingSystem,
          signDisplay: format?.signDisplay,
        })(sum)
      : shown;

  const [wanted, setWanted] = useState<VoteValue>(0);
  // It may have become what was wanted in another way, and then there is nothing to say.
  const failed = vote.error !== null && mine !== wanted;
  const message = !failed
    ? ""
    : typeof words.failed === "function"
      ? words.failed(vote.error)
      : words.failed;
  const [closed, setClosed] = useState<unknown>(null);
  useEffect(() => {
    if (message) announce(message);
  }, [message, announce]);

  const press = (side: 1 | -1) => (isOn: boolean) => {
    const next = isOn ? side : 0;
    setWanted(next);
    vote.set(next);
  };
  const isPair = down && !readOnly;
  // A number that is short is read as it is seen, or nobody could press the button by saying it.
  const isShort = !down && !readOnly && !isHidden && whole !== shown;
  const said = isHidden ? words.hidden : hasCount && words.votes(sum, isShort ? shown : whole);
  const text = [
    !isPair && label,
    said,
    readOnly && mine !== 0 && (mine > 0 ? words.votedUp : words.votedDown),
  ];

  const number = (
    <>
      {hasCount && (
        <span
          data-slot="vote-count"
          aria-hidden="true"
          // On its own from the text around: "12 mil" in a right-to-left page.
          dir="auto"
          // The sums that a press can lead to keep their room, so that nothing moves under the finger.
          data-more={write(others + 1)}
          data-less={write(down ? others - 1 : others)}
          className={cn(
            "inline-grid justify-items-center leading-tight before:invisible before:h-0 before:overflow-hidden before:content-[attr(data-more)] after:invisible after:h-0 after:overflow-hidden after:content-[attr(data-less)]",
            isHidden ? "text-muted-foreground" : "text-foreground",
            isPair && layout === "row" && "min-w-[2ch]",
            isPair && layout === "stacked" && "px-1",
          )}
          suppressHydrationWarning
        >
          {isHidden ? "•" : shown}
        </span>
      )}
      <span data-slot="vote-text" className="sr-only" suppressHydrationWarning>
        {text.filter(Boolean).join(", ")}
      </span>
      {isShort && (
        <span id={wholeId} hidden suppressHydrationWarning>
          {whole}
        </span>
      )}
    </>
  );

  // With no number below it, an arrow is a round button.
  const shape: Layout = !down && !hasCount ? "row" : layout;
  const side = (way: 1 | -1, children?: ReactNode) => (
    <Side
      {...{ icon, size, side: way, isOn: mine === way, isDisabled: disabled, reason }}
      name={down ? (way > 0 ? words.up : words.down) : undefined}
      describedBy={isShort ? wholeId : undefined}
      onPress={press(way)}
      className={cn(
        shape === "row" ? "h-full" : "w-full flex-col",
        (down || !hasCount ? apart : together)[shape][size],
      )}
    >
      {children}
    </Side>
  );

  return usePart(
    "div",
    "vote",
    cn(
      // Holds hidden text, which would otherwise escape a box that scrolls.
      "relative inline-flex w-fit shrink-0 select-none items-center justify-center whitespace-nowrap border-(length:--glowyx-line,1px) align-middle font-medium tabular-nums",
      "transition-[background-color,border-color] duration-150 motion-reduce:transition-none",
      variants[variant],
      layouts[shape],
      (shape === "row" ? rows : columns)[size],
      readOnly && [together[shape][size], inkOf(mine > 0 ? 1 : -1, mine !== 0)],
    ),
    {
      ...props,
      children: (
        <>
          {readOnly ? (
            <>
              <SideIcon {...{ icon, size, side: mine < 0 ? -1 : 1, isOn: mine !== 0 }} />
              {number}
            </>
          ) : down ? (
            <>
              {side(1)}
              {number}
              {side(-1)}
            </>
          ) : (
            side(1, number)
          )}
          {/* Only then: a list may have a hundred votes. */}
          {failed && (
            <Popover
              open={closed !== vote.error}
              onOpenChange={(isOpen) => !isOpen && setClosed(vote.error)}
            >
              <PopoverContent
                data-slot="vote-failed"
                anchor={root}
                initialFocus={false}
                finalFocus={false}
                className={noteClasses}
              >
                <PopoverTitle render={<p />} className="font-normal">
                  <InlineMessage tone="error" size="md" toneLabel={null}>
                    {message}
                  </InlineMessage>
                </PopoverTitle>
              </PopoverContent>
            </Popover>
          )}
          {region}
        </>
      ),
    },
    useMergedRefs<HTMLElement>(ref, root),
    {
      ...(isPair && { role: "group", "aria-label": label }),
      "data-value": mine > 0 ? "up" : mine < 0 ? "down" : undefined,
      "data-layout": layout,
      "data-variant": variant,
      "data-size": size,
      "data-readonly": readOnly ? "" : undefined,
    },
  );
});
