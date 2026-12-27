"use client";

import { cn } from "cn";
import { CirclePlayIcon, HeadphonesIcon } from "lucide-react";
import {
  createContext,
  createElement,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type ReactNode,
  useContext,
  useMemo,
  version,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  type Article,
  type ArticleOptions,
  type Author,
  articleDay,
  formatArticleDate,
  readingMinutes,
  type Topic,
} from "../../lib/article-data.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import { textClasses } from "../../lib/type-classes.js";
import { SeededArt } from "../effects/seeded-art.js";
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from "./avatar.js";
import { Link } from "./link.js";
import { LinkArea, LinkOverlay } from "./link-overlay.js";
import { RelativeTime } from "./relative-time.js";
import { SectionItemTitle } from "./section-parts.js";
import { Tag } from "./tag.js";

type Layout = "top" | "start" | "row" | "text";
type Size = "sm" | "md" | "lg";
type Part = "topic" | "summary" | "authors" | "date" | "time";

/** The words that these parts write themselves. */
export interface ArticleLabels {
  /** Default "8 min read". */
  minutes: (minutes: number) => string;
  /** Before the date of the last change. Default "Updated". */
  updated: string;
  /** In place of the names that don't fit. Default "2 others". */
  others: (count: number) => string;
  /** The name of a list of topics. Default "Topics". */
  topics: string;
  /** What one gets, for an article of kind "film". Default "Film". */
  film: string;
  /** The same for kind "sound". Default "Listen". */
  sound: string;
}

const englishLabels: ArticleLabels = {
  minutes: (minutes) => `${minutes} min read`,
  updated: "Updated",
  others: (count) => `${count} others`,
  topics: "Topics",
  film: "Film",
  sound: "Listen",
};

interface Card extends ArticleOptions {
  article?: Article | undefined;
  size: Size;
  layout: Layout;
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  labels: ArticleLabels;
}

const CardContext = createContext<Card>({ size: "md", layout: "top", labels: englishLabels });

export interface ArticleMediaOwnProps {
  /** Default: that of the card. */
  article?: Article | undefined;
  /** The shape of the box, which any picture fills. Default `"3/2"`, and `"1/1"` in a card's `row`. */
  ratio?: "16/9" | "3/2" | "1/1" | undefined;
  /** Loads the article's picture at once. For the first of a page, which people wait for. Default `false`. */
  priority?: boolean | undefined;
}

export type ArticleMediaProps = ArticleMediaOwnProps & PartProps<"div">;

/** React 18 knows this attribute only as HTML writes it, and React 19 only in its own way. */
const loadFirst =
  Number.parseInt(version, 10) < 19
    ? { fetchpriority: "high" }
    : { fetchPriority: "high" as const };

const ratios = { "16/9": "aspect-video", "3/2": "aspect-3/2", "1/1": "aspect-square" } as const;

/**
 * The article's picture. Children take its place, such as the image of a framework. Without either it is
 * drawn from the article's id: always the same one, and never a grey box.
 */
export const ArticleMedia = forwardRef<HTMLElement, ArticleMediaProps>(function ArticleMedia(
  { article: own, ratio, priority = false, children, ...props },
  ref,
) {
  const card = useContext(CardContext);
  const article = own ?? card.article;
  return usePart(
    "div",
    "article-media",
    cn(
      "relative min-w-0 overflow-clip rounded-(--glowyx-article-parts-radius,var(--radius)) bg-muted forced-colors:border",
      ratios[ratio ?? (card.layout === "row" ? "1/1" : "3/2")],
      "[&>:is(img,svg,picture,video)]:absolute [&>:is(img,svg,picture,video)]:inset-0 [&>:is(img,svg,picture,video)]:aspect-auto [&>:is(img,svg,picture,video)]:size-full [&>:is(img,video)]:object-cover",
      // A step brighter with the mouse on the card's link, and nothing moves.
      "transition-[filter] duration-200 motion-reduce:transition-none [[data-link-area]:has([data-slot=link-overlay]:hover)_&]:brightness-105",
    ),
    {
      ...props,
      children:
        children ??
        (article?.picture ? (
          <img
            loading={priority ? "eager" : "lazy"}
            {...(priority && loadFirst)}
            src={article.picture}
            alt={article.pictureAlt ?? ""}
            decoding="async"
          />
        ) : (
          article && (
            // Shades of one colour: a page has photographs beside it, and they should stand out.
            <SeededArt
              seed={article.id}
              tone="primary"
              detail={card.layout === "row" ? "low" : "high"}
            />
          )
        )),
    },
    ref,
  );
});

