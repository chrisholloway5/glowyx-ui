"use client";

import { cn } from "cn";
import {
  type Article,
  addressField,
  articleDay,
  Button,
  ChoiceChip,
  ChoiceChips,
  findText,
  formatArticleDate,
  groupArticles,
  SearchField,
  SearchHighlight,
  SectionItemTitle,
  sortArticles,
  type Topic,
  useAddressState,
  useScrollSpy,
} from "glowyx-ui";
import { createElement, memo, useDeferredValue, useEffect, useId, useMemo, useRef } from "react";
import {
  type ArchivePiece,
  gaps as ourGaps,
  labels as ourLabels,
  pieces as ourPieces,
  topics as ourTopics,
} from "./blog-archive-data";

type Labels = typeof ourLabels;

/**
 * `?find=oil&topic=workshop`: a link leads others to what somebody has found. Back takes a subject away
 * again, and not a letter.
 */
const fields = { find: addressField.text(), topic: addressField.text() };
/** From so many on the browser draws only the years that are near. */
const MANY = 400;

const ring =
  "rounded-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring";
const top = "var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))";
const idOf = (year: string) => `year-${year}`;

interface YearProps {
  year: string;
  pieces: readonly Article[];
  gap: string | undefined;
  query: string;
  /** One of many answers, and not a chapter of its own. */
  brief: boolean;
  far: boolean;
  headingLevel: number;
  locale: string;
  timeZone: string | undefined;
  labels: Labels;
}

