"use client";

import { cn } from "cn";
import {
  type AddressSearch,
  Avatar,
  AvatarFallback,
  AvatarImage,
  addressField,
  Badge,
  Button,
  EmptyState,
  EmptyStateDescription,
  EmptyStateTitle,
  initialsOf,
  Link,
  LocalTime,
  type LocalTimeLabels,
  matchScore,
  NativeSelect,
  OrgChart,
  PersonLinks,
  Presence,
  SearchField,
  SegmentedControl,
  SegmentedControlItem,
  safeUrl,
  useAddressState,
  useAnnounce,
  useNow,
  useRemembered,
  useStableCallback,
} from "glowyx-ui";
import { MoonIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type FocusEvent,
  forwardRef,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  type DirectoryGroup,
  type DirectoryLoad,
  type DirectoryPerson,
  type DirectoryPlace,
  type DirectoryView,
  labels as ourLabels,
  locale as ourLocale,
  now as ourNow,
  people as ourPeople,
  places as ourPlaces,
  teams as ourTeams,
  timeLabels as ourTimeLabels,
  statuses,
  text,
} from "./people-directory-data";

/** So many are drawn, and so many more with each press. */
const PAGE = 100;
/** How long after a letter the server is asked. */
const PAUSE = 250;
/** After so long without an answer people can try again. */
const PATIENCE = 30_000;
const DAY = 86_400_000;
const views: readonly DirectoryView[] = ["cards", "list", "teams"];

export interface PeopleDirectoryProps extends Omit<ComponentPropsWithoutRef<"section">, "title"> {
  title?: ReactNode;
  /** Everybody, or a function that loads them page by page. */
  people?: readonly DirectoryPerson[] | DirectoryLoad | undefined;
  teams?: readonly DirectoryGroup[] | undefined;
  places?: readonly DirectoryPlace[] | undefined;
  /** How they are shown. Default: what this reader chose last, else `defaultView`. */
  view?: DirectoryView | undefined;
  /** Default "cards". */
  defaultView?: DirectoryView | undefined;
  onViewChange?: ((view: DirectoryView) => void) | undefined;
  /** Stands before the names in the address. Default `""`. */
  prefix?: string | undefined;
  /** The query of the page's address as your server has it: the page's `searchParams`. */
  address?: AddressSearch | undefined;
  /** Writes the address in place of `window.history`, for a router that keeps a state of its own. */
  navigate?: ((search: string, history: "replace" | "push") => void) | undefined;
  /** Draws the links with your router's own: `({ href }) => <NextLink href={href} />`. */
  renderLink?: ((link: { href: string }) => ReactElement) | undefined;
  now?: string | number | Date | undefined;
  /** The level of the title. Default 2. */
  headingLevel?: 1 | 2 | 3 | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  timeLabels?: Partial<LocalTimeLabels> | undefined;
  locale?: string | undefined;
}

interface Loaded {
  key: string;
  people: readonly DirectoryPerson[];
  cursor: string | null;
  /** `again` is another try after one that failed. */
  status: "loading" | "again" | "done" | "failed";
}

const scripts: Readonly<Record<string, RegExp>> = {
  Latn: /\p{Script=Latin}/u,
  Cyrl: /\p{Script=Cyrillic}/u,
  Grek: /\p{Script=Greek}/u,
  Arab: /\p{Script=Arabic}/u,
  Hebr: /\p{Script=Hebrew}/u,
};
/** Comes after everything else that begins with the same letters. */
const LAST = "\uffff";

/**
 * By name as the language has it, each with the letter that it stands under. Đ is among D in English, Å a letter of its
 * own in Swedish, and Ch one in Czech. Names in another script are at the end under one word, and what begins with no
 * letter at the start.
 */