export interface ArticleTitleOwnProps {
  /** Default: that of the card. */
  article?: Article | undefined;
  /** Default: one below the title of the Section it stands in. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  /** Cuts it after so many lines. Default none: a title that is cut says something else. */
  lines?: 1 | 2 | 3 | 4 | undefined;
}

export type ArticleTitleProps = ArticleTitleOwnProps & PartProps<"h3">;

/** The article's title, a heading with the one link that the card opens. Children take the title's place. */
export const ArticleTitle = forwardRef<HTMLElement, ArticleTitleProps>(function ArticleTitle(
  { article: own, headingLevel, lines, className, children, ...props },
  ref,
) {
  const card = useContext(CardContext);
  const article = own ?? card.article;
  const level = headingLevel ?? card.headingLevel;
  return (
    <SectionItemTitle
      ref={ref}
      data-slot="article-title"
      size={card.size}
      render={level && createElement(`h${level}`)}
      className={cn(lines && textClasses({ lines }), className)}
      {...props}
    >
      <LinkOverlay href={article?.href} variant="quiet" tone="default">
        {children ?? article?.title}
      </LinkOverlay>
    </SectionItemTitle>
  );
});

export interface ArticleSummaryOwnProps {
  /** Default: that of the card. */
  article?: Article | undefined;
  /** Cuts it after so many lines. Default `3`. */
  lines?: 1 | 2 | 3 | 4 | 5 | 6 | undefined;
}

export type ArticleSummaryProps = ArticleSummaryOwnProps & PartProps<"p">;

/** What it is about, in two sentences. An article without a summary has none. */
export const ArticleSummary = forwardRef<HTMLElement, ArticleSummaryProps>(function ArticleSummary(
  { article: own, lines = 3, ...props },
  ref,
) {
  const card = useContext(CardContext);
  const children = props.children ?? (own ?? card.article)?.summary;
  const summary = usePart(
    "p",
    "article-summary",
    cn(
      "wrap-break-word",
      textClasses({ size: card.size === "lg" ? "body" : "body-sm", tone: "muted", lines }),
    ),
    { ...props, children },
    ref,
  );
  return children ? summary : null;
});

export type ArticleMetaProps = PartProps<"div">;

/**
 * Small facts in a line, with a dot between two of them. A dot never begins a line: it stands outside of
 * the first fact of each, where the line's box cuts it off.
 */
export const ArticleMeta = forwardRef<HTMLElement, ArticleMetaProps>(
  function ArticleMeta(props, ref) {
    return usePart(
      "div",
      "article-meta",
      cn(
        // The box begins a little before the line, for the focus ring of a link there.
        "-ms-1.5 flex min-w-0 flex-wrap gap-x-5 gap-y-0.5 overflow-x-clip ps-1.5",
        textClasses({ size: "body-sm", tone: "muted" }),
        "[&>*]:min-w-0 [&>*]:max-w-full [:where(&)>*]:relative",
        // Drawn with a border: a screen reader would say the sign, and forced colours drop a fill.
        "[&>*]:before:absolute [&>*]:before:-start-[0.71875rem] [&>*]:before:top-[calc(0.5lh-1.5px)] [&>*]:before:rounded-full [&>*]:before:border-[1.5px] [&>*]:before:border-current [&>*]:before:content-['']",
      ),
      props,
      ref,
    );
  },
);

export interface ArticleTopicsOwnProps {
  /** Default: those of the card's article. */
  topics?: readonly Topic[] | undefined;
  /** Words in the brand's colour, or tags. Default `"text"`. */
  look?: "text" | "tags" | undefined;
  /** How many are shown. Default: all. */
  max?: number | undefined;
  /** The name of the list. Default "Topics". */
  label?: string | undefined;
}

export type ArticleTopicsProps = ArticleTopicsOwnProps & Omit<PartProps<"div">, "children">;