const Year = memo(function Year({
  year,
  pieces,
  gap,
  query,
  brief,
  far,
  headingLevel,
  locale,
  timeZone,
  labels,
}: YearProps) {
  const months = groupArticles(pieces, "month", { locale, timeZone });
  const first = pieces[0];
  const titleId = useId();
  return (
    <section
      // Not on the title: to ask where that is, as the list of years does, the browser would have to draw
      // every far year after all.
      id={idOf(year)}
      aria-labelledby={titleId}
      // About as high as it will be, so that the scrollbar stays where it is.
      style={
        far
          ? {
              // While somebody asks a year gets shorter and longer, and its last height would be wrong.
              containIntrinsicBlockSize: `${brief ? "" : "auto "}${6 + pieces.length * 2.75 + months.length}rem`,
            }
          : undefined
      }
      className={cn(
        "scroll-mt-(--top) last:pb-0 @5xl:scroll-mt-[calc(var(--top)+1rem)]",
        brief ? "pb-8" : "pb-10 @5xl:pb-16",
        far && "[content-visibility:auto]",
      )}
    >
      <div className="flex items-baseline justify-between gap-x-4 border-foreground border-b-2 bg-(--glowyx-section-ground,var(--background)) pt-2 pb-1.5 @max-5xl:sticky @max-5xl:top-(--top) @max-5xl:z-10">
        <SectionItemTitle
          size="lg"
          id={titleId}
          className={cn(
            "text-3xl/tight tabular-nums tracking-tight",
            !brief && "@5xl:text-5xl/tight",
          )}
        >
          {first
            ? formatArticleDate(first.published, { locale, timeZone, parts: { year: "numeric" } })
            : year}
        </SectionItemTitle>
        {pieces.length > 0 && (
          <p className="shrink-0 text-muted-foreground text-sm tabular-nums">
            {labels.count(pieces.length)}
          </p>
        )}
      </div>
      {gap && pieces.length === 0 && (
        <p className="pt-4 text-pretty text-muted-foreground">{gap}</p>
      )}
      {months.map(({ key, articles }) => (
        <div
          key={key}
          className="grid grid-cols-1 border-border border-b py-2.5 last:border-b-0 last:pb-0 @2xl:grid-cols-[7rem_minmax(0,1fr)] @2xl:gap-x-4"
        >
          <SectionItemTitle
            size="sm"
            render={createElement(`h${Math.min(6, headingLevel + 2)}`)}
            className="py-1 font-normal text-muted-foreground text-sm/6"
          >
            {formatArticleDate((articles[0] as Article).published, {
              locale,
              timeZone,
              parts: { month: "long" },
            })}
          </SectionItemTitle>
          <ul className="m-0 min-w-0 list-none p-0">
            {articles.map((piece) => (
              <li
                key={piece.id}
                className="group/piece relative grid grid-cols-[1.75rem_minmax(0,1fr)] items-baseline gap-x-4 rounded-sm py-1 @2xl:grid-cols-[1.75rem_minmax(0,1fr)_auto] @2xl:gap-x-6"
              >
                <a
                  href={piece.href}
                  className="col-start-2 text-pretty text-foreground leading-6 underline-offset-4 after:absolute after:inset-0 after:rounded-sm visited:text-muted-foreground focus-visible:outline-hidden focus-visible:after:outline-(length:--glowyx-ring-width,3px) focus-visible:after:outline-ring group-hover/piece:underline"
                >
                  <SearchHighlight query={query}>{piece.title}</SearchHighlight>
                </a>
                <time
                  dateTime={articleDay(piece.published, { timeZone })}
                  className="col-start-1 row-start-1 text-end text-muted-foreground text-sm/6 tabular-nums"
                >
                  {formatArticleDate(piece.published, {
                    locale,
                    timeZone,
                    parts: { day: "numeric" },
                  })}
                </time>
                {piece.topics[0] && (
                  <span className="max-w-40 text-muted-foreground text-sm/6 @max-2xl:hidden">
                    {piece.topics[0].name}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
});

export interface BlogArchiveListProps {
  /** Your own. The default ones aren't sent by the server, or the page would hold all of them twice. */
  pieces: readonly ArchivePiece[] | undefined;
  topics: readonly Topic[] | undefined;
  gaps: Readonly<Record<string, string>> | undefined;
  /** That of the page's title: the years are one below it, and the months two. */
  headingLevel: number;
  locale: string;
  timeZone: string | undefined;
  labels: Partial<Labels> | undefined;
}

/** The years to go to, the words and the subject to look for, and below them the years themselves. */
export function BlogArchiveList({
  pieces = ourPieces,
  topics = ourTopics,
  gaps = ourGaps,
  headingLevel,
  locale,
  timeZone,
  labels: ownLabels,
}: BlogArchiveListProps) {
  const labels = useMemo(() => ({ ...ourLabels, ...ownLabels }), [ownLabels]);
  const [{ find, topic }, setAddress] = useAddressState(fields);
  const list = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const chosen = topics.find(({ id }) => id === topic)?.id;
  // Typing doesn't wait for a long list.
  const query = useDeferredValue(find.trim());
  const asked = query !== "" || chosen !== undefined;

  const all = useMemo(() => {
    // The rest of an article isn't needed here, and yours needn't have it.
    const full = pieces.map((piece): Article => ({ summary: "", authors: [], ...piece }));
    const years = groupArticles(sortArticles(full, "newest", { timeZone }), "year", { timeZone });
    const known = new Set(years.map(({ key }) => key));
    const empty = Object.keys(gaps)
      .filter((key) => !known.has(key))
      .map((key) => ({ key, label: key, articles: [] as Article[] }));
    return [...years, ...empty].sort((a, b) => b.key.localeCompare(a.key, "en"));
  }, [pieces, gaps, timeZone]);

  const years = useMemo(() => {
    if (!asked) return all;
    const words = query.split(/\s+/).filter(Boolean);
    return all.map((year) => ({
      ...year,
      articles: year.articles.filter(
        ({ title, topics: about }) =>
          (!chosen || about.some(({ id }) => id === chosen)) &&
          words.every((word) => findText(title, word).length > 0),
      ),
    }));
  }, [all, asked, query, chosen]);

  const shown = asked ? years.filter(({ articles }) => articles.length > 0) : years;
  const total = shown.reduce((sum, { articles }) => sum + articles.length, 0);
  const most = Math.max(1, ...all.map(({ articles }) => articles.length));
  const ids = shown.map(({ key }) => idOf(key)).join(" ");
  const { active } = useScrollSpy({ ids: useMemo(() => ids.split(" "), [ids]) });

  // Whoever asks from far down sees the first answer, and not what has moved up to where they were.
  const before = useRef(`${query} ${chosen}`);
  useEffect(() => {
    const now = `${query} ${chosen}`;
    if (before.current === now) return;
    before.current = now;
    const box = list.current;
    if (box && box.getBoundingClientRect().top < 0) box.scrollIntoView({ block: "start" });
  }, [query, chosen]);

  if (pieces.length === 0) return <p className="text-muted-foreground">{labels.empty}</p>;
  return (
    <div
      style={{ "--top": top } as object}
      className="grid grid-cols-1 gap-y-6 @5xl:grid-cols-[13rem_minmax(0,1fr)] @5xl:gap-x-16"
    >
      <div className="flex min-w-0 flex-col gap-5 @5xl:sticky @5xl:top-[calc(var(--top)+1.5rem)] @5xl:col-start-1 @5xl:row-span-2 @5xl:row-start-1 @5xl:max-h-[calc(100dvh-var(--top)-3rem)] @5xl:self-start">
        <SearchField
          ref={field}
          aria-label={labels.find}
          placeholder={labels.find}
          clearLabel={labels.clearFind}
          value={find}
          onValueChange={(value) => setAddress({ find: value })}
          className="noscript:hidden @2xl:max-w-80 @5xl:max-w-none"
        />
        <nav
          aria-label={labels.years}
          className="min-h-0 @5xl:-mx-2 @5xl:overflow-y-auto @5xl:overscroll-y-contain @5xl:px-2 @5xl:[scrollbar-width:thin]"
        >
          <ul className="m-0 flex list-none flex-wrap gap-x-4 p-0 @5xl:block">
            {years.map(({ key, articles }) => {
              const isActive = active === idOf(key);
              const content = (
                <>
                  <span>{key}</span>
                  <span aria-hidden="true" className="@max-5xl:hidden">
                    <span
                      style={{ inlineSize: `${(articles.length / most) * 100}%` }}
                      className={cn(
                        "block h-1 rounded-full bg-border transition-[inline-size] duration-200 group-hover/year:bg-muted-foreground motion-reduce:transition-none forced-colors:bg-[CanvasText]",
                        isActive && "bg-primary group-hover/year:bg-primary",
                      )}
                    />
                  </span>
                  <span className="text-end text-muted-foreground text-xs @max-5xl:sr-only">
                    <span aria-hidden="true">{articles.length}</span>
                    <span className="sr-only">, {labels.count(articles.length)}</span>
                  </span>
                </>
              );
              const row =
                "group/year grid min-h-8 items-center gap-x-3 text-sm tabular-nums @5xl:min-h-7 @5xl:grid-cols-[2.5rem_minmax(0,1fr)_1.5rem]";
              return (
                <li key={key}>
                  {asked && articles.length === 0 ? (
                    // It keeps its place, so that the others stay where they are.
                    <span className={cn(row, "text-muted-foreground")}>{content}</span>
                  ) : (
                    <a
                      href={`#${idOf(key)}`}
                      aria-current={isActive ? "location" : undefined}
                      className={cn(
                        row,
                        ring,
                        "text-foreground underline-offset-4 aria-[current]:font-semibold hover:underline",
                      )}
                    >
                      {content}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {topics.length > 0 && (
        <ChoiceChips
          aria-label={labels.topics}
          overflow="scroll"
          size="sm"
          value={chosen ?? ""}
          onValueChange={(value) => setAddress({ topic: value ?? "" }, { history: "push" })}
          className="min-w-0 noscript:hidden"
        >
          <ChoiceChip value="">{labels.all}</ChoiceChip>
          {topics.map(({ id, name }) => (
            <ChoiceChip key={id} value={id}>
              {name}
            </ChoiceChip>
          ))}
        </ChoiceChips>
      )}

      <div ref={list} className="min-w-0 scroll-mt-[calc(var(--top)+2rem)] @5xl:col-start-2">
        <p role="status" className="text-muted-foreground text-sm not-empty:pb-4">
          {asked && (total > 0 ? labels.count(total) : query ? labels.none : labels.empty)}
        </p>
        {shown.map(({ key, articles }) => (
          <Year
            key={key}
            year={key}
            pieces={articles}
            gap={gaps[key]}
            query={query}
            brief={asked}
            far={total > MANY}
            headingLevel={headingLevel}
            locale={locale}
            timeZone={timeZone}
            labels={labels}
          />
        ))}
        {asked && (
          <Button
            variant="outline"
            onClick={({ detail }) => {
              setAddress({ find: "", topic: "" }, { history: "push" });
              // The button goes with its press. From the keyboard one goes on in the field; after a finger
              // that would bring up the phone's keys.
              if (detail === 0) field.current?.focus();
            }}
            className="h-auto min-h-(--glowyx-control-md,--spacing(10)) max-w-full whitespace-normal wrap-anywhere not-first:mt-10"
          >
            {labels.clear}
          </Button>
        )}
      </div>
    </div>
  );
}
