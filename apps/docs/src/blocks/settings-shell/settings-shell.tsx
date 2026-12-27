"use client";

import { cn } from "cn";
import {
  BackLink,
  Container,
  type ContainerProps,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
  type LeaveRouter,
  Link,
  MatchText,
  NavList,
  NavListBadge,
  NavListGroup,
  NavListIcon,
  NavListItem,
  NavListLink,
  RouteAnnouncer,
  SaveBar,
  SearchField,
  SettingsGroup,
  SettingsList,
  SettingsRow,
  SettingsRowDescription,
  SettingsRowIcon,
  SettingsRowLabel,
  Skeleton,
  SkipLink,
  useSettingsBar,
  useSettingsChanges,
} from "glowyx-ui";
import { ChevronRightIcon, LockIcon } from "lucide-react";
import { type ReactNode, type RefObject, useEffect, useId, useRef, useState } from "react";
import {
  groups as ourGroups,
  home as ourHome,
  keeper as ourKeeper,
  labels as ourLabels,
  leave as ourLeave,
  locale as ourLocale,
  marks as ourMarks,
  samplePage as ourSamplePage,
  timeZone as ourTimeZone,
  type SettingsPage,
  type SettingsPageGroup,
  text,
} from "./settings-shell-data";
import { SamplePage } from "./settings-shell-sample";
import { findSettings, matchedIn } from "./settings-shell-search";

type Labels = typeof ourLabels;

export interface SettingsShellProps extends Omit<ContainerProps, "children" | "title" | "render"> {
  /** The page: its panels, one below the other. */
  children?: ReactNode;
  /** The address of the open page, such as "/settings/profile". That of `home` shows the list of all pages. */
  path?: string;
  groups?: readonly SettingsPageGroup[];
  home?: string;
  /** The title of the list of all pages. */
  title?: ReactNode;
  description?: ReactNode;
  /** The title of the open page. Default: its name in `groups`. */
  pageTitle?: ReactNode;
  /** The line below it. Default: its `text` in `groups`. `null` for none. */
  pageDescription?: ReactNode;
  /** Buttons beside the title of the open page. */
  actions?: ReactNode;
  leave?: { label: string; href: string } | null;
  /** What the person may do. Default: everything. The page itself still has to ask on the server. */
  rights?: readonly string[];
  /** What waits for somebody on a page, by its address: `{ "/settings/billing": "Card refused" }`. */
  marks?: Readonly<Record<string, string>>;
  /** Whom to ask for a page that one may not open. */
  keeper?: { name: string; href?: string } | null;
  /** Shows the shape of two panels in place of the page. */
  loading?: boolean;
  /** The app's router, for the question before somebody leaves with changes. */
  router?: LeaveRouter;
  samplePage?: typeof ourSamplePage;
  /** The level of the title. The panels begin one below. */
  headingLevel?: 1 | 2 | 3;
  labels?: Partial<Labels>;
  locale?: string;
  timeZone?: string;
}