/** What an article is about, each with a link to everything about it. */
export const ArticleTopics = forwardRef<HTMLElement, ArticleTopicsProps>(function ArticleTopics(
  { topics, look = "text", max, label, ...props },
  ref,
) {
  const card = useContext(CardContext);
  const shown = (topics ?? card.article?.topics ?? []).slice(0, max);
  const link = ({ href, name }: Topic) =>
    look === "tags" ? (
      <Tag href={href}>{name}</Tag>
    ) : (
      <Link href={href} variant="quiet">
        {name}
      </Link>
    );
  // One alone is no list: "list, one item" says nothing.
  const many = shown.length > 1;
  const list = usePart(
    many ? "ul" : "div",
    "article-topics",
    cn(
      "flex min-w-0 flex-wrap gap-y-1",
      look === "tags"
        ? "gap-x-1.5"
        : ["gap-x-3", textClasses({ size: "label", weight: "semibold" })],
    ),
    {
      ...props,
      children: many
        ? shown.map((topic) => (
            <li key={topic.id} data-slot="article-topic" className="flex min-w-0 max-w-full">
              {link(topic)}
            </li>
          ))
        : shown[0] && link(shown[0]),
    } as PartProps<"div">,
    ref,
    // Safari takes a list without marks for none, unless its role is written.
    many ? { role: "list", "aria-label": label ?? card.labels.topics } : undefined,
  );
  return shown.length > 0 ? list : null;
});

export interface ArticleDateOwnProps extends ArticleOptions {
  /** A day, "2026-03-01", or a moment with its zone. Default: when the card's article was published. */
  value?: string | undefined;
  /**
   * Writes "3 days ago" as long as that is less than a week. It needs the reader's clock, so a page from a
   * server has the date first. Default `false`.
   */
  relative?: boolean | undefined;
}

export type ArticleDateProps = ArticleDateOwnProps &
  Omit<PartProps<"time">, "children" | "dateTime">;

/** A date that is the same on a server and in every browser. One that can't be read draws nothing. */
export const ArticleDate = forwardRef<HTMLElement, ArticleDateProps>(function ArticleDate(
  { value, relative = false, locale, timeZone, ...props },
  ref,
) {
  const card = useContext(CardContext);
  const date = value ?? card.article?.published ?? "";
  const options = { locale: locale ?? card.locale, timeZone: timeZone ?? card.timeZone };
  const day = date && articleDay(date, options);
  const time = usePart(
    "time",
    "article-date",
    "",
    { ...props, children: day && formatArticleDate(date, options) },
    ref,
    { dateTime: day, suppressHydrationWarning: true },
  );
  if (!day) return null;
  if (!relative) return time;
  return (
    <RelativeTime
      ref={ref as ForwardedRef<HTMLTimeElement>}
      data-slot="article-date"
      // A moment without a zone is the site's, and only its day can be compared with the reader's clock.
      value={/[T ].*(?:Z|[+-]\d\d:?\d\d)$/i.test(date) ? date : day}
      locale={options.locale ?? "en-US"}
      timeZone={options.timeZone}
      {...props}
    />
  );
});

export interface ArticleBylineOwnProps extends ArticleOptions {
  /** Who wrote it. Four or more become "Ines, Marta and 2 others". Default: those of the card's article. */
  authors?: readonly Author[] | undefined;
  /** When it was published. Default: when the card's article was. `null` leaves it out. */
  published?: string | null | undefined;
  /** When it was changed. It is written if that is more than a day later. */
  updated?: string | null | undefined;
  /** How long it takes to read. */
  minutes?: number | undefined;
  /** `sm` is one line. `md` has the authors' portraits, and their names on a line of their own. Default `"sm"`. */
  size?: "sm" | "md" | undefined;
  /** Portraits of your own in place of the authors' pictures: an Avatar for each. */
  portraits?: ReactNode | undefined;
  /** The words, for another language. */
  labels?: Partial<ArticleLabels> | undefined;
}

export type ArticleBylineProps = ArticleBylineOwnProps & PartProps<"div">;

const aDay = 86_400_000;

/** The authors in a sentence of the language, each with a link if there is one to follow. */
function Names({
  authors,
  others,
  locale = "en-US",
}: {
  authors: readonly Author[];
  others: ArticleLabels["others"];
  locale?: Intl.LocalesArgument | undefined;
}) {
  // A third name is as short as "1 other".
  const named = authors.length > 3 ? authors.slice(0, 2) : authors;
  const rest = authors.length - named.length;
  const words = [...named.map(({ name }) => name), ...(rest ? [others(rest)] : [])];
  let at = -1;
  return (
    <span data-slot="article-authors" suppressHydrationWarning>
      {new Intl.ListFormat(locale as string, { type: "conjunction" })
        .formatToParts(words)
        .map(({ type, value }, i) => {
          if (type === "element") at++;
          const author = type === "element" ? named[at] : undefined;
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: the pieces of one sentence, in its order
            <Fragment key={i}>
              {author?.href ? (
                <Link href={author.href} variant="quiet" className="text-inherit">
                  {value}
                </Link>
              ) : (
                value
              )}
            </Fragment>
          );
        })}
    </span>
  );
}

