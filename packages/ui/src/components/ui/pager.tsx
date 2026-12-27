"use client";

import { cn } from "cn";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import {
  Children,
  type CSSProperties,
  createContext,
  forwardRef,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { paginationRange } from "../../lib/pagination-range.js";
import { Button } from "./button.js";
import { Input } from "./input.js";
import {
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationList,
} from "./pagination.js";
import {
  Select,
  SelectContent,
  SelectFieldLabel,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./select.js";

/** The words a Pager writes. Numbers come as text, written for the reader's language. */
export interface PagerLabels {
  /** The button to the page before. Default "Previous". */
  previous: string;
  /** The button to the page after. Default "Next". */
  next: string;
  /** A number's name, and the text where nobody knows the last page: "Page 3". */
  page: (page: string) => string;
  /** The text between the arrows: "3 of 12". */
  position: (page: string, pageCount: string) => string;
  /** What screen readers say after a change: "Page 3 of 12". */
  announcement: (page: string, pageCount: string) => string;
  /** The pages left out of the row. Default "More pages". */
  more: string;
  /** What PagerRange says: "21 to 40 of 312". */
  range: (from: string, to: string, total: string) => string;
  /** What PagerRange says without an entry. Default "0 results". */
  empty: string;
  /** The label of PagerSize. Default "Rows per page". */
  pageSize: string;
  /** The label of PagerJump. Default "Go to page". */
  jump: string;
  /** The button of PagerJump. Default "Go". */
  jumpButton: string;
}

const defaultLabels: PagerLabels = {
  previous: "Previous",
  next: "Next",
  page: (page) => `Page ${page}`,
  position: (page, pageCount) => `${page} of ${pageCount}`,
  announcement: (page, pageCount) => `Page ${page} of ${pageCount}`,
  more: "More pages",
  range: (from, to, total) => `${from} to ${to} of ${total}`,
  empty: "0 results",
  pageSize: "Rows per page",
  jump: "Go to page",
  jumpButton: "Go",
};

export interface PagerChangeDetails {
  /**
   * `"press"` a number or an arrow, `"jump"` through PagerJump, `"page-size"` another page size, which
   * keeps the first visible entry in view, `"gone"` a page that no longer exists.
   */
  reason: "press" | "jump" | "page-size" | "gone";
  /** What the person did. For a link, `preventDefault()` on it keeps the browser on the page. */
  event?: Event | undefined;
}

export interface PagerOwnProps {
  /** The current page, counted from 1. */
  page?: number | undefined;
  /** The page it starts on when you don't control it. Default `1`. */
  defaultPage?: number | undefined;
  onPageChange?: ((page: number, details: PagerChangeDetails) => void) | undefined;
  /** How many entries there are on all pages. Leave it out while nobody knows, and say `hasNext`. */
  total?: number | undefined;
  /** How many entries a page holds. */
  pageSize?: number | undefined;
  /** The page size it starts with when you don't control it. Default `20`. */
  defaultPageSize?: number | undefined;
  /** Called when somebody picks another size in PagerSize. */
  onPageSizeChange?: ((pageSize: number) => void) | undefined;
  /** How many pages there are, when you know that and not the `total`. */
  pageCount?: number | undefined;
  /**
   * Whether there is a next page, for a list whose end isn't known. Default `true`. Next waits while the
   * page after is `loading`, since nobody knows yet what follows it.
   */
  hasNext?: boolean | undefined;
  /** How many numbers stand on each side of the current one. Default `1`. */
  siblings?: number | undefined;
  /**
   * `"numbers"` has a button for each page, and turns into `"compact"` by itself where it is narrower
   * than 40rem. `"compact"` says "3 of 12" between two arrows. `"simple"` has only Previous and Next.
   * Default `"numbers"`.
   */
  variant?: "numbers" | "compact" | "simple" | undefined;
  /** The height of its buttons: 32, 40 or 44px, and 44px under a finger. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The address of a page. It turns the buttons into links. */
  hrefFor?: ((page: number) => string) | undefined;
  /** Draws those links with your router's own: `({ href }) => <Link href={href} />`. */
  renderLink?: ((link: { href: string; page: number }) => ReactElement) | undefined;
  /** Leaves the buttons out while there is one page or none. Default `false`. */
  hideSingle?: boolean | undefined;
  /** The page is on its way. The pressed one stays marked, and may be changed again. Default `false`. */
  loading?: boolean | undefined;
  /** Puts all of it out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** Accessible name of the navigation landmark. Default "Pagination". */
  label?: string | undefined;
  /** The words it writes itself, for another language. */
  labels?: Partial<PagerLabels> | undefined;
  /** The language of its numbers. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** PagerRange, PagerSize, PagerJump or anything else. They stand before the buttons. */
  children?: ReactNode | undefined;
}
export type PagerProps = PagerOwnProps & Omit<PartProps<"nav">, keyof PagerOwnProps>;

interface Shared {
  page: number;
  pageSize: number;
  total: number | undefined;
  pageCount: number | undefined;
  size: "sm" | "md" | "lg";
  disabled: boolean;
  words: PagerLabels;
  write: (value: number) => string;
  changeSize: (pageSize: number) => void;
  jump: (page: number, event: Event) => void;
}
const PagerContext = createContext<Shared | null>(null);

function usePager(part: string): Shared {
  const pager = useContext(PagerContext);
  if (!pager) throw new Error(`<${part}> goes inside a <Pager>.`);
  return pager;
}

const whole = (value: number, least: number) =>
  Number.isFinite(value) ? Math.max(least, Math.trunc(value)) : least;

// As wide as the widest number, so that the arrows stay where they are.
const cells = {
  sm: "h-(--glowyx-control-sm,--spacing(8)) min-w-[max(2rem,calc(var(--glowyx-pager-digits)*1ch+0.75rem))] px-1 text-[0.8125rem] sm:h-(--glowyx-control-sm,--spacing(8)) sm:min-w-[max(2rem,calc(var(--glowyx-pager-digits)*1ch+0.75rem))] sm:px-1",
  md: "h-(--glowyx-control-md,--spacing(10)) min-w-[max(2.5rem,calc(var(--glowyx-pager-digits)*1ch+1rem))] px-1 sm:h-(--glowyx-control-md,--spacing(10)) sm:min-w-[max(2.5rem,calc(var(--glowyx-pager-digits)*1ch+1rem))] sm:px-1",
  lg: "h-(--glowyx-control-lg,--spacing(11)) min-w-[max(2.75rem,calc(var(--glowyx-pager-digits)*1ch+1rem))] px-1 text-base sm:h-(--glowyx-control-lg,--spacing(11)) sm:min-w-[max(2.75rem,calc(var(--glowyx-pager-digits)*1ch+1rem))] sm:px-1",
};
const steps = {
  sm: "h-(--glowyx-control-sm,--spacing(8)) min-w-(--glowyx-control-sm,--spacing(8)) px-1 text-[0.8125rem] sm:h-(--glowyx-control-sm,--spacing(8)) sm:min-w-(--glowyx-control-sm,--spacing(8)) sm:px-1",
  md: "h-(--glowyx-control-md,--spacing(10)) min-w-(--glowyx-control-md,--spacing(10)) px-1 sm:h-(--glowyx-control-md,--spacing(10)) sm:min-w-(--glowyx-control-md,--spacing(10)) sm:px-1",
  lg: "h-(--glowyx-control-lg,--spacing(11)) min-w-(--glowyx-control-lg,--spacing(11)) px-1 text-base sm:h-(--glowyx-control-lg,--spacing(11)) sm:min-w-(--glowyx-control-lg,--spacing(11)) sm:px-1",
};
const finger = "pointer-coarse:h-11 pointer-coarse:min-w-11";

/** One pill round the arrows and the text. An outline takes no room, and forced colours keep it. */
const pill =
  "gap-0 rounded-(--glowyx-radius-control,calc(var(--radius)*4)) outline-1 outline-border -outline-offset-1 forced-colors:outline-[CanvasText]";
const narrowPill =
  "@max-[40rem]:gap-0 @max-[40rem]:rounded-(--glowyx-radius-control,calc(var(--radius)*4)) @max-[40rem]:outline-1 @max-[40rem]:outline-border @max-[40rem]:-outline-offset-1 forced-colors:@max-[40rem]:outline-[CanvasText]";

/** The line under what was pressed, until the page is there. */
const busyMark =
  "relative after:absolute after:inset-x-0 after:bottom-1 after:mx-auto after:h-0.5 after:w-4 after:animate-pulse after:rounded-full after:bg-primary motion-reduce:after:animate-none forced-colors:after:bg-current!";

/** Ctrl, Shift or another button of the mouse opens a link elsewhere, and this page stays as it is. */
const opensElsewhere = (event: MouseEvent) =>
  event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

/**
 * Pages through a list from numbers alone: it needs a `page` and the `total`. What stands inside, such
 * as `PagerRange` and `PagerSize`, comes before the buttons, or above them where there is no room.
 */
export const Pager = forwardRef<HTMLElement, PagerProps>(function Pager(
  {
    page: pageProp,
    defaultPage = 1,
    onPageChange,
    total,
    pageSize: pageSizeProp,
    defaultPageSize = 20,
    onPageSizeChange,
    pageCount: pageCountProp,
    hasNext = true,
    siblings,
    variant = "numbers",
    size = "md",
    hrefFor,
    renderLink,
    hideSingle = false,
    loading = false,
    disabled = false,
    label = "Pagination",
    labels,
    locale,
    children,
    ...props
  },
  ref,
) {
  const words = { ...defaultLabels, ...labels };
  const language = useFormatLocale(locale);
  const numbers = useMemo(() => new Intl.NumberFormat(language), [language]);
  const write = (value: number) => numbers.format(value);

  const [ownPage, setOwnPage] = useState(defaultPage);
  const [ownSize, setOwnSize] = useState(defaultPageSize);
  /** The page that was asked for and isn't there yet. */
  const [asked, setAsked] = useState<number>();
  /** Which way the last press went, until its page is there. */
  const [isBack, setIsBack] = useState<boolean>();

  const pageSize = whole(pageSizeProp ?? ownSize, 1);
  const pageCount =
    pageCountProp !== undefined
      ? whole(pageCountProp, 0)
      : total !== undefined
        ? Math.ceil(whole(total, 0) / pageSize)
        : undefined;
  const wanted = whole(pageProp ?? ownPage, 1);
  const isGone = pageCount !== undefined && pageCount > 0 && wanted > pageCount;
  const within = (value: number) =>
    Math.min(whole(value, 1), Math.max(1, pageCount ?? Number.POSITIVE_INFINITY));
  const page = within(loading && asked !== undefined ? asked : wanted);

  const change = (next: number, details: PagerChangeDetails) => {
    if (disabled || next === page) return;
    setOwnPage(next);
    setAsked(next);
    setIsBack(next < page);
    onPageChange?.(next, details);
  };

  // What was asked for counts until the list has come, or until the app has gone to a page itself.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a page asked for without any loading is done with at once
  useEffect(() => {
    // eslint-disable-next-line -- only an effect knows it
    if (!loading) setAsked(undefined);
  }, [loading, asked]);
  // Or the arrow would be marked again when the list loads anew by itself.
  useEffect(() => (loading ? () => setIsBack(undefined) : undefined), [loading]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the app's new page is what matters, not what it is
  useEffect(() => setAsked(undefined), [pageProp]); // eslint-disable-line -- as said above

  /** What the app was told about last, so that it hears of it once. */
  const told = useRef<string | undefined>(undefined);
  // eslint-disable-next-line -- what it depends on is chosen on purpose
  useEffect(() => {
    // While the list loads, its numbers may be those of another one.
    if (loading) return;
    const now = isGone ? `${wanted} of ${pageCount}` : undefined;
    if (now === told.current) return;
    told.current = now;
    if (!isGone) return;
    // eslint-disable-next-line -- only an effect knows it
    setOwnPage(pageCount);
    onPageChange?.(pageCount, { reason: "gone" });
  });

  const position =
    pageCount === undefined
      ? words.page(write(page))
      : words.position(write(page), write(pageCount));
  const sentence =
    pageCount === undefined
      ? words.page(write(page))
      : words.announcement(write(page), write(pageCount));
  const { announce, region } = useAnnounce();
  const said = useRef(page);
  useEffect(() => {
    if (loading || said.current === page) return;
    said.current = page;
    announce(sentence);
  }, [loading, page, sentence, announce]);

  const shared: Shared = {
    page,
    pageSize,
    total: total === undefined ? undefined : whole(total, 0),
    pageCount,
    size,
    disabled,
    words,
    write,
    changeSize: (next) => {
      if (next === pageSize) return;
      const first = (page - 1) * pageSize;
      setOwnSize(next);
      onPageSizeChange?.(next);
      change(Math.floor(first / next) + 1, { reason: "page-size" });
    },
    jump: (next, event) => change(within(next), { reason: "jump", event }),
  };

  /** What makes a button or a link of one of ours. Without a `target` it is out of use, but keeps the focus. */
  const goTo = (target: number | undefined) => {
    const href = hrefFor?.(target ?? page);
    const isOff = target === undefined || disabled;
    return {
      ...(href === undefined
        ? { render: <button type="button" suppressHydrationWarning /> }
        : renderLink
          ? { render: renderLink({ href, page: target ?? page }) }
          : isOff
            ? { role: "link" }
            : { href }),
      ...(isOff && {
        "aria-disabled": "true" as const,
        "data-disabled": "",
        tabIndex: disabled ? -1 : 0,
      }),
      onClick: (event: MouseEvent) => {
        if (isOff) event.preventDefault();
        else if (href === undefined || !opensElsewhere(event)) {
          change(target, { reason: "press", event: event.nativeEvent });
          // A router's link asks React's event, which doesn't hear of it by itself.
          if (event.nativeEvent.defaultPrevented) event.preventDefault();
        }
      },
    };
  };

  const isSimple = variant === "simple";
  // Numbers need an end.
  const hasNumbers = variant === "numbers" && pageCount !== undefined;
  const step = (name: "previous" | "next") => {
    const isNext = name === "next";
    const isAhead = loading && isBack === false;
    const mayFollow = pageCount === undefined ? hasNext && !isAhead : page < pageCount;
    const isThere = isNext ? mayFollow : page > 1;
    const Icon = isNext ? ChevronRightIcon : ChevronLeftIcon;
    const icon = <Icon aria-hidden="true" data-slot="pager-step-icon" className="rtl:rotate-180" />;
    return (
      <PaginationItem key={name}>
        <PaginationLink
          data-slot={`pager-${name}`}
          className={cn(
            steps[size],
            finger,
            isSimple &&
              (isNext ? "gap-1 ps-3 pe-2 sm:ps-3 sm:pe-2" : "gap-1 ps-2 pe-3 sm:ps-2 sm:pe-3"),
            isSimple && loading && isBack === !isNext && busyMark,
          )}
          {...goTo(isThere ? page + (isNext ? 1 : -1) : undefined)}
        >
          {!isNext && icon}
          <span data-slot="pager-step-label" className={isSimple ? undefined : "sr-only"}>
            {words[name]}
          </span>
          {isNext && icon}
        </PaginationLink>
      </PaginationItem>
    );
  };

  // `total > 50 && <PagerSize />` leaves a false behind.
  const hasParts = Children.toArray(children).length > 0;
  const isHidden = hideSingle && pageCount !== undefined && pageCount <= 1;
  const row = !isHidden && (
    <PaginationList
      data-slot="pager-list"
      className={cn(
        "flex-nowrap",
        hasNumbers ? narrowPill : !isSimple && pill,
        hasParts && "@min-[40rem]:ms-auto",
      )}
      style={
        {
          "--glowyx-pager-digits": write(pageCount ?? page).length,
          "--glowyx-pager-text": (pageCount === undefined
            ? position
            : words.position(write(pageCount), write(pageCount))
          ).length,
        } as CSSProperties
      }
    >
      {step("previous")}
      {hasNumbers &&
        paginationRange({ page, pageCount, siblings }).map((item, index) => (
          <PaginationItem
            key={item === "ellipsis" ? (index === 1 ? "before" : "after") : item}
            className="flex @max-[40rem]:hidden"
          >
            {item === "ellipsis" ? (
              <PaginationEllipsis
                label={words.more}
                className={cn("w-auto font-medium text-sm sm:w-auto", cells[size])}
              />
            ) : (
              <PaginationLink
                data-slot="pager-number"
                current={item === page}
                aria-label={words.page(write(item))}
                className={cn(cells[size], finger, item === page && loading && busyMark)}
                suppressHydrationWarning
                {...goTo(item)}
              >
                {write(item)}
              </PaginationLink>
            )}
          </PaginationItem>
        ))}
      {!isSimple && (
        <PaginationItem key="position" className={cn("flex", hasNumbers && "@min-[40rem]:hidden")}>
          <span
            data-slot="pager-position"
            className={cn(
              "relative inline-flex min-w-[calc(var(--glowyx-pager-text)*1ch+1.5rem)] justify-center whitespace-nowrap border-border border-x px-3 tabular-nums",
              size === "sm" ? "text-[0.8125rem]/5" : size === "md" ? "text-sm/6" : "text-base/6",
              loading && [busyMark, "after:-bottom-1"],
              disabled && "text-muted-foreground forced-colors:text-[GrayText]",
            )}
          >
            {/* "3 of 12" begins with a number, which in a right-to-left page would go to its end. */}
            <span aria-hidden="true" dir="auto" suppressHydrationWarning>
              {position}
            </span>
            <span data-slot="pager-position-label" className="sr-only" suppressHydrationWarning>
              {sentence}
            </span>
          </span>
        </PaginationItem>
      )}
      {step("next")}
    </PaginationList>
  );

  const nav = usePart(
    "nav",
    "pager",
    // Its own width decides whether there is room for numbers, not the window's.
    "@container relative w-full",
    {
      ...props,
      children: (
        <>
          <div
            data-slot="pager-row"
            className="flex flex-col flex-wrap items-center justify-center gap-x-6 gap-y-3 @min-[40rem]:flex-row"
          >
            {hasParts && (
              <div
                data-slot="pager-parts"
                className="flex min-w-0 max-w-full flex-wrap items-center justify-center gap-x-6 gap-y-2 text-muted-foreground text-sm empty:hidden"
              >
                {children}
              </div>
            )}
            {row}
          </div>
          {region}
        </>
      ),
    },
    ref,
    {
      "aria-label": label,
      "aria-busy": loading || undefined,
      "data-variant": variant,
      "data-size": size,
      "data-disabled": disabled ? "" : undefined,
    },
  );
  if (isHidden && !hasParts) return null;
  return <PagerContext.Provider value={shared}>{nav}</PagerContext.Provider>;
});

export type PagerRangeProps = Omit<PartProps<"span">, "children">;

/** Says which entries are on the page: "21 to 40 of 312". Without a `total` it draws nothing. */
export const PagerRange = forwardRef<HTMLElement, PagerRangeProps>(function PagerRange(props, ref) {
  const { page, pageSize, total, words, write } = usePager("PagerRange");
  const from = (page - 1) * pageSize + 1;
  const span = usePart(
    "span",
    "pager-range",
    "tabular-nums",
    {
      suppressHydrationWarning: true,
      ...props,
      children:
        total === 0
          ? words.empty
          : words.range(
              write(from),
              write(Math.min(from + pageSize - 1, total ?? from)),
              write(total ?? from),
            ),
    },
    ref,
    { dir: "auto" },
  );
  return total === undefined ? null : span;
});

export interface PagerSizeOwnProps {
  /** The sizes to choose from. Default `[10, 20, 50, 100]`. The present one is always among them. */
  options?: readonly number[] | undefined;
  /** The size that is chosen. Default: the Pager's. */
  value?: number | undefined;
  /** Called with the new size, beside the Pager's `onPageSizeChange`. */
  onValueChange?: ((value: number) => void) | undefined;
}
export type PagerSizeProps = PagerSizeOwnProps & Omit<PartProps<"div">, "children">;

/** A select for how many entries a page holds. The first visible entry stays in view. */
export const PagerSize = forwardRef<HTMLElement, PagerSizeProps>(function PagerSize(
  { options = [10, 20, 50, 100], value, onValueChange, ...props },
  ref,
) {
  const { pageSize, size, disabled, words, write, changeSize } = usePager("PagerSize");
  const chosen = value ?? pageSize;
  const items = [...new Set([...options, chosen])]
    .sort((a, b) => a - b)
    .map((option) => ({ value: option, label: write(option) }));
  return usePart(
    "div",
    "pager-size",
    "flex items-center gap-2",
    {
      ...props,
      children: (
        <Select
          items={items}
          value={chosen}
          disabled={disabled}
          onValueChange={(next) => {
            if (next === null) return;
            onValueChange?.(next);
            changeSize(next);
          }}
        >
          <SelectFieldLabel className="whitespace-nowrap font-normal text-inherit">
            {words.pageSize}
          </SelectFieldLabel>
          <SelectTrigger size={size} className="w-auto tabular-nums">
            <SelectValue suppressHydrationWarning />
          </SelectTrigger>
          <SelectContent>
            {items.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ),
    },
    ref,
  );
});

export type PagerJumpProps = Omit<PartProps<"div">, "children">;

/** Digits alone, as people type them: full-width ones and both Arabic sets count too. */
const digitsOf = (text: string) =>
  text
    .normalize("NFKC")
    .replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) => String(digit.charCodeAt(0) & 15))
    .replace(/\D/g, "");

/** A field that goes to a page, with Enter or its button. A number past the end goes to the last page. */
export const PagerJump = forwardRef<HTMLElement, PagerJumpProps>(function PagerJump(props, ref) {
  const { pageCount, size, disabled, words, jump } = usePager("PagerJump");
  const [text, setText] = useState("");
  const id = useId();
  const go = (event: Event) => {
    if (!text) return;
    jump(Number(text), event);
    setText("");
  };
  return usePart(
    "div",
    "pager-jump",
    "flex flex-wrap items-center justify-center gap-2",
    {
      ...props,
      children: (
        <>
          <span id={id} data-slot="pager-jump-label" className="whitespace-nowrap">
            {words.jump}
          </span>
          <Input
            aria-labelledby={id}
            size={size}
            className="w-16 text-center text-foreground tabular-nums"
            // Not type="number": its little arrows and the wheel make no sense for a jump.
            inputMode="numeric"
            enterKeyHint="go"
            autoComplete="off"
            maxLength={pageCount === undefined ? 9 : Math.max(3, String(pageCount).length)}
            value={text}
            onChange={(event) => setText(digitsOf(event.target.value))}
            disabled={disabled}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
              // The form around a table isn't what Enter is meant for here.
              event.preventDefault();
              go(event.nativeEvent);
            }}
          />
          <Button
            variant="outline"
            size={size}
            disabled={disabled || !text}
            focusableWhenDisabled
            onClick={(event) => go(event.nativeEvent)}
          >
            {words.jumpButton}
          </Button>
        </>
      ),
    },
    ref,
  );
});
