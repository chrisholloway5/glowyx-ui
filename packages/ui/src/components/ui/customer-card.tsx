"use client";

import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";
import {
  Children,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import { safeUrl } from "../../lib/safe-url.js";
import { type Status, statusClasses, statusIcons } from "../../lib/status-styles.js";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.js";
import { Badge } from "./badge.js";
import { Button } from "./button.js";
import { CopyButton } from "./copy-button.js";
import { SkeletonText } from "./skeleton-layouts.js";

/** The words of a CustomerCard and its parts. */
export interface CustomerCardLabels {
  /** Under the name of somebody who isn't a customer yet. Default "Not in your customers". */
  unknown: string;
  /** Stands before the warning line for a screen reader. Default "Warning:", by its tone. */
  notice: (tone: Status | "brand") => string;
  /** The name of a button that copies a fact. */
  copy: (label: string) => string;
  /** Default "Copied". */
  copied: string;
  /** Default "Not copied". */
  notCopied: string;
  /** The link to all of a section. Default "View all". */
  viewAll: string;
  /** Its name for a screen reader. */
  viewAllOf: (title: string) => string;
  /** Default "Loading open cases". */
  loading: (title: string) => string;
  /** Default "Open cases could not be loaded". */
  failed: (title: string) => string;
  /** Said once a failed section is there after all. */
  loaded: (title: string) => string;
  /** Default "Try again". */
  retry: string;
  /** Its name for a screen reader. */
  retryOf: (title: string) => string;
  /** When trying again didn't work and no reason came. */
  retryFailed: string;
  /** In a section with nothing in it. Default "Nothing yet". */
  empty: (title: string) => string;
}

const inSentence = (name: string) =>
  /^\p{Lu}\p{Lu}/u.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1);

const english: CustomerCardLabels = {
  unknown: "Not in your customers",
  notice: (tone) =>
    ({ default: "Note:", info: "Note:", success: "Good:", warning: "Warning:", error: "Problem:" })[
      tone === "brand" ? "default" : tone
    ],
  copy: (label) => `Copy ${inSentence(label)}`,
  copied: "Copied",
  notCopied: "Not copied",
  viewAll: "View all",
  viewAllOf: (title) => `View all ${inSentence(title)}`,
  loading: (title) => `Loading ${inSentence(title)}`,
  failed: (title) => `${title} could not be loaded`,
  loaded: (title) => `${title} loaded`,
  retry: "Try again",
  retryOf: (title) => `Try again: ${inSentence(title)}`,
  retryFailed: "That didn't work.",
  empty: () => "Nothing yet",
};

interface Frame {
  labels: CustomerCardLabels;
  locale: Intl.LocalesArgument;
}
const FrameContext = createContext<Frame>({ labels: english, locale: "en-US" });

export interface CustomerCardOwnProps {
  /** Who is writing or calling. For somebody unknown, the number or the address. */
  name: string;
  /** Tells one customer from the next; what was open or waiting is forgotten. Default: `name`. */
  customerId?: string | undefined;
  /** A picture. Default: the initials. */
  src?: string | undefined;
  /** Where the name leads. Default: none. */
  href?: string | undefined;
  /** Firm, plan and since when, under the name. Default: none. */
  detail?: ReactNode | undefined;
  /** A warning on top, such as "Payment overdue". Default: none. */
  notice?: ReactNode | undefined;
  /** The tone of the warning. Default "warning". */
  tone?: Status | "brand" | undefined;
  /** Says that they aren't a customer yet. The children are room for what to do. Default false. */
  unknown?: boolean | undefined;
  /** The space and the text. Default "md". */
  size?: "sm" | "md" | undefined;
  /** The words. Default: English. */
  labels?: Partial<CustomerCardLabels> | undefined;
  /** For the numbers. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** How deep the name's heading is; sections are one deeper. Default 2. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | undefined;
  /** Sections and facts. */
  children?: ReactNode | undefined;
}

export type CustomerCardProps = CustomerCardOwnProps &
  Omit<PartProps<"article">, keyof CustomerCardOwnProps>;

const LevelContext = createContext<1 | 2 | 3 | 4 | 5 | 6>(3);

