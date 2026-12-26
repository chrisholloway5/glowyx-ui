import { cn } from "cn";
import {
  type Article,
  ArticleByline,
  ArticleTopics,
  type Author,
  Figure,
  FigureCaption,
  FigureCredit,
  Link,
  readingMinutes,
  Section,
  SectionDescription,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import { ArrowLeftIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  article as ourArticle,
  back as ourBack,
  caption as ourCaption,
  credit as ourCredit,
  labels as ourLabels,
  locale as ourLocale,
  picture as ourPicture,
  portraits as ourPortraits,
} from "./article-header-data";

export interface ArticleHeaderProps extends Omit<SectionProps, "title" | "children"> {
  article?: Article;
  /**
   * `start` stands in the column of the text. `centered` is as wide as the page, with the picture below.
   * `split` has a tall picture beside the words, and `cover` has the words on the picture's foot.
   */
  look?: "start" | "centered" | "split" | "cover";
  /** The way to all articles, or `null` for none. */
  back?: { label: string; href: string } | null;
  picture?: ReactNode;
  caption?: ReactNode;
  credit?: ReactNode;
  /** An `Avatar` for each author. */
  portraits?: ReactNode;
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

/** A letter of Chinese, Japanese or Korean is as wide as two. */
const lengthOf = (title: string) =>
  title.replace(/[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/g, "xx").length;

/**
 * The more there is to read, the smaller, worked out from the words, so that a server writes the same.
 * Beside a picture there is half the room, and on one it should stay in sight.
 */
function sizeOf(title: string, isNarrow: boolean): string {
  const length = lengthOf(title);
  if (length > 90) return "text-2xl/tight @2xl:text-3xl/tight @5xl:text-4xl/tight";
  if (length > 45)
    return cn("text-3xl/tight @2xl:text-4xl/tight", !isNarrow && "@5xl:text-5xl/tight");
  return cn("text-4xl/tight @2xl:text-5xl/tight", !isNarrow && "@5xl:text-6xl/[1.08]");
}

/** A fourth name says less than how many there are. As one name more, it stands in the language's own list. */
function namesOf(authors: readonly Author[], others: (count: number) => string): readonly Author[] {
  if (authors.length < 4) return authors;
  return [...authors.slice(0, 2), { id: "others", name: others(authors.length - 2) }];
}

/** On a phone a picture runs to both edges of the screen, and what stands below it doesn't. */
const bleeding = "@max-2xl:mx-[calc(-1*var(--glowyx-container-reach,0px))] @max-2xl:rounded-none";
const filled = "*:size-full *:object-cover";

/**
 * White words need a ground of their own, whatever the picture is. It begins above them, and is dark enough
 * from their first line on: 62% of black over a white picture leaves them 5.7:1. On a wide page they end
 * before its last quarter (see `beforeFade`), and there the picture comes through.
 */
const scrim = cn(
  "pt-36 text-white [--foreground:#fff] [--muted-foreground:#fff] [--primary:#fff] [--ring:#fff] forced-colors:bg-[Canvas]",
  "before:absolute before:inset-0 before:-z-1 before:bg-[linear-gradient(to_bottom,transparent,rgb(0_0_0/0.05)_1.5rem,rgb(0_0_0/0.2)_3.75rem,rgb(0_0_0/0.43)_6.25rem,rgb(0_0_0/0.62)_9rem,rgb(0_0_0/0.72))] forced-colors:before:hidden",
  "@5xl:before:mask-[linear-gradient(to_right,#000_72%,rgb(0_0_0/0.2))] @5xl:rtl:before:mask-[linear-gradient(to_left,#000_72%,rgb(0_0_0/0.2))]",
);
/** The same for a long title, which stands on the picture only where there is room. */
const wideScrim = cn(
  "@2xl:pt-36 @2xl:text-white @2xl:[--foreground:#fff] @2xl:[--muted-foreground:#fff] @2xl:[--primary:#fff] @2xl:[--ring:#fff] forced-colors:bg-[Canvas]",
  "@2xl:before:absolute @2xl:before:inset-0 @2xl:before:-z-1 @2xl:before:bg-[linear-gradient(to_bottom,transparent,rgb(0_0_0/0.05)_1.5rem,rgb(0_0_0/0.2)_3.75rem,rgb(0_0_0/0.43)_6.25rem,rgb(0_0_0/0.62)_9rem,rgb(0_0_0/0.72))] forced-colors:before:hidden",
  "@5xl:before:mask-[linear-gradient(to_right,#000_72%,rgb(0_0_0/0.2))] @5xl:rtl:before:mask-[linear-gradient(to_left,#000_72%,rgb(0_0_0/0.2))]",
);

/** Neither a long word nor many names run on to where the ground fades. */
const beforeFade = "@5xl:*:max-w-[72%]";

/** The top of an article: its topic, its title, what it is about, who wrote it and when, and its picture. */
export function ArticleHeader({
  article = ourArticle,
  look = "start",
  back = ourBack,
  picture = ourPicture,
  caption = ourCaption,
  credit = ourCredit,
  portraits = ourPortraits,
  locale = ourLocale,
  labels: ownLabels,
  headingLevel = 1,
  ...props
}: ArticleHeaderProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { title, summary, topics, authors, published, updated } = article;
  const minutes = article.words ? readingMinutes(article.words) : undefined;
  // Without a picture there is nothing to stand beside or on.
  const shown = picture ? look : look === "centered" ? "centered" : "start";
  const isCentered = shown === "centered";
  const isCover = shown === "cover";
  // On a phone a long title would hide the picture that it stands on.
  const isLong = title.split(/\s+/).length > 10 || lengthOf(title) > 70;

  const words = (
    <div
      className={cn(
        "flex min-w-0 flex-col items-start [:where(&)>*]:max-w-full",
        isCentered && "@2xl:mx-auto @2xl:max-w-176 @2xl:items-center @2xl:text-center",
        isCover && (isLong ? wideScrim : scrim),
        isCover && [
          beforeFade,
          "relative isolate @2xl:rounded-b-xl @2xl:px-10 @2xl:pb-10 @5xl:px-14 @5xl:pb-12",
          isLong ? "@max-2xl:pt-6" : "px-[max(1rem,var(--glowyx-container-reach,0px))] pb-6",
        ],
      )}
    >
      <ArticleTopics topics={topics} label={labels.topics} className="mb-3" />
      <SectionTitle className={cn("tracking-tight", sizeOf(title, shown === "split" || isCover))}>
        {title}
      </SectionTitle>
      {summary && (
        <SectionDescription className={cn("not-first:mt-5", isCentered && "@2xl:text-balance")}>
          {summary}
        </SectionDescription>
      )}
      <ArticleByline
        size="md"
        authors={namesOf(authors, labels.others)}
        portraits={portraits || undefined}
        published={published}
        updated={updated}
        locale={locale}
        labels={{ updated: labels.updated }}
        className={cn("mt-6", isCentered && "@2xl:text-start")}
      >
        {minutes !== undefined && <span>{labels.minutes(minutes)}</span>}
      </ArticleByline>
    </div>
  );

  const hasWords = Boolean(caption || credit);
  const below = hasWords && (
    <FigureCaption>
      {caption}
      {credit && <FigureCredit>{credit}</FigureCredit>}
    </FigureCaption>
  );

  return (
    <Section
      headingLevel={headingLevel}
      spacing="sm"
      // The column that the text below stands in.
      width={shown === "start" ? "sm" : "lg"}
      {...props}
    >
      {back && (
        <Link href={back.href} standalone variant="quiet" tone="muted" className="mb-6">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <ArrowLeftIcon aria-hidden="true" className="size-4 shrink-0 rtl:-scale-x-100" />
            <span className="min-w-0">{back.label}</span>
          </span>
        </Link>
      )}
      {isCover ? (
        <Figure>
          <div
            className={cn(
              "relative isolate flex flex-col overflow-hidden rounded-xl bg-muted @2xl:min-h-[min(40rem,80svh)] @2xl:justify-end",
              bleeding,
              isLong
                ? "@max-2xl:overflow-visible @max-2xl:bg-transparent"
                : "min-h-[min(34rem,85svh)] justify-end",
            )}
          >
            <div
              className={cn(
                "-z-1 overflow-hidden",
                filled,
                isLong ? "@max-2xl:aspect-3/2 @2xl:absolute @2xl:inset-0" : "absolute inset-0",
              )}
            >
              {picture}
            </div>
            {isLong ? (
              <div className="@max-2xl:px-[max(1rem,var(--glowyx-container-reach,0px))]">
                {words}
              </div>
            ) : (
              words
            )}
          </div>
          {below}
        </Figure>
      ) : (
        <div
          className={cn(
            shown === "split" &&
              "grid grid-cols-1 gap-x-12 @2xl:grid-cols-2 @2xl:items-center @5xl:gap-x-20",
          )}
        >
          {words}
          {picture && (
            <Figure
              className={cn("mt-8", shown === "split" && "@2xl:mt-0", isCentered && "@2xl:mt-12")}
            >
              <div
                className={cn(
                  "overflow-hidden rounded-xl bg-muted",
                  bleeding,
                  filled,
                  shown === "split" ? "aspect-3/2 @2xl:aspect-4/5" : "aspect-3/2",
                  isCentered && "@2xl:aspect-2/1",
                )}
              >
                {picture}
              </div>
              {below}
            </Figure>
          )}
        </div>
      )}
    </Section>
  );
}