function lettered(people: readonly DirectoryPerson[], locale: string, other: string) {
  const order = new Intl.Collator(locale);
  const base = new Intl.Collator(locale, { sensitivity: "base" });
  const script = new Intl.Locale(locale).maximize().script ?? "";
  const own = scripts[script];
  const letters = new Set(script === "Latn" ? "ABCDEFGHIJKLMNOPQRSTUVWXYZ" : "");
  const rows = people.map((person) => {
    const name = (person.sortAs ?? person.name).trim();
    const [first = "", second = ""] = name;
    const isLetter = /\p{L}/u.test(first);
    const isOwn = !isLetter || !own || own.test(first);
    if (isLetter && isOwn) {
      const large = first.toLocaleUpperCase(locale);
      letters.add(large).add(large.normalize("NFD").replace(/\p{M}/gu, ""));
      const two = large + second.toLocaleLowerCase(locale);
      if (second && order.compare(two, large + LAST) > 0) letters.add(two);
    }
    return { person, name, isOwn, letter: other };
  });
  rows.sort((a, b) => Number(b.isOwn) - Number(a.isOwn) || order.compare(a.name, b.name));
  const heads: string[] = [];
  for (const letter of [...letters].sort(order.compare)) {
    const last = heads.at(-1);
    if (last === undefined || order.compare(last + LAST, letter) < 0) heads.push(letter);
  }
  let at = -1;
  for (const row of rows) {
    if (!row.isOwn) break;
    while (at + 1 < heads.length && base.compare(heads[at + 1] ?? "", row.name) <= 0) at += 1;
    row.letter = heads[at] ?? "#";
  }
  return rows;
}

/** The hour on the clock of a place, or NaN for a zone that nobody knows. */
function hourIn(time: number, timeZone: string) {
  try {
    const hour = new Intl.DateTimeFormat("en-GB-u-nu-latn", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone,
    });
    return Number(hour.format(time));
  } catch {
    return Number.NaN;
  }
}

/** Whether somebody comes back to themselves on the way up. */
function isInCircle(person: DirectoryPerson, all: ReadonlyMap<string, DirectoryPerson>) {
  const met = new Set<string>();
  let boss = all.get(person.manager ?? "");
  while (boss && !met.has(boss.id)) {
    if (boss.id === person.id) return true;
    met.add(boss.id);
    boss = all.get(boss.manager ?? "");
  }
  return false;
}