/** Who wrote it, when, and how long it takes. What stands among the children comes last in the line. */
export const ArticleByline = forwardRef<HTMLElement, ArticleBylineProps>(function ArticleByline(
  {
    authors: ownAuthors,
    published: ownPublished,
    updated,
    minutes,
    size = "sm",
    portraits,
    labels: ownLabels,
    locale: ownLocale,
    timeZone: ownZone,
    children,
    ...props
  },
  ref,
) {
  const card = useContext(CardContext);
  const authors = ownAuthors ?? card.article?.authors ?? [];
  const published = ownPublished === undefined ? card.article?.published : ownPublished;
  const locale = ownLocale ?? card.locale;
  const timeZone = ownZone ?? card.timeZone;
  const labels = { ...card.labels, ...ownLabels };
  const changed =
    updated &&
    (!published ||
      Date.parse(articleDay(updated, { timeZone })) -
        Date.parse(articleDay(published, { timeZone })) >
        aDay);
  const names = authors.length > 0 && (
    <Names authors={authors} others={labels.others} locale={locale} />
  );
  const facts = (
    <>
      {published && <ArticleDate value={published} locale={locale} timeZone={timeZone} />}
      {changed && (
        <span>
          {labels.updated} <ArticleDate value={updated} locale={locale} timeZone={timeZone} />
        </span>
      )}
      {minutes !== undefined && <span dir="auto">{labels.minutes(minutes)}</span>}
      {children}
    </>
  );
  const small = size === "sm";
  return usePart(
    "div",
    "article-byline",
    small ? "min-w-0" : "flex min-w-0 items-center gap-3",
    {
      ...props,
      children: small ? (
        <ArticleMeta>
          {names}
          {facts}
        </ArticleMeta>
      ) : (
        <>
          {(portraits || authors.length > 0) && (
            // The names stand beside them.
            <AvatarGroup aria-hidden="true" className="shrink-0">
              {portraits ??
                authors.slice(0, 3).map(({ id, name, picture }) => (
                  <Avatar key={id}>
                    {picture && <AvatarImage src={picture} alt="" />}
                    <AvatarFallback>{initialsOf(name)}</AvatarFallback>
                  </Avatar>
                ))}
            </AvatarGroup>
          )}
          <div data-slot="article-byline-text" className="min-w-0">
            {names && (
              <div
                data-slot="article-byline-names"
                className={cn(
                  "wrap-break-word",
                  textClasses({ size: "body-sm", weight: "medium" }),
                )}
              >
                {names}
              </div>
            )}
            <ArticleMeta>{facts}</ArticleMeta>
          </div>
        </>
      ),
    },
    ref,
    { "data-size": size },
  );
});

export interface ArticleCardOwnProps extends ArticleOptions {
  article: Article;
  /**
   * Where the picture is: above, or beside the text once the card is 32rem wide, or small beside it at any
   * width, for a side column. `text` has none. Default `"top"`.
   */
  layout?: Layout | undefined;
  /** Default `"md"`, and `"sm"` with `layout="row"`. */
  size?: Size | undefined;
  /** What stands in it besides the title. Default: all but the time, and with `layout="row"` the date alone. */
  show?: readonly Part[] | undefined;
  /** An `ArticleMedia` of your own in place of the article's picture. */
  media?: ReactNode | undefined;
  /** The level of its title. Default: one below the title of the Section it stands in. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  /**
   * The whole card opens the article. Without it only the title does, and people can select the text.
   * Default `true`.
   */
  cover?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<ArticleLabels> | undefined;
}

export type ArticleCardProps = ArticleCardOwnProps & PartProps<"article">;

const usual: readonly Part[] = ["topic", "summary", "authors", "date"];

const grids: Readonly<Record<Layout, string>> = {
  top: "grid-rows-[auto_minmax(0,1fr)]",
  start:
    "grid-rows-[auto_minmax(0,1fr)] @lg/article:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @lg/article:grid-rows-1 @lg/article:gap-x-8 @4xl/article:gap-x-12",
  row: "grid-cols-[auto_minmax(0,1fr)] gap-x-4",
  text: "",
};