const ring =
  "rounded-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring";
const link = cn("underline underline-offset-4 hover:text-primary", ring);

/** Who is writing or calling: firm, plan, orders, cases and notes, beside the conversation. */
export const CustomerCard = forwardRef<HTMLElement, CustomerCardProps>(function CustomerCard(
  {
    name,
    customerId,
    src,
    href,
    detail,
    notice,
    tone = "warning",
    unknown = false,
    size = "md",
    labels: given,
    locale: ownLocale,
    headingLevel = 2,
    children,
    ...props
  },
  ref,
) {
  const locale = useFormatLocale(ownLocale);
  const labels = { ...english, ...given };
  const root = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const headingId = useId();
  const who = customerId ?? name;
  // Another customer, or a row or a section that has gone, leaves the focus on the page.
  useFocusHandover(root, {}, () => heading.current);

  const { announce, region } = useAnnounce();
  const words = typeof notice === "string" ? notice : undefined;
  const last = useRef({ who, words });
  useEffect(() => {
    const before = last.current;
    last.current = { who, words };
    // Only a warning that comes while the same customer is read: the rest is read as it stands.
    if (before.who === who && words) announce(words);
  }, [who, words, announce]);

  const Heading = `h${headingLevel}` as "h2";
  const address = safeUrl(href)?.href;
  const Icon = statusIcons[tone === "brand" || tone === "default" ? "info" : tone];
  const hasNotice = notice !== undefined && notice !== null && notice !== false && notice !== "";

  return usePart(
    "article",
    "customer-card",
    cn(
      "flex w-full min-w-0 flex-col gap-3 rounded-xl border border-border bg-card text-card-foreground text-sm",
      size === "sm" ? "p-3" : "p-4",
    ),
    {
      ...props,
      children: (
        <FrameContext.Provider value={{ labels, locale }}>
          <LevelContext.Provider value={(headingLevel + 1) as 2 | 3 | 4 | 5 | 6}>
            <Fragment key={who}>
              {hasNotice && (
                <p
                  data-slot="customer-card-notice"
                  data-tone={tone}
                  className={cn(
                    "flex items-start gap-2 rounded-md px-3 py-2 font-medium forced-colors:border",
                    tone === "brand"
                      ? "bg-primary text-primary-foreground"
                      : statusClasses[tone as Status],
                  )}
                >
                  <Icon
                    data-slot="customer-card-icon"
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0"
                  />
                  <span data-slot="customer-card-text" className="min-w-0 wrap-anywhere">
                    <span data-slot="customer-card-text" className="sr-only">
                      {labels.notice(tone)}{" "}
                    </span>
                    {notice}
                  </span>
                </p>
              )}
              <div data-slot="customer-card-header" className="flex items-start gap-3">
                <Avatar aria-hidden="true" className={size === "sm" ? "size-8" : "size-10"}>
                  {src ? <AvatarImage src={src} alt="" /> : null}
                  <AvatarFallback>{initialsOf(name)}</AvatarFallback>
                </Avatar>
                <div
                  data-slot="customer-card-line"
                  className="flex min-w-0 flex-auto flex-col gap-0.5"
                >
                  <Heading
                    ref={heading}
                    id={headingId}
                    tabIndex={-1}
                    data-slot="customer-card-name"
                    className={cn("font-semibold text-base leading-snug wrap-anywhere", ring)}
                  >
                    {address ? (
                      <a data-slot="customer-card-link" href={address} className={link}>
                        <bdi>{name}</bdi>
                      </a>
                    ) : (
                      <bdi>{name}</bdi>
                    )}
                  </Heading>
                  {unknown && (
                    <p data-slot="customer-card-unknown" className="text-muted-foreground">
                      {labels.unknown}
                    </p>
                  )}
                  {detail !== undefined && detail !== null && (
                    <div
                      data-slot="customer-card-detail"
                      className="text-muted-foreground wrap-anywhere"
                    >
                      {detail}
                    </div>
                  )}
                </div>
              </div>
              {children}
            </Fragment>
          </LevelContext.Provider>
          {region}
        </FrameContext.Provider>
      ),
    },
    useMergedRefs(root, ref) as ForwardedRef<HTMLElement>,
    { "data-size": size, "aria-labelledby": headingId },
  );
});