/** Everybody by name, team or place, with who is in today and how to reach them. */
export const PeopleDirectory = forwardRef<HTMLElement, PeopleDirectoryProps>(
  function PeopleDirectory(
    {
      title = text.title,
      people = ourPeople,
      teams = ourTeams,
      places = ourPlaces,
      view: ownView,
      defaultView = "cards",
      onViewChange,
      prefix,
      address,
      navigate,
      renderLink,
      now: ownNow,
      headingLevel = 2,
      labels: ownLabels,
      timeLabels = ourTimeLabels,
      locale = ourLocale,
      className,
      onFocus,
      onBlur,
      ...props
    },
    ref,
  ) {
    const labels = useMemo(() => ({ ...ourLabels, ...ownLabels }), [ownLabels]);
    const id = useId();
    const Heading = `h${headingLevel}` as "h2";
    const Below = `h${headingLevel + 1}` as "h3";
    const Under = `h${headingLevel + 2}` as "h4";
    const written = useMemo(() => new Intl.NumberFormat(locale), [locale]);
    // The sample stands still on its day.
    const isSample = people === ourPeople;
    const now = useNow({
      every: "minute",
      now: ownNow ?? (isSample ? ourNow : undefined),
      paused: isSample,
    });

    // ---- What is asked for.

    const [asked, setAsked] = useAddressState(
      { q: addressField.text(""), team: addressField.text(""), place: addressField.text("") },
      { prefix, initial: address, navigate },
    );
    const team = teams.some((one) => one.id === asked.team) ? asked.team : "";
    const place = places.some((one) => one.id === asked.place) ? asked.place : "";
    const query = asked.q.trim();
    const key = JSON.stringify([query, team, place]);

    const remembered = useRemembered<DirectoryView>("glowyx-people-view", {
      defaultValue: defaultView,
      parse: (raw) => views.find((one) => one === raw),
    });
    const view = ownView ?? remembered.value;
    const show = (next: DirectoryView) => {
      if (!ownView) remembered.setValue(next);
      onViewChange?.(next);
    };

    // ---- Who is found.

    const load = typeof people === "function" ? people : undefined;
    const [loaded, setLoaded] = useState<Loaded>({
      key: "",
      people: [],
      cursor: null,
      status: "loading",
    });
    const asking = useRef<AbortController | undefined>(undefined);

    const ask = useStableCallback(async (more: boolean) => {
      if (!load) return;
      asking.current?.abort();
      const stop = new AbortController();
      asking.current = stop;
      const cursor = more ? loaded.cursor : null;
      setLoaded((last) => ({ ...last, status: last.status === "failed" ? "again" : "loading" }));
      const fail = () => {
        clearTimeout(patience);
        if (stop.signal.aborted) return;
        // What was found for another question is none of this one.
        setLoaded((last) => ({
          key,
          people: more ? last.people : [],
          cursor: more ? last.cursor : null,
          status: "failed",
        }));
        // An answer that comes after all is no answer any more.
        stop.abort();
      };
      const patience = setTimeout(fail, PATIENCE);
      try {
        const answer = await load({ query, team, place, cursor, signal: stop.signal });
        const next = [...answer.people];
        clearTimeout(patience);
        if (stop.signal.aborted) return;
        setLoaded((last) => {
          const before = more ? last.people : [];
          const known = new Set(before.map((one) => one.id));
          return {
            key,
            people: [...before, ...next.filter((one) => !known.has(one.id))],
            cursor: answer.cursor ?? null,
            status: "done",
          };
        });
      } catch {
        fail();
      }
    });
    const hasAsked = useRef(false);
    const isLoader = !!load;
    useEffect(() => {
      if (!isLoader || key === "") return;
      const wait = hasAsked.current ? PAUSE : 0;
      hasAsked.current = true;
      asking.current?.abort();
      const timer = setTimeout(() => void ask(false), wait);
      return () => clearTimeout(timer);
    }, [key, isLoader, ask]);
    useEffect(() => () => asking.current?.abort(), []);

    const nameOf = (all: readonly DirectoryGroup[], which: string) =>
      all.find((one) => one.id === which)?.label ?? which;
    const local = typeof people === "function" ? undefined : people;
    const found = useMemo(() => {
      if (!local) return loaded.people;
      return local.filter(
        (one) =>
          (!team || one.team === team) &&
          (!place || one.place === place) &&
          (!query ||
            matchScore(one.name, query, [
              one.role,
              teams.find((each) => each.id === one.team)?.label ?? "",
              places.find((each) => each.id === one.place)?.label ?? "",
            ]) !== null),
      );
    }, [local, loaded.people, query, team, place, teams, places]);
    const rows = useMemo(
      () => lettered(found, locale, labels.otherScripts),
      [found, locale, labels.otherScripts],
    );

    const [limit, setLimit] = useState({ key, count: PAGE });
    if (limit.key !== key) setLimit({ key, count: PAGE });
    // The chart needs everybody: it says how many are below each.
    const isChart = view === "teams";
    const drawn = isChart ? rows : rows.slice(0, limit.key === key ? limit.count : PAGE);
    const isWaiting = loaded.status === "loading" || loaded.status === "again";
    const isSearching = !!load && (isWaiting || loaded.key !== key);
    const isFailed = !!load && loaded.status === "failed" && loaded.key === key;
    const isAgain = !!load && loaded.status === "again" && loaded.key === key;
    const isPartial = !!load && loaded.cursor !== null;
    const hasMore = drawn.length < rows.length || isPartial || isFailed || isAgain;

    // ---- The focus, after a press that takes its button away, and on a letter.

    const root = useRef<HTMLElement | null>(null);
    const more = useRef<HTMLButtonElement>(null);
    const after = useRef<{ from: number } | { letter: string } | null>(null);
    const count = useRef<HTMLParagraphElement>(null);
    const { announce, region } = useAnnounce();
    /** What has the focus here. */
    const focused = useRef<Element | null>(null);

    useLayoutEffect(() => {
      const wanted = after.current;
      const { activeElement, body } = document;
      const isNowhere = !activeElement || activeElement === body;
      if (!wanted) {
        const isLost = isNowhere && !!focused.current && !focused.current.isConnected;
        if (isLost) count.current?.focus({ preventScroll: true });
        return;
      }
      if ("letter" in wanted) {
        const heading = root.current?.querySelector<HTMLElement>(
          `[data-letter="${CSS.escape(wanted.letter)}"]`,
        );
        if (!heading) return;
        after.current = null;
        heading.focus();
        return;
      }
      if (more.current) {
        // It has the focus still. Later it is another matter.
        if (!isSearching) after.current = null;
        return;
      }
      after.current = null;
      if (!isNowhere) return;
      (
        root.current?.querySelectorAll<HTMLElement>("[data-person]")[wanted.from] ?? count.current
      )?.focus();
    });

    const showMore = useStableCallback(() => {
      if (isSearching) return;
      after.current = { from: drawn.length };
      if (drawn.length < rows.length) setLimit({ key, count: limit.count + PAGE });
      else void ask(rows.length > 0);
    });
    // Goes on by itself as the button comes into view, once for each number of people.
    const gone = useRef("");
    const near = useStableCallback(() => {
      const mark = `${key} ${drawn.length}`;
      if (gone.current === mark || isSearching || isFailed) return;
      gone.current = mark;
      if (document.activeElement === more.current) after.current = { from: drawn.length };
      if (drawn.length < rows.length) setLimit({ key, count: limit.count + PAGE });
      else void ask(true);
    });
    useEffect(() => {
      const button = more.current;
      if (!hasMore || !button || drawn.length === 0 || typeof IntersectionObserver === "undefined")
        return;
      const observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) near();
      });
      observer.observe(button);
      return () => observer.disconnect();
    }, [hasMore, drawn.length, near]);

    const said =
      rows.length === 0
        ? labels.none
        : (isPartial ? labels.soFar : labels.count)(rows.length, written.format(rows.length));
    const announced = useRef(key);
    useEffect(() => {
      if (isSearching || announced.current === key) return;
      announced.current = key;
      announce(said);
    }, [key, isSearching, said, announce]);

    // ---- One person.

    /** For each zone once, as a company has few of them. */
    const hours = new Map<string, number>();
    const hourOf = (zone: string, time: number) => {
      const hour = hours.get(zone) ?? hourIn(time, zone);
      hours.set(zone, hour);
      return hour;
    };
    const nameView = (person: DirectoryPerson) => {
      // The address comes with the data: one that runs a script is no link.
      const to = safeUrl(person.href)?.href;
      return to ? (
        <Link
          data-person=""
          href={to}
          variant="quiet"
          tone="default"
          render={renderLink?.({ href: to })}
        >
          <bdi>{person.name}</bdi>
        </Link>
      ) : (
        <span
          data-person=""
          tabIndex={-1}
          className="rounded-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
        >
          <bdi>{person.name}</bdi>
        </span>
      );
    };
    const personView = (person: DirectoryPerson, isList: boolean) => {
      const zone = person.timeZone ?? places.find((one) => one.id === person.place)?.timeZone;
      const hour = zone && now !== null ? hourOf(zone, now) : Number.NaN;
      const since = now === null || !person.joined ? Number.NaN : now - Date.parse(person.joined);
      return (
        <div
          data-slot="people-directory-person"
          className={cn(
            "flex min-w-0 gap-3",
            isList ? "flex-wrap items-center" : "h-full flex-col items-start",
          )}
        >
          <Avatar size="lg">
            {person.picture && <AvatarImage src={person.picture} alt="" />}
            <AvatarFallback>{initialsOf(person.name)}</AvatarFallback>
          </Avatar>
          <div className={cn("flex min-w-0 flex-col gap-1", isList && "flex-auto basis-48")}>
            <Under className="font-semibold text-base">{nameView(person)}</Under>
            <p className="text-muted-foreground text-sm">
              <bdi>{person.role}</bdi> · <bdi>{nameOf(teams, person.team)}</bdi> ·{" "}
              <bdi>{nameOf(places, person.place)}</bdi>
            </p>
            {person.today && (
              <Presence
                status={statuses[person.today]}
                label={labels.today[person.today]}
                showLabel
              />
            )}
            {now !== null && zone && !Number.isNaN(hour) && (
              <p className="flex flex-wrap items-center gap-1 text-muted-foreground text-sm">
                <span className="sr-only">{labels.localTime(person.name)}: </span>
                <LocalTime
                  value={now}
                  timeZone={zone}
                  dateStyle="none"
                  timeStyle="short"
                  showZone="never"
                  locale={locale}
                  labels={timeLabels}
                />
                {(hour >= 22 || hour < 6) && (
                  <span className="flex items-center gap-1">
                    <MoonIcon aria-hidden="true" className="size-3.5" />
                    {labels.night}
                  </span>
                )}
              </p>
            )}
            {person.seat && (
              <p className="text-muted-foreground text-sm">
                <bdi>{labels.seat(person.seat)}</bdi>
              </p>
            )}
            {since >= 0 && since < 30 * DAY && <Badge variant="info">{labels.isNew}</Badge>}
          </div>
          <PersonLinks
            show="text"
            className={cn("text-sm", !isList && "mt-auto")}
            person={{ id: person.id, name: person.name }}
            links={[
              { kind: "email", href: person.email ?? "" },
              { kind: "phone", href: person.phone ?? "" },
            ]}
          />
        </div>
      );
    };

    const groups: { letter: string; people: DirectoryPerson[] }[] = [];
    for (const { person, letter } of drawn) {
      const last = groups.at(-1);
      if (last?.letter === letter) last.people.push(person);
      else groups.push({ letter, people: [person] });
    }
    const letters = [...new Set(rows.map((row) => row.letter))];
    const letterId = (letter: string) => `${id}letter-${letters.indexOf(letter)}`;

    const toLetter = (event: MouseEvent, letter: string) => {
      after.current = { letter };
      const at = rows.findIndex((row) => row.letter === letter);
      if (at >= drawn.length) {
        event.preventDefault();
        setLimit({ key, count: at + PAGE });
        return;
      }
      // The link goes there by itself.
      after.current = null;
      root.current?.querySelector<HTMLElement>(`[data-letter="${CSS.escape(letter)}"]`)?.focus();
    };

    const chart = useMemo(() => {
      if (!isChart) return [];
      const all = new Map(rows.map(({ person }) => [person.id, person]));
      // One that isn't among `teams` stands here by its id, or its people would be nowhere.
      const known = new Map(teams.map((one) => [one.id, one.label]));
      const own = new Set(rows.map(({ person }) => person.team));
      const roots = [...known.keys(), ...[...own].filter((one) => !known.has(one))]
        .filter((one) => own.has(one))
        .map((one) => ({
          ...{ id: `team:${one}`, label: known.get(one) ?? one },
          ...{ parent: null, person: null },
        }));
      return [
        ...roots,
        ...[...all.values()].map((person) => {
          const boss = all.get(person.manager ?? "");
          const isBelow = boss?.team === person.team && !isInCircle(person, all);
          return {
            id: person.id,
            label: person.name,
            parent: isBelow ? boss.id : `team:${person.team}`,
            person,
          };
        }),
      ];
    }, [isChart, rows, teams]);

    const focusIn = (event: FocusEvent<HTMLElement>) => {
      onFocus?.(event);
      focused.current = event.target;
    };
    const focusOut = (event: FocusEvent<HTMLElement>) => {
      onBlur?.(event);
      // A press elsewhere lets the focus go. The window that was left doesn't, and what is taken
      // away says nothing here.
      if (document.activeElement !== event.target) focused.current = null;
    };
    const titleId = `${id}title`;
    return (
      <section
        aria-labelledby={titleId}
        {...props}
        ref={(element) => {
          root.current = element;
          if (typeof ref === "function") ref(element);
          else if (ref) ref.current = element;
        }}
        className={cn(
          "@container flex w-full min-w-0 flex-col gap-4 p-4 text-foreground wrap-anywhere @2xl:p-6",
          className,
        )}
        onFocus={focusIn}
        onBlur={focusOut}
      >
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <Heading id={titleId} className="font-semibold text-xl">
            {title}
          </Heading>
          <p
            suppressHydrationWarning
            ref={count}
            tabIndex={-1}
            className="text-muted-foreground text-sm tabular-nums focus-visible:outline-hidden"
          >
            {isSearching ? labels.searching : said}
          </p>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <SearchField
            className="min-w-0 flex-[1_1_14rem]"
            aria-label={labels.search}
            placeholder={labels.searchHint}
            clearLabel={labels.clearSearch}
            loading={isSearching}
            loadingLabel={labels.searching}
            value={asked.q}
            onValueChange={(q) => setAsked({ q })}
          />
          <NativeSelect
            className="w-auto min-w-0 flex-[1_1_9rem] @2xl:flex-none"
            aria-label={labels.team}
            value={team}
            onValueChange={(next) => setAsked({ team: next })}
          >
            <option value="">{labels.allTeams}</option>
            {teams.map((one) => (
              <option key={one.id} value={one.id}>
                {one.label}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            className="w-auto min-w-0 flex-[1_1_9rem] @2xl:flex-none"
            aria-label={labels.place}
            value={place}
            onValueChange={(next) => setAsked({ place: next })}
          >
            <option value="">{labels.allPlaces}</option>
            {places.map((one) => (
              <option key={one.id} value={one.id}>
                {one.label}
              </option>
            ))}
          </NativeSelect>
          <SegmentedControl<DirectoryView>
            aria-label={labels.view}
            value={view}
            onValueChange={(next) => show(next)}
          >
            <SegmentedControlItem value="cards">{labels.cards}</SegmentedControlItem>
            <SegmentedControlItem value="list">{labels.list}</SegmentedControlItem>
            <SegmentedControlItem value="teams">{labels.teamsView}</SegmentedControlItem>
          </SegmentedControl>
        </div>
        {view !== "teams" && letters.length > 1 && (
          <nav aria-label={labels.letters}>
            <ul className="flex flex-wrap gap-1">
              {letters.map((letter) => (
                <li key={letter}>
                  <a
                    href={`#${letterId(letter)}`}
                    className="flex min-h-6 min-w-6 items-center justify-center rounded-sm px-1.5 text-sm underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
                    onClick={(event) => toLetter(event, letter)}
                  >
                    <bdi>{letter}</bdi>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        {rows.length === 0 ? (
          !isSearching &&
          !isFailed && (
            <EmptyState>
              <EmptyStateTitle render={<Below />}>{labels.none}</EmptyStateTitle>
              <EmptyStateDescription>{labels.noneText}</EmptyStateDescription>
            </EmptyState>
          )
        ) : isChart ? (
          <OrgChart
            label={labels.chart}
            nodes={chart}
            getId={(node) => node.id}
            getParentId={(node) => node.parent}
            getLabel={(node) => node.label}
            // Of a large company only the teams show at first.
            key={rows.length > PAGE ? "large" : "small"}
            {...(rows.length > PAGE ? { defaultOpenDepth: 1 } : { defaultExpanded: true as const })}
            layout="list"
            labels={{ team: labels.under, empty: labels.nobody }}
          >
            {(node) =>
              node.person ? (
                <span className="flex min-w-0 flex-col text-start">
                  <span className="font-medium">{nameView(node.person)}</span>
                  <span className="text-muted-foreground text-xs">
                    <bdi>{node.person.role}</bdi>
                    {node.person.today && <> · {labels.today[node.person.today]}</>}
                  </span>
                </span>
              ) : (
                <span className="font-semibold">
                  <bdi>{node.label}</bdi>
                </span>
              )
            }
          </OrgChart>
        ) : (
          <div className={cn("flex gap-4", view === "cards" ? "flex-wrap" : "flex-col")}>
            {groups.map((group) => (
              <div
                key={group.letter}
                className="flex min-w-0 max-w-full flex-col gap-2"
                // Letters with few names stand side by side.
                style={
                  view === "cards"
                    ? {
                        flex: `${group.people.length} 1 ${group.people.length * 15}rem`,
                        maxWidth: `min(100%, ${group.people.length * 24}rem)`,
                      }
                    : undefined
                }
              >
                <Below
                  id={letterId(group.letter)}
                  data-letter={group.letter}
                  tabIndex={-1}
                  className="scroll-mt-4 rounded-sm border-border border-b pb-1 font-semibold text-muted-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
                >
                  <bdi>{group.letter}</bdi>
                </Below>
                <ul
                  className={cn(
                    "grid min-w-0 gap-3",
                    view === "cards" && "grid-cols-[repeat(auto-fill,minmax(min(15rem,100%),1fr))]",
                  )}
                >
                  {group.people.map((person) => (
                    <li
                      key={person.id}
                      className={cn(
                        "min-w-0",
                        view === "cards" && "rounded-lg border border-border bg-card p-4",
                        view === "list" && "border-border border-b pb-3 last:border-0",
                      )}
                    >
                      {personView(person, view === "list")}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
        {hasMore && (rows.length > 0 || isFailed || isAgain) && (
          <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
            {isFailed && <p role="alert">{labels.failed}</p>}
            <Button
              ref={more}
              variant="outline"
              loading={isSearching}
              focusableWhenDisabled
              onClick={showMore}
            >
              {isFailed || isAgain ? labels.retry : labels.more}
            </Button>
          </div>
        )}
        {region}
      </section>
    );
  },
);