const texts: Readonly<Record<Layout, string>> = {
  top: "row-start-2",
  start: "row-start-2 @lg/article:col-start-2 @lg/article:row-start-1 @lg/article:self-center",
  row: "col-start-2",
  text: "",
};

/** The gap between the picture and the text, from the size. It is small enough that the two are one. */
const gaps = { sm: "gap-y-3", md: "gap-y-4", lg: "gap-y-6" } as const;
const thumbs = { sm: "w-20", md: "w-28", lg: "w-36" } as const;

/**
 * An article in a list: its title comes first for a screen reader, the picture first for the eye. Children
 * take the place of all the text.
 */
export const ArticleCard = forwardRef<HTMLElement, ArticleCardProps>(function ArticleCard(
  {
    article,
    layout = "top",
    size = layout === "row" ? "sm" : "md",
    show = layout === "row" ? ["date"] : usual,
    media,
    headingLevel,
    cover = true,
    labels: ownLabels,
    locale,
    timeZone,
    children,
    render,
    ...props
  },
  ref,
) {
  const outer = useContext(CardContext);
  const card = useMemo<Card>(
    () => ({
      article,
      size,
      layout,
      headingLevel,
      locale: locale ?? outer.locale,
      timeZone: timeZone ?? outer.timeZone,
      labels: { ...outer.labels, ...ownLabels },
    }),
    [article, size, layout, headingLevel, locale, timeZone, outer, ownLabels],
  );
  const { kind, words } = article;
  const facts = (["authors", "date", "time"] as const).some((part) => show.includes(part));
  const content = (
    <CardContext.Provider value={card}>
      <div data-slot="article-card-body" className={cn("grid h-full", grids[layout], gaps[size])}>
        <div
          data-slot="article-card-text"
          className={cn("flex min-w-0 flex-col items-start *:max-w-full", texts[layout])}
        >
          {children ?? (
            <>
              <ArticleTitle />
              {show.includes("topic") && <ArticleTopics max={1} className="order-first mb-1.5" />}
              {show.includes("summary") && (
                <ArticleSummary className={size === "lg" ? "mt-3" : "mt-2"} />
              )}
              {facts && (
                // At the end of the card, so that those of a row of cards are in line.
                <div
                  data-slot="article-card-meta"
                  className={cn("w-full", layout === "row" ? "pt-1" : "mt-auto pt-3")}
                >
                  <ArticleMeta>
                    {kind === "film" && (
                      <Kind icon={<CirclePlayIcon aria-hidden="true" />} word={card.labels.film} />
                    )}
                    {kind === "sound" && (
                      <Kind icon={<HeadphonesIcon aria-hidden="true" />} word={card.labels.sound} />
                    )}
                    {show.includes("authors") && article.authors.length > 0 && (
                      <Names
                        authors={article.authors}
                        others={card.labels.others}
                        locale={card.locale}
                      />
                    )}
                    {show.includes("date") && <ArticleDate />}
                    {show.includes("time") && words !== undefined && (
                      <span dir="auto">{card.labels.minutes(readingMinutes(words))}</span>
                    )}
                  </ArticleMeta>
                </div>
              )}
            </>
          )}
        </div>
        {layout !== "text" && (
          <div
            data-slot="article-card-media"
            className={cn(
              "row-start-1 min-w-0",
              layout === "row" && thumbs[size],
              layout === "start" && "@lg/article:self-center",
            )}
          >
            {media ?? <ArticleMedia />}
          </div>
        )}
      </div>
    </CardContext.Provider>
  );
  const Root = cover ? LinkArea : Plain;
  return (
    <Root
      ref={ref}
      data-slot="article-card"
      data-layout={layout}
      data-size={size}
      render={render ?? <article />}
      {...(props as PartProps<"div">)}
      className={cn(
        "block h-full min-w-0 rounded-(--glowyx-article-parts-radius,var(--radius))",
        layout === "start" && "@container/article w-full",
        props.className,
      )}
    >
      {content}
    </Root>
  );
});

/** A film or a sound: with a word, as an icon alone says too little. */
function Kind({ icon, word }: { icon: ReactNode; word: string }) {
  return (
    <span
      data-slot="article-kind"
      className="inline-flex items-center gap-1 [&_svg]:size-3.5 [&_svg]:shrink-0"
    >
      {icon}
      {word}
    </span>
  );
}

/** The card without a cover. */
const Plain = forwardRef<HTMLElement, PartProps<"div">>(function Plain(props, ref) {
  return usePart("div", "article-card", "", props, ref);
});
