"use client";

import { cn } from "cn";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  addressField,
  Badge,
  Button,
  buttonVariants,
  EmptyState,
  EmptyStateDescription,
  EmptyStateTitle,
  initialsOf,
  LocalTime,
  type LocalTimeLabels,
  matchScore,
  NativeSelect,
  OrgChart,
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
import { MailIcon, MoonIcon, PhoneIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type MouseEvent,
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
  status: "loading" | "done" | "failed";
}

const scripts: Readonly<Record<string, RegExp>> = {
  Latn: /^\p{Script=Latin}/u,
  Cyrl: /^\p{Script=Cyrillic}/u,
  Grek: /^\p{Script=Greek}/u,
  Arab: /^\p{Script=Arabic}/u,
  Hebr: /^\p{Script=Hebrew}/u,
};

/** By name as the language has it, with names in another script at the end, under one letter. */
function lettered(people: readonly DirectoryPerson[], locale: string, other: string) {
  const order = new Intl.Collator(locale);
  const same = new Intl.Collator(locale, { sensitivity: "base" });
  const own = scripts[new Intl.Locale(locale).maximize().script ?? ""];
  const rows = people.map((person) => {
    const name = (person.sortAs ?? person.name).trim();
    const first = String.fromCodePoint(name.codePointAt(0) ?? 35).toLocaleUpperCase(locale);
    const plain = first.normalize("NFD").replace(/\p{M}/gu, "");
    // É goes with E, and Å stands alone where the language counts it as a letter of its own.
    const isOwn = !own || own.test(first);
    const letter = !isOwn ? other : same.compare(plain, first) === 0 ? plain : first;
    return { person, name, letter, isOwn };
  });
  rows.sort((a, b) => Number(b.isOwn) - Number(a.isOwn) || order.compare(a.name, b.name));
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

/** A number with "ext. 12" keeps it, as a phone takes it. */
function telOf(phone: string) {
  const [main = "", extension] = phone.split(/ext\.?|,/i);
  const digits = (part: string) => part.replace(/[^+\d*#]/g, "");
  return `tel:${digits(main)}${extension ? `;ext=${digits(extension)}` : ""}`;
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
      now: ownNow,
      headingLevel = 2,
      labels: ownLabels,
      timeLabels = ourTimeLabels,
      locale = ourLocale,
      className,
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
      { prefix },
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
      setLoaded((last) => ({ ...last, status: "loading" }));
      try {
        const answer = await load({ query, team, place, cursor, signal: stop.signal });
        if (stop.signal.aborted) return;
        setLoaded((last) => {
          const before = more ? last.people : [];
          const known = new Set(before.map((one) => one.id));
          return {
            key,
            people: [...before, ...answer.people.filter((one) => !known.has(one.id))],
            cursor: answer.cursor ?? null,
            status: "done",
          };
        });
      } catch {
        if (stop.signal.aborted) return;
        // What was found for another question is none of this one.
        setLoaded((last) => ({
          key,
          people: more ? last.people : [],
          cursor: more ? last.cursor : null,
          status: "failed",
        }));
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
    const drawn = rows.slice(0, limit.key === key ? limit.count : PAGE);
    const isSearching = !!load && (loaded.status === "loading" || loaded.key !== key);
    const isFailed = !!load && loaded.status === "failed" && loaded.key === key;
    const hasMore = drawn.length < rows.length || (!!load && loaded.cursor !== null && !isFailed);

    // ---- The focus, after a press that takes its button away, and on a letter.

    const root = useRef<HTMLElement | null>(null);
    const more = useRef<HTMLButtonElement>(null);
    const after = useRef<{ from: number } | { letter: string } | null>(null);
    const count = useRef<HTMLParagraphElement>(null);
    const { announce, region } = useAnnounce();

    useLayoutEffect(() => {
      const wanted = after.current;
      if (!wanted) return;
      if ("letter" in wanted) {
        const heading = root.current?.querySelector<HTMLElement>(
          `[data-letter="${CSS.escape(wanted.letter)}"]`,
        );
        if (!heading) return;
        after.current = null;
        heading.focus();
        return;
      }
      if (drawn.length <= wanted.from || more.current) return;
      after.current = null;
      const { activeElement, body } = document;
      if (activeElement && activeElement !== body) return;
      (
        root.current?.querySelectorAll<HTMLElement>("[data-person]")[wanted.from] ?? count.current
      )?.focus();
    });

    const showMore = useStableCallback(() => {
      if (isSearching) return;
      after.current = { from: drawn.length };
      if (drawn.length < rows.length) setLimit({ key, count: limit.count + PAGE });
      else void ask(true);
    });
    // Goes on by itself as the button comes into view, once for each number of people.
    const gone = useRef("");
    const near = useStableCallback(() => {
      const mark = `${key} ${drawn.length}`;
      if (gone.current === mark || isSearching || isFailed) return;
      gone.current = mark;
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
      rows.length === 0 ? labels.none : labels.count(rows.length, written.format(rows.length));
    const announced = useRef(key);
    useEffect(() => {
      if (isSearching || announced.current === key) return;
      announced.current = key;
      announce(said);
    }, [key, isSearching, said, announce]);

    // ---- One person.

    const personView = (person: DirectoryPerson, isList: boolean) => {
      const zone = person.timeZone ?? places.find((one) => one.id === person.place)?.timeZone;
      const hour = zone && now !== null ? hourIn(now, zone) : Number.NaN;
      const since = now === null || !person.joined ? Number.NaN : now - Date.parse(person.joined);
      // The address comes with the data: one that runs a script is no link.
      const to = safeUrl(person.href)?.href;
      const name = to ? (
        <a
          data-person=""
          href={to}
          className="underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
        >
          <bdi>{person.name}</bdi>
        </a>
      ) : (
        <span
          data-person=""
          tabIndex={-1}
          className="focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
        >
          <bdi>{person.name}</bdi>
        </span>
      );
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
            <Under className="font-semibold text-base">{name}</Under>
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
          {(person.email || person.phone) && (
            <div className={cn("flex flex-wrap gap-2", !isList && "mt-auto")}>
              {person.email && (
                <a
                  href={`mailto:${person.email}`}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                  aria-label={labels.write(person.name)}
                >
                  <MailIcon aria-hidden="true" />
                </a>
              )}
              {person.phone && (
                <a
                  href={telOf(person.phone)}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                  aria-label={labels.call(person.name)}
                >
                  <PhoneIcon aria-hidden="true" />
                </a>
              )}
            </div>
          )}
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
      if (view !== "teams") return [];
      const all = drawn.map((row) => row.person);
      const ids = new Set(all.map((one) => one.id));
      const roots = teams
        .filter((one) => all.some((person) => person.team === one.id))
        .map((one) => ({ id: `team:${one.id}`, label: one.label, parent: null, person: null }));
      return [
        ...roots,
        ...all.map((person) => {
          const boss = all.find((one) => one.id === person.manager && one.team === person.team);
          return {
            id: person.id,
            label: person.name,
            parent: boss && ids.has(boss.id) ? boss.id : `team:${person.team}`,
            person,
          };
        }),
      ];
    }, [view, drawn, teams]);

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
        {isFailed && (
          <div role="alert" className="flex flex-wrap items-center gap-2 text-sm">
            <span>{labels.failed}</span>
            <Button size="sm" variant="outline" onClick={() => void ask(rows.length > 0)}>
              {labels.retry}
            </Button>
          </div>
        )}
        {rows.length === 0 ? (
          !isSearching &&
          !isFailed && (
            <EmptyState>
              <EmptyStateTitle render={<Below />}>{labels.none}</EmptyStateTitle>
              <EmptyStateDescription>{labels.noneText}</EmptyStateDescription>
            </EmptyState>
          )
        ) : view === "teams" ? (
          <OrgChart
            label={labels.chart}
            nodes={chart}
            getId={(node) => node.id}
            getParentId={(node) => node.parent}
            getLabel={(node) => node.label}
            defaultExpanded
            layout="list"
            labels={{ team: labels.under, empty: labels.nobody }}
          >
            {(node) =>
              node.person ? (
                <span className="flex min-w-0 flex-col text-start">
                  <span className="font-medium">
                    <bdi>{node.person.name}</bdi>
                  </span>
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
          groups.map((group) => (
            <div key={group.letter} className="flex min-w-0 flex-col gap-2">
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
          ))
        )}
        {hasMore && (
          <Button
            ref={more}
            variant="outline"
            className="self-center"
            loading={isSearching}
            focusableWhenDisabled
            onClick={showMore}
          >
            {labels.more}
          </Button>
        )}
        {region}
      </section>
    );
  },
);