export interface CustomerCardFact {
  /** What it is, such as "Email". No two alike. */
  label: string;
  /** What stands there. */
  value: ReactNode;
  /** The text a button beside it copies. Default: no button. */
  copy?: string | undefined;
}

export interface CustomerCardFactsOwnProps {
  /** The facts, in the order they stand. */
  items: readonly CustomerCardFact[];
}

export type CustomerCardFactsProps = CustomerCardFactsOwnProps & Omit<PartProps<"dl">, "children">;

/** Facts of the customer, each with a button that copies it. */
export const CustomerCardFacts = forwardRef<HTMLElement, CustomerCardFactsProps>(
  function CustomerCardFacts({ items, ...props }, ref) {
    const { labels } = useContext(FrameContext);
    const list = useRef<HTMLElement>(null);
    useFocusHandover(list, {}, () =>
      list.current
        ?.closest("article")
        ?.querySelector<HTMLElement>("[data-slot=customer-card-name]"),
    );
    return usePart(
      "dl",
      "customer-card-facts",
      "grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-x-4 gap-y-2",
      {
        ...props,
        children: items.map((item) => (
          <div key={item.label} data-slot="customer-card-fact" className="flex min-w-0 flex-col">
            <dt data-slot="customer-card-term" className="text-muted-foreground text-xs">
              {item.label}
            </dt>
            <dd data-slot="customer-card-value" className="flex items-start gap-1">
              <span data-slot="customer-card-text" className="min-w-0 flex-auto wrap-anywhere">
                <bdi>{item.value}</bdi>
              </span>
              {item.copy !== undefined && (
                <CopyButton
                  size="xs"
                  value={item.copy}
                  label={labels.copy(item.label)}
                  copiedLabel={labels.copied}
                  errorLabel={labels.notCopied}
                />
              )}
            </dd>
          </div>
        )),
      },
      useMergedRefs(list, ref) as ForwardedRef<HTMLElement>,
    );
  },
);

export interface CustomerCardSectionOwnProps {
  /** The heading, such as "Open cases". */
  title: string;
  /** How many there are, beside the heading. Default: none. */
  count?: number | undefined;
  /** Where its own loading stands. Default "ready". */
  status?: "ready" | "loading" | "error" | undefined;
  /** Loads it again, for the button of a failed section. Without it there is none. */
  onRetry?: (() => unknown) | undefined;
  /** Where all of it is. Default: no link. */
  href?: string | undefined;
  /** What stands in an empty one, such as "No orders yet". Default: from `labels.empty`. */
  emptyText?: ReactNode | undefined;
  /** Whether it starts open. Default true. */
  defaultOpen?: boolean | undefined;
  /** Whether it is open. */
  open?: boolean | undefined;
  /** Called when it is opened or folded. */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** The level of the heading. Default: one below the card's name. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  /** What stands in it. */
  children?: ReactNode | undefined;
}

export type CustomerCardSectionProps = CustomerCardSectionOwnProps &
  Omit<PartProps<"section">, keyof CustomerCardSectionOwnProps>;

