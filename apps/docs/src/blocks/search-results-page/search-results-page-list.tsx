"use client";

import { cn } from "cn";
import {
  type AddressSearch,
  addressField,
  Badge,
  Button,
  buttonVariants,
  ChoiceChip,
  ChoiceChips,
  FileTypeIcon,
  formatBytes,
  formatDate,
  Pagination,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
  paginationRange,
  SearchField,
  SearchHighlight,
  SkeletonRows,
  useAddressState,
  useDocumentTitle,
  useSteadyPending,
  writeAddress,
} from "glowyx-ui";
import {
  ArrowRightIcon,
  CircleHelpIcon,
  FileTextIcon,
  type LucideIcon,
  NewspaperIcon,
  UserRoundIcon,
} from "lucide-react";
import {
  type FormEvent,
  Fragment,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import {
  type Answer,
  type Kind,
  ask as ourAsk,
  labels as ourLabels,
  locale as ourLocale,
  perPage as ourPerPage,
  popular as ourPopular,
  startWith as ourStart,
  type Result,
  type Search,
} from "./search-results-page-data";
import { sampleSearch, searchIndex } from "./search-results-page-index";

export interface SearchResultsListProps {
  /** Looks for the words. It is told by `signal` when nobody waits for its answer any more. */
  search?: Search | undefined;
  /** The query of the address as your server has it, so that its HTML has the words too. */
  address?: AddressSearch | undefined;
  /** The answer to that, if your server has it already. */
  first?: Answer | null | undefined;
  /** The words while the address has none. */
  startWith?: string | undefined;
  /** As many as your `search` gives for a page. */
  perPage?: number | undefined;
  popular?: readonly { label: string; href: string }[] | undefined;
  ask?: typeof ourAsk | null | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  /** The language of the numbers and the days. */
  locale?: string | undefined;
  /** The level of the heading above the results. Their titles are one below. */
  level?: number | undefined;
}

const icons: Record<Exclude<Kind, "file">, LucideIcon> = {
  page: FileTextIcon,
  help: CircleHelpIcon,
  news: NewspaperIcon,
  person: UserRoundIcon,
};

/** One letter of ours finds half of the site. One sign of another script may be a whole word. */
const isShort = (words: string) => /^[a-z]$/i.test(words);

/** The parts of "/waste/missed", or of a whole address. */
const pathOf = (href: string) =>
  (href.replace(/^https?:\/\//, "").split(/[?#]/)[0] ?? "").split("/").filter(Boolean);

const linkClasses =
  "rounded-sm text-primary underline-offset-4 hover:underline focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-solid";

export function SearchResultsList({
  search = sampleSearch,
  address = "",
  first,
  startWith = ourStart,
  perPage = ourPerPage,
  popular = ourPopular,
  ask = ourAsk,
  labels: ownLabels,
  locale = ourLocale,
  level = 2,
}: SearchResultsListProps) {
  const Heading = `h${Math.min(level, 6)}` as "h2";
  const Title = `h${Math.min(level + 1, 6)}` as "h3";
  const labels = { ...ourLabels, ...ownLabels };
  const kinds = Object.keys(labels.kinds) as Kind[];
  const fieldId = useId();
  const heading = useRef<HTMLHeadingElement>(null);

  /* ---- What is asked: it stands in the address ---- */

  const fields = {
    q: addressField.text(startWith),
    kind: addressField.choice(kinds, null),
    page: addressField.integer(1),
  };
  const resets = { page: ["q", "kind"] } as const;
  const [state, setState] = useAddressState(fields, { initial: address, resets });
  const { kind, page } = state;
  const q = state.q.trim();
  const isAsked = q !== "" && !isShort(q);
  const key = JSON.stringify([q, kind, page]);

  /* ---- What was answered ---- */

  const [held, setHeld] = useState(() => {
    const answer = first ?? (search === sampleSearch ? searchIndex(q, kind, page) : null);
    return answer && isAsked ? { key, q, kind, page, answer } : null;
  });

  const [typed, setTyped] = useState(q);
  const [before, setBefore] = useState(q);
  if (before !== q) {
    // Back, or a link, has brought other words.
    setBefore(q);
    if (typed.trim() !== q) setTyped(q);
    // Results that were gone from the screen don't come back for other words.
    if (!isAsked) setHeld(null);
  }

  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState<{ key: string; attempt: number } | null>(null);
  // Whoever comes back to words that have failed asks anew.
  if (failed && failed.key !== key) setFailed(null);
  const isHeld = held?.key === key;
  const latest = useRef(search);
  useEffect(() => {
    latest.current = search;
  });
  useEffect(() => {
    if (!isAsked || isHeld) return;
    const stop = new AbortController();
    const { signal } = stop;
    // In a function of its own, so that a search that throws at once has failed like any other.
    (async () => latest.current(q, { kind, page, signal }))().then(
      (answer) => {
        // It came too late: other words stand in the field by now.
        if (signal.aborted) return;
        setHeld({ key, q, kind, page, answer });
        setFailed(null);
      },
      () => {
        if (!signal.aborted) setFailed({ key, attempt });
      },
    );
    return () => stop.abort();
  }, [key, q, kind, page, isAsked, isHeld, attempt]);

  /** Its message stays while people try again. */
  const hasFailed = isAsked && failed?.key === key && !isHeld;
  const isLoading = isAsked && !isHeld && !(hasFailed && failed.attempt === attempt);
  const isSlow = useSteadyPending(isLoading);

  const answer = held?.answer;
  const counts = answer?.counts ?? {};
  // Of a kind that this file doesn't know too: its results stand among the others.
  const everything = Object.values(counts).reduce((sum, one) => sum + one, 0);
  /** What stands there may still be the kind and the page from before. */
  const heldKind = held ? held.kind : kind;
  const total = heldKind ? (counts[heldKind] ?? 0) : everything;
  const pageCount = Math.max(1, Math.ceil(total / perPage));
  const number = new Intl.NumberFormat(locale);

  // An old link may lead to a page that is no longer there.
  const isBeyond = isHeld && page > pageCount;
  useEffect(() => {
    if (isBeyond) setState({ page: pageCount });
  }, [isBeyond, pageCount, setState]);

  // The sample's own words are no title for the page it stands on.
  useDocumentTitle(isAsked && q !== ourStart ? labels.tab(q) : null);

  /* ---- Ways to another answer ---- */

  /** What was pressed goes with the old results, so the focus waits for the new ones. */
  const toHeading = useRef(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: each answer counts
  useEffect(() => {
    if (isLoading || !toHeading.current) return;
    toHeading.current = false;
    // Safari leaves the page where it is, at the foot of the results from before.
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView?.({ block: "nearest" });
  }, [isLoading, key]);

  /** A real link, for a new tab and for a page whose script isn't there yet. */
  const to = (change: Partial<typeof state>) => ({
    href: writeAddress(fields, { ...state, ...change }, address) || "?",
    onClick: (event: MouseEvent) => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      toHeading.current = true;
      setState(change, { history: "push" });
    },
  });
  const lookFor = (words: string) => {
    // Whoever types stays in the field, whatever was pressed before.
    toHeading.current = false;
    setState({ q: words });
  };

  /* ---- What it says ---- */

  const shownFor = held?.q ?? q;
  const isNothing = !hasFailed && held !== null && everything === 0;
  const isOtherKind = !hasFailed && held !== null && everything > 0 && total === 0;
  const title = !isAsked
    ? popular.length > 0 && labels.empty
    : hasFailed
      ? labels.failed
      : held === null
        ? labels.searching
        : isNothing
          ? labels.nothing(shownFor)
          : isOtherKind && heldKind
            ? labels.nothingIn(labels.kinds[heldKind]?.all ?? heldKind, shownFor)
            : labels.found(number.format(total), shownFor, total);
  const said = isAsked ? title || "" : isShort(q) ? labels.short : "";

  const links = (list: readonly { label: string; href: string }[]) => (
    <ul className="m-0 grid list-none grid-cols-1 gap-y-1 p-0">
      {list.map(({ label, href }) => (
        <li key={href}>
          <a href={href} className={cn(linkClasses, "inline-block py-1.5")}>
            {label}
          </a>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="grid grid-cols-1">
      <label htmlFor={fieldId} className="mb-2 font-medium">
        {labels.field}
      </label>
      <search className="z-10 -mx-1 bg-(--glowyx-section-ground,var(--background)) px-1 pt-1 pb-3 @max-2xl/section:sticky @max-2xl/section:top-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))] @2xl/section:max-w-2xl">
        {/* Without the script Enter still sends the words, and the server answers. */}
        <form method="get" onSubmit={(event: FormEvent) => event.preventDefault()}>
          <SearchField
            id={fieldId}
            name="q"
            size="lg"
            value={typed}
            onValueChange={setTyped}
            onSearch={lookFor}
            delay={250}
            loading={isSlow}
            loadingLabel={labels.searching}
            clearLabel={labels.clear}
            resultText={isLoading ? "" : said}
            autoComplete="off"
          />
        </form>
      </search>

      {(title || isShort(q)) && (
        <div
          className={cn(
            "mt-3 grid grid-cols-1 gap-y-6",
            isAsked &&
              "@5xl/section:mt-7 @5xl/section:grid-cols-[13rem_minmax(0,1fr)] @5xl/section:gap-x-12",
          )}
        >
          {isAsked && kinds.length > 1 && !isNothing && !hasFailed && (
            <ChoiceChips
              aria-label={labels.kindsLabel}
              value={kind ?? "all"}
              onValueChange={(chosen) =>
                setState({ kind: kinds.find((one) => one === chosen) ?? null }, { history: "push" })
              }
              locale={locale}
              // Without scripts the field and the pages still work, as a form and as links. These would not.
              className="noscript:hidden @5xl/section:*:data-[slot=choice-chips-row]:flex-col @5xl/section:*:data-[slot=choice-chips-row]:items-start"
            >
              <ChoiceChip value="all" count={held ? everything : undefined}>
                {labels.all}
              </ChoiceChip>
              {kinds.map((one) => (
                <ChoiceChip
                  key={one}
                  value={one}
                  count={held ? (counts[one] ?? 0) : undefined}
                  disabled={held !== null && !counts[one] && one !== kind}
                >
                  {labels.kinds[one]?.all}
                </ChoiceChip>
              ))}
            </ChoiceChips>
          )}

          <div
            aria-busy={isLoading || undefined}
            className={cn(
              "min-w-0 max-w-2xl @5xl/section:col-start-2",
              !isAsked && "@5xl/section:col-start-1",
              (isNothing || hasFailed) && "@5xl/section:col-span-full @5xl/section:col-start-1",
            )}
          >
            {isShort(q) && <p className="mb-6 text-muted-foreground">{labels.short}</p>}
            {title && (
              <Heading
                ref={heading}
                tabIndex={-1}
                className="scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+5rem)] rounded-sm font-(--glowyx-heading-weight,700) text-xl leading-snug focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-solid"
                suppressHydrationWarning
              >
                {title}
              </Heading>
            )}

            {!isAsked && popular.length > 0 && <div className="mt-3">{links(popular)}</div>}

            {hasFailed && (
              <>
                <p className="mt-2 text-muted-foreground">{labels.failedText}</p>
                <Button
                  variant="outline"
                  className="mt-5"
                  loading={isLoading}
                  onClick={() => {
                    toHeading.current = true;
                    setAttempt((last) => last + 1);
                  }}
                >
                  {labels.retry}
                </Button>
              </>
            )}

            {isAsked && !hasFailed && held === null && isSlow && (
              <SkeletonRows rows={5} lines={2} className="mt-5" />
            )}

            {isAsked && isNothing && (
              <Nothing
                near={answer?.near ?? []}
                to={to}
                labels={labels}
                hasMore={popular.length > 0 || ask !== null}
              >
                {popular.length > 0 && (
                  <div>
                    <Title className="mb-2 font-semibold">{labels.popular}</Title>
                    {links(popular)}
                  </div>
                )}
                {ask && (
                  <div>
                    <Title className="mb-2 font-semibold">{labels.ask}</Title>
                    <p className="text-muted-foreground">{ask.text}</p>
                    <div className="mt-1">{links(ask.links)}</div>
                  </div>
                )}
              </Nothing>
            )}

            {isAsked && isOtherKind && (
              <a
                {...to({ kind: null })}
                className={cn(buttonVariants({ variant: "outline" }), "mt-5")}
              >
                {labels.showAll(number.format(everything))}
              </a>
            )}

            {isAsked && !hasFailed && answer && total > 0 && (
              <div>
                {answer.best && held?.page === 1 && !heldKind && (
                  <Best best={answer.best} label={labels.best} as={Title} />
                )}
                <ol
                  // Safari takes a list without numbers for none.
                  // biome-ignore lint/a11y/noRedundantRoles: see above
                  role="list"
                  start={((held?.page ?? 1) - 1) * perPage + 1}
                  className="mt-2 list-none divide-y divide-border p-0"
                >
                  {answer.results.map((result) => (
                    <li key={result.href} className="py-5">
                      <Found
                        result={result}
                        words={answer.words ?? shownFor}
                        labels={labels}
                        locale={locale}
                        as={Title}
                      />
                    </li>
                  ))}
                </ol>
                {pageCount > 1 && (
                  <Pagination label={labels.pages} className="mt-4 justify-start">
                    <PaginationList className="justify-start">
                      <PaginationItem>
                        <PaginationPrevious
                          label={labels.previous}
                          disabled={page <= 1}
                          // Without scripts an old link may stand at a page that is no longer there.
                          {...to({ page: Math.max(1, Math.min(page - 1, pageCount)) })}
                        />
                      </PaginationItem>
                      {paginationRange({
                        page: Math.min(page, pageCount),
                        pageCount,
                        siblings: 0,
                      }).map((one, at) => (
                        <PaginationItem key={one === "ellipsis" ? `gap-${at}` : one}>
                          {one === "ellipsis" ? (
                            <PaginationEllipsis label={labels.morePages} />
                          ) : (
                            <PaginationLink
                              // At once, as the answer to the press: the results follow.
                              current={one === page}
                              aria-label={labels.page(number.format(one))}
                              suppressHydrationWarning
                              {...to({ page: one })}
                            >
                              {number.format(one)}
                            </PaginationLink>
                          )}
                        </PaginationItem>
                      ))}
                      <PaginationItem>
                        <PaginationNext
                          label={labels.next}
                          disabled={page >= pageCount}
                          {...to({ page: Math.min(pageCount, page + 1) })}
                        />
                      </PaginationItem>
                    </PaginationList>
                  </Pagination>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** One of those that were found. Marks are made by cutting the text up: a tag in it stays a text. */
function Found({
  result: { title, href, kind, text, date, size },
  words,
  labels,
  locale,
  as: Title,
}: {
  result: Result;
  words: string | readonly string[];
  labels: typeof ourLabels;
  locale: string;
  as: "h3";
}) {
  // A kind that the server has and this file doesn't know is a page like any other.
  const Icon = kind === "file" ? null : (icons[kind] ?? FileTextIcon);
  const ending = /\.([a-z\d]{2,4})(?:[?#]|$)/i.exec(href)?.[1]?.toUpperCase();
  const path = kind === "file" ? [] : pathOf(href);
  return (
    <article className="min-w-0">
      <Title className="font-semibold text-lg leading-snug">
        <a href={href} className={cn(linkClasses, "visited:text-muted-foreground")}>
          {title}
        </a>
      </Title>
      <p className="mt-1 text-pretty">
        <SearchHighlight query={words} excerpt={180} locale={locale}>
          {text}
        </SearchHighlight>
      </p>
      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-sm">
        <span className="inline-flex items-center gap-1.5">
          {Icon ? (
            <Icon aria-hidden="true" className="size-4 shrink-0" />
          ) : (
            <FileTypeIcon name={href} size="sm" showExtension={false} aria-hidden="true" />
          )}
          {kind === "file" && ending
            ? labels.file(ending, size === undefined ? null : formatBytes(size, { locale }))
            : labels.kinds[kind]?.one}
        </span>
        {date && <time dateTime={date}>{formatDate(date, { locale, dateStyle: "medium" })}</time>}
        {path.length > 0 && (
          <bdi dir="ltr" className="min-w-0 @max-2xl/section:hidden">
            {path.map((part, at) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a path has no other order
              <Fragment key={at}>
                {at > 0 && <span aria-hidden="true"> › </span>}
                {part}{" "}
              </Fragment>
            ))}
          </bdi>
        )}
      </p>
    </article>
  );
}

function Best({
  best,
  label,
  as: Title,
}: {
  best: NonNullable<Answer["best"]>;
  label: string;
  as: "h3";
}) {
  return (
    <div className="mt-5 rounded-(--glowyx-radius-card,var(--radius-xl)) border border-border bg-card p-5 text-card-foreground">
      <Badge variant="secondary">{label}</Badge>
      <Title className="mt-3 font-semibold text-lg leading-snug">{best.title}</Title>
      <p className="mt-1 text-pretty text-muted-foreground">{best.text}</p>
      <a
        href={best.link.href}
        className={cn(
          buttonVariants({ variant: "outline" }),
          "wrap-anywhere mt-4 h-auto min-h-10 max-w-full whitespace-normal py-2 text-center",
        )}
      >
        {best.link.label}
        <ArrowRightIcon aria-hidden="true" className="rtl:rotate-180" />
      </a>
    </div>
  );
}

/** No end of the road: other words, pages that are asked for a lot, and a person. */
function Nothing({
  near,
  to,
  labels,
  hasMore,
  children,
}: {
  near: readonly string[];
  to: (change: { q: string; kind: null }) => { href: string; onClick: (event: MouseEvent) => void };
  labels: typeof ourLabels;
  hasMore: boolean;
  children: ReactNode;
}) {
  return (
    <>
      {near.length > 0 && (
        <p className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-lg">
          {labels.near}
          {near.map((words) => (
            <a key={words} {...to({ q: words, kind: null })} className={cn(linkClasses, "py-1")}>
              {words}
            </a>
          ))}
        </p>
      )}
      {hasMore && (
        <div className="mt-8 grid grid-cols-1 gap-x-12 gap-y-8 border-border border-t pt-8 @2xl/section:grid-cols-2">
          {children}
        </div>
      )}
    </>
  );
}