/** The page whose address it is, or that lies above it: of several that fit, the longest. */
function pageOf(groups: readonly SettingsPageGroup[], path: string) {
  const address = path.split(/[?#]/, 1)[0] ?? "";
  return groups
    .flatMap((group) => group.pages.map((page) => ({ group, page })))
    .filter(({ page: { href } }) => address === href || address.startsWith(`${href}/`))
    .sort((a, b) => b.page.href.length - a.page.href.length)[0];
}

/** Two columns from 48rem on. The list of all pages has the same, so that nothing jumps on the way to one. */
const columns =
  "@3xl/settings:grid @3xl/settings:grid-cols-[12rem_minmax(0,46rem)] @3xl/settings:gap-x-8 @5xl/settings:grid-cols-[15rem_minmax(0,46rem)] @5xl/settings:gap-x-12";

/** The frame round every page of the settings: a list of them in groups, a search, and the open page. */
export function SettingsShell({
  children,
  path = "/settings/general",
  groups = ourGroups,
  home = ourHome,
  title = text.title,
  description = text.description,
  pageTitle,
  pageDescription,
  actions,
  leave = ourLeave,
  rights,
  marks = ourMarks,
  keeper = ourKeeper,
  loading = false,
  router,
  samplePage = ourSamplePage,
  headingLevel = 1,
  labels: ownLabels,
  locale = ourLocale,
  timeZone = ourTimeZone,
  className,
  ...props
}: SettingsShellProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const pageId = useId();
  const page = useRef<HTMLDivElement>(null);
  const [words, setWords] = useState("");
  const show = useArrival(page, path);

  const may = ({ right }: SettingsPage) => !right || !rights || rights.includes(right);
  const seen = groups
    .map((group) => ({ ...group, pages: group.pages.filter((one) => may(one) || one.ask) }))
    .filter(({ pages }) => pages.length > 0);
  const isHome = path.split(/[?#]/, 1)[0]?.replace(/\/$/, "") === home;
  const open = pageOf(groups, path);
  const isClosed = open !== undefined && !may(open.page);

  const line = isClosed || pageDescription === undefined ? open?.page.text : pageDescription;

  const Title = `h${headingLevel}` as "h1";
  const query = words.trim();
  const hits = query
    ? findSettings(seen, query, (href) =>
        seen.some(({ pages }) => pages.some((one) => one.href === href && may(one))),
      )
    : [];
  const list = { seen, may, marks, labels };
  const search = (
    <SearchField
      aria-label={labels.search}
      placeholder={labels.search}
      clearLabel={labels.clearSearch}
      value={words}
      onValueChange={setWords}
      onKeyDown={(event) => {
        // The first hit is the best one.
        if (event.key !== "Enter" || !hits[0] || event.nativeEvent.isComposing) return;
        event.currentTarget
          .closest("[data-settings]")
          ?.querySelector<HTMLElement>("[data-settings-hits] a")
          ?.click();
      }}
      resultText={
        query ? (hits.length > 0 ? labels.found(hits.length) : labels.none(query)) : undefined
      }
      className="noscript:hidden"
    />
  );
  const found = query && (
    <Hits
      hits={hits}
      words={query}
      labels={labels}
      onChoose={(href) => {
        setWords("");
        show(href);
      }}
    />
  );

  return (
    <Container
      {...props}
      data-settings=""
      className={cn(
        "wrap-break-word @container/settings text-foreground",
        // What the search has led to stands out for a moment.
        "[&_[data-found]]:rounded-xl [&_[data-found]]:outline-2 [&_[data-found]]:outline-primary [&_[data-found]]:outline-offset-4 [&_[data-found]]:outline-solid",
        className,
      )}
    >
      {isHome ? (
        <div className="flex flex-col gap-8 py-6 @3xl/settings:py-10">
          <div className={cn(columns, "flex flex-col gap-5")}>
            <header className="flex min-w-0 flex-col items-start gap-2 *:max-w-full @3xl/settings:col-span-full">
              {leave && <BackLink href={leave.href}>{leave.label}</BackLink>}
              <Title className="font-semibold text-2xl tracking-tight @3xl/settings:text-3xl">
                {title}
              </Title>
              {description && <p className="text-pretty text-muted-foreground">{description}</p>}
            </header>
            <div className="min-w-0 @3xl/settings:col-start-2">{search}</div>
          </div>
          {found ? (
            <div className={columns}>
              <div className="min-w-0 @3xl/settings:col-start-2">{found}</div>
            </div>
          ) : (
            <Everything {...list} headingLevel={(headingLevel + 1) as 2} />
          )}
        </div>
      ) : (
        <div className={cn(columns, "py-6 @3xl/settings:py-10 print:block")}>
          <div className="@max-3xl/settings:hidden print:hidden">
            <SkipLink href={`#${pageId}`}>{labels.skip}</SkipLink>
            <Column path={path}>
              {leave && (
                <BackLink href={leave.href} className="self-start">
                  {leave.label}
                </BackLink>
              )}
              {search}
              {found || <Pages {...list} path={path} />}
            </Column>
          </div>
          <div ref={page} id={pageId} className="flex min-w-0 flex-col gap-6">
            <header className="flex min-w-0 flex-col items-start gap-1.5 *:max-w-full">
              <BackLink href={home} className="mb-2 @3xl/settings:hidden print:hidden">
                {title}
              </BackLink>
              {open && (
                <p className="flex min-w-0 items-center gap-1.5 text-muted-foreground text-sm [&>svg]:size-4 [&>svg]:shrink-0">
                  {open.group.icon}
                  <span className="min-w-0">{open.group.scope}</span>
                </p>
              )}
              <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-3">
                <Title className="min-w-0 max-w-full font-semibold text-2xl tracking-tight">
                  {isClosed ? open.page.label : (pageTitle ?? open?.page.label ?? title)}
                </Title>
                {!isClosed && actions}
              </div>
              {line && <p className="text-pretty text-muted-foreground">{line}</p>}
            </header>
            {isClosed ? (
              <Closed
                page={open.page.label}
                keeper={keeper}
                labels={labels}
                headingLevel={headingLevel + 1}
              />
            ) : loading ? (
              <Loading label={labels.loading} />
            ) : (
              (children ?? (
                <SamplePage
                  page={samplePage}
                  labels={labels.sample}
                  headingLevel={headingLevel + 1}
                  locale={locale}
                  timeZone={timeZone}
                />
              ))
            )}
            <Bar router={router} labels={labels.bar} />
          </div>
        </div>
      )}
      <RouteAnnouncer path={path} />
    </Container>
  );
}

/**
 * Brings people to the panel that the page's address names, and lights it up for a moment. The function it
 * gives does so for a link to the page that is open already.
 */
function useArrival(page: RefObject<HTMLElement | null>, path: string) {
  const again = useRef<(id: string) => unknown>(() => {});
  // biome-ignore lint/correctness/useExhaustiveDependencies: another page is another place to arrive at
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let lit: HTMLElement | undefined;
    let later: MutationObserver | undefined;
    const goOut = () => {
      clearTimeout(timer);
      lit?.removeAttribute("data-found");
    };
    const arrive = (id: string) => {
      const place = id && document.getElementById(id);
      if (!place || !page.current?.contains(place)) return false;
      goOut();
      lit = place;
      place.setAttribute("data-found", "");
      timer = setTimeout(goOut, 2500);
      if (!place.hasAttribute("tabindex")) place.tabIndex = -1;
      place.focus({ preventScroll: true });
      place.scrollIntoView?.({ block: "start" });
      return true;
    };
    const stop = () => later?.disconnect();
    const read = () => {
      stop();
      let id = "";
      try {
        id = decodeURIComponent(window.location.hash.slice(1));
      } catch {
        // A broken percent sign names nothing.
      }
      if (!id || arrive(id) || !page.current) return;
      // The page may still be loading. Whoever does something meanwhile stays where they are.
      later = new MutationObserver(() => {
        if (arrive(id)) stop();
      });
      later.observe(page.current, { childList: true, subtree: true });
    };
    again.current = arrive;
    read();
    window.addEventListener("hashchange", read);
    window.addEventListener("pointerdown", stop, true);
    window.addEventListener("keydown", stop, true);
    return () => {
      goOut();
      stop();
      window.removeEventListener("hashchange", read);
      window.removeEventListener("pointerdown", stop, true);
      window.removeEventListener("keydown", stop, true);
    };
  }, [path, page]);
  return (href: string) => {
    const { pathname, hash } = new URL(href, window.location.href);
    // The address may be the same as before, and then nobody hears of it.
    if (pathname === window.location.pathname && hash === window.location.hash) {
      again.current(hash.slice(1));
    }
  };
}

interface ListProps {
  seen: readonly SettingsPageGroup[];
  may: (page: SettingsPage) => boolean;
  marks: Readonly<Record<string, string>>;
  labels: Labels;
}

/** The column beside the page. It stays in sight, and scrolls by itself where the window is low. */
function Column({ path, children }: { path: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: another page is when to look
  useEffect(() => {
    const link = box.current?.querySelector("[aria-current]");
    if (!box.current || !link) return;
    const around = box.current.getBoundingClientRect();
    const { top, bottom } = link.getBoundingClientRect();
    // Not by scrollIntoView(), which would move the page as well.
    if (bottom > around.bottom || top < around.top) {
      box.current.scrollTop += (top + bottom - around.top - around.bottom) / 2;
    }
  }, [path]);
  return (
    <div
      ref={box}
      // The room at the sides is for the focus rings, which a box that scrolls would cut off.
      className="-mx-3.5 -my-1 sticky top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+1.5rem)] flex max-h-[calc(100dvh-var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-3rem)] flex-col gap-4 overflow-y-auto overscroll-contain px-3.5 py-1"
    >
      {children}
    </div>
  );
}

function Pages({ seen, may, marks, labels, path }: ListProps & { path: string }) {
  const changes = useSettingsChanges();
  return (
    <NavList label={labels.nav} path={path} size="sm" className="-mx-2.5 w-auto">
      {seen.map((group) => (
        <NavListGroup key={group.label} label={group.label}>
          {group.pages.map((page) => {
            const isOpen = pageOf([{ ...group, pages: [page] }], path) !== undefined;
            const mark = marks[page.href];
            return (
              <NavListItem key={page.href}>
                <NavListLink href={page.href}>
                  <NavListIcon>{page.icon}</NavListIcon>
                  {page.label}
                  {!may(page) ? (
                    <NavListBadge
                      variant="outline"
                      label={labels.closed}
                      className="border-transparent px-0"
                    >
                      <LockIcon className="size-3.5 text-muted-foreground" />
                    </NavListBadge>
                  ) : isOpen && changes > 0 ? (
                    <NavListBadge
                      label={labels.unsaved(changes)}
                      className="size-2 min-h-0 bg-primary p-0"
                    >
                      {""}
                    </NavListBadge>
                  ) : (
                    mark && (
                      <NavListBadge variant="error" label={mark} className="max-w-1/2 *:truncate">
                        {mark}
                      </NavListBadge>
                    )
                  )}
                </NavListLink>
              </NavListItem>
            );
          })}
        </NavListGroup>
      ))}
    </NavList>
  );
}

/** The list of all pages, which on a phone is the way to each of them. */
function Everything({
  seen,
  may,
  marks,
  labels,
  headingLevel,
}: ListProps & { headingLevel: 2 | 3 | 4 }) {
  return (
    <nav aria-label={labels.nav}>
      <SettingsList className="gap-8 @3xl/settings:gap-10">
        {seen.map((group) => (
          <SettingsGroup
            key={group.label}
            title={group.label}
            description={group.scope}
            headingLevel={headingLevel}
            className={columns}
          >
            {group.pages.map((page) => (
              <SettingsRow key={page.href} href={page.href}>
                <SettingsRowIcon>{page.icon}</SettingsRowIcon>
                <SettingsRowLabel>
                  {page.label}
                  {!may(page) && (
                    <>
                      <LockIcon
                        aria-hidden="true"
                        className="ms-1.5 inline size-3.5 text-muted-foreground"
                      />
                      <span className="sr-only">, {labels.closed}</span>
                    </>
                  )}
                </SettingsRowLabel>
                <SettingsRowDescription>
                  {may(page) && marks[page.href] && (
                    <>
                      <span className="font-medium text-destructive">{marks[page.href]}.</span>{" "}
                    </>
                  )}
                  {page.text}
                </SettingsRowDescription>
              </SettingsRow>
            ))}
          </SettingsGroup>
        ))}
      </SettingsList>
    </nav>
  );
}

interface HitsProps {
  hits: ReturnType<typeof findSettings>;
  words: string;
  labels: Labels;
  onChoose: (href: string) => void;
}

/** What the search has found, in place of the pages. */
function Hits({ hits, words, labels, onChoose }: HitsProps) {
  if (hits.length === 0) {
    return (
      <p className="text-pretty text-sm">
        {labels.none(words)} <span className="text-muted-foreground">{labels.noneHint}</span>
      </p>
    );
  }
  return (
    <nav aria-label={labels.search} data-settings-hits="">
      <ul className="-mx-2.5 flex flex-col gap-0.5">
        {hits.map(({ label, href, page }) => (
          <li key={href}>
            <a
              href={href}
              onClick={() => onChoose(href)}
              className="group flex min-h-10 min-w-0 items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm hover:bg-muted focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-solid"
            >
              <span className="flex min-w-0 grow flex-col">
                <MatchText text={label} ranges={matchedIn(label, words)} className="font-medium" />
                {page && <span className="text-muted-foreground text-xs">{page}</span>}
              </span>
              <ChevronRightIcon
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground rtl:rotate-180"
              />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

interface ClosedProps extends Pick<SettingsShellProps, "keeper"> {
  page: string;
  labels: Labels;
  headingLevel: number;
}

/** In place of a page that one may not open: whose it is, and a way to ask. */
function Closed({ page, keeper, labels, headingLevel }: ClosedProps) {
  const Heading = `h${headingLevel}` as "h2";
  return (
    <EmptyState variant="card">
      <EmptyStateMedia>
        <LockIcon />
      </EmptyStateMedia>
      <EmptyStateTitle render={<Heading />}>{labels.noRight(page)}</EmptyStateTitle>
      {keeper && <EmptyStateDescription>{labels.noRightText(keeper.name)}</EmptyStateDescription>}
      {keeper?.href && (
        <EmptyStateActions>
          <Link href={keeper.href}>{labels.askKeeper(keeper.name)}</Link>
        </EmptyStateActions>
      )}
    </EmptyState>
  );
}

/** Two panels as they will be, so that nothing moves far when they come. */
function Loading({ label }: { label: string }) {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">{label}</span>
      {[2, 1].map((fields) => (
        <div
          key={fields}
          className="flex flex-col gap-6 rounded-xl border border-border bg-card p-6"
        >
          <div className="flex flex-col gap-2">
            <Skeleton className="h-5 w-40 max-w-full" />
            <Skeleton className="h-4 w-72 max-w-full" />
          </div>
          {Array.from({ length: fields }, (_, at) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: they are all the same
            <div key={at} className="flex flex-col gap-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/** One bar for every panel of the page that has `save="bar"`. It comes up with the first change. */
function Bar({ router, labels }: { router: LeaveRouter | undefined; labels: Labels["bar"] }) {
  return <SaveBar {...useSettingsBar()} router={router} labels={labels} />;
}