/** One thing about the customer that loads by itself, under a heading that folds it. */
export const CustomerCardSection = forwardRef<HTMLElement, CustomerCardSectionProps>(
  function CustomerCardSection(
    {
      title,
      count,
      status = "ready",
      onRetry,
      href,
      emptyText,
      defaultOpen = true,
      open: given,
      onOpenChange,
      headingLevel,
      children,
      ...props
    },
    ref,
  ) {
    const { labels, locale } = useContext(FrameContext);
    const level = useContext(LevelContext);
    const Heading = `h${headingLevel ?? level}` as "h3";
    const [own, setOwn] = useState(defaultOpen);
    const open = given ?? own;
    const bodyId = useId();
    const root = useRef<HTMLElement>(null);
    const toggle = useRef<HTMLButtonElement>(null);
    // Every draw: a row, the button to try again or all of it may have gone.
    useFocusHandover(root, {}, () => toggle.current);

    const { announce, region } = useAnnounce();
    const retry = useAsyncAction(async () => onRetry?.(), { failedMessage: labels.retryFailed });
    // A refusal with a reason says the reason; `retry.error` is null while nothing has failed.
    const reason =
      retry.error === null
        ? undefined
        : (retry.error instanceof Error ? retry.error.message : String(retry.error)) ||
          labels.retryFailed;
    const refused = status === "error" ? reason : undefined;
    useEffect(() => {
      if (refused) announce(refused);
    }, [refused, announce]);

    const before = useRef(status);
    const { reset } = retry;
    useEffect(() => {
      const last = before.current;
      before.current = status;
      if (last === status) return;
      // The next failure is another one.
      if (status !== "error") reset();
      if (status === "error") announce(labels.failed(title));
      else if (status === "ready" && last !== "ready") announce(labels.loaded(title));
    }, [status, announce, labels, title, reset]);

    const written = count === undefined ? "" : new Intl.NumberFormat(locale).format(count);
    const shownCount = status === "ready" && count !== undefined;
    const address = safeUrl(href)?.href;
    const empty = count === 0 || Children.toArray(children).length === 0;

    return usePart(
      "section",
      "customer-card-section",
      "flex min-w-0 flex-col gap-1.5 border-border border-t pt-3",
      {
        ...props,
        children: (
          <>
            <div
              data-slot="customer-card-line"
              className="flex flex-wrap items-center justify-between gap-x-2"
            >
              <Heading data-slot="customer-card-heading" className="min-w-0 flex-auto font-medium">
                <button
                  ref={toggle}
                  type="button"
                  aria-expanded={open}
                  aria-controls={bodyId}
                  data-slot="customer-card-toggle"
                  className={cn("flex min-h-6 w-full items-center gap-2 text-start", ring)}
                  onClick={() => {
                    setOwn(!open);
                    onOpenChange?.(!open);
                  }}
                >
                  <ChevronDownIcon
                    data-slot="customer-card-icon"
                    aria-hidden="true"
                    className={cn("size-4 shrink-0", !open && "-rotate-90 rtl:rotate-90")}
                  />
                  {shownCount && (
                    <Badge variant="secondary" suppressHydrationWarning>
                      {written}
                    </Badge>
                  )}{" "}
                  <span data-slot="customer-card-title" className="min-w-0 wrap-anywhere">
                    {title}
                  </span>
                </button>
              </Heading>
              {address && (
                <a
                  data-slot="customer-card-link"
                  href={address}
                  aria-label={labels.viewAllOf(title)}
                  className={cn("inline-flex min-h-6 items-center", link)}
                >
                  {labels.viewAll}
                </a>
              )}
            </div>
            <div
              id={bodyId}
              data-slot="customer-card-section-body"
              hidden={!open}
              aria-busy={status === "loading" || undefined}
              className="min-w-0 wrap-anywhere"
            >
              {status === "loading" ? (
                <>
                  <span data-slot="customer-card-text" className="sr-only">
                    {labels.loading(title)}
                  </span>
                  <SkeletonText lines={2} size="sm" aria-hidden="true" />
                </>
              ) : status === "error" ? (
                <div data-slot="customer-card-failed" className="flex flex-col items-start gap-2">
                  <p>{labels.failed(title)}</p>
                  {refused && (
                    <p data-slot="customer-card-note" className="text-muted-foreground">
                      {refused}
                    </p>
                  )}
                  {onRetry && (
                    <Button
                      variant="outline"
                      size="sm"
                      loading={retry.pending}
                      aria-label={labels.retryOf(title)}
                      onClick={() => void retry.run()}
                    >
                      {labels.retry}
                    </Button>
                  )}
                </div>
              ) : empty ? (
                <p data-slot="customer-card-empty" className="text-muted-foreground">
                  {emptyText ?? labels.empty(title)}
                </p>
              ) : (
                children
              )}
            </div>
            {region}
          </>
        ),
      },
      useMergedRefs(root, ref) as ForwardedRef<HTMLElement>,
      { "data-status": status, "data-open": open || undefined },
    );
  },
);
