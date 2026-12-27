import { ArticleByline, buttonVariants, LinkArea, LinkOverlay, readingMinutes } from "glowyx-ui";
import { labels } from "@/components/article-page/article-page-words";
import { paper } from "@/content/paper";
import { front } from "@/content/words";
import type { Piece } from "@/lib/articles";
import { Picture } from "./picture";

/** The piece that the paper is bought for, in the water below the name. Its picture goes out of the page. */
export function Cover({ piece }: { piece: Piece }) {
  const { title, summary, href, authors, published, words = 0, series, drawing } = piece;
  return (
    <section className="dark in-water" aria-labelledby="cover">
      <LinkArea
        render={<article />}
        className="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:ps-[max(2rem,calc(50%-36rem))]"
      >
        <div className="flex min-w-0 flex-col items-start px-4 pt-8 pb-10 sm:px-6 lg:ps-0 lg:pe-12 lg:py-16">
          <p className="text-muted-foreground">
            {series ? labels.part(series.part, series.parts) : front.cover}
            {series && `, ${series.title}`}
          </p>
          <h2
            id="cover"
            className="mt-3 w-full text-balance text-5xl/[1.02] tracking-tight sm:text-6xl/[1]"
          >
            <LinkOverlay href={href}>{title}</LinkOverlay>
          </h2>
          <p className="mt-4 max-w-prose text-pretty text-lg/7">{summary}</p>
          <ArticleByline
            className="mt-5"
            authors={authors.map(({ id, name }) => ({ id, name }))}
            published={published}
            locale={paper.locale}
            timeZone={paper.timeZone}
          >
            <span>{labels.minutes(readingMinutes(words))}</span>
          </ArticleByline>
          <span
            aria-hidden="true"
            className={`${buttonVariants({ size: "lg" })} mt-7 print:hidden`}
          >
            {front.read}
          </span>
        </div>
        {drawing && (
          <div className="order-first h-64 sm:h-96 lg:order-none lg:h-auto lg:min-h-112">
            <Picture name={drawing} isFirst />
          </div>
        )}
      </LinkArea>
    </section>
  );
}
