import { articleDay, formatDate } from "glowyx-ui";
import type { ReactNode } from "react";
import { SiteFooterPublication } from "@/components/site-footer-publication/site-footer-publication";
import { SiteHeaderPublication } from "@/components/site-header-publication/site-header-publication";
import { feeds } from "@/content/feeds";
import { nextLetter } from "@/content/newsletters";
import { now, paper } from "@/content/paper";
import { isSample, pages } from "@/content/site";
import { topics } from "@/content/topics";
import { foot, front, rights, sampleNote } from "@/content/words";
import { aboutParts } from "@/lib/about";
import { articles, latestCorrection } from "@/lib/articles";
import { textOf } from "@/lib/markdown";
import { Lettering } from "./lettering";

const { locale } = paper;
const next =
  nextLetter &&
  foot.next(
    nextLetter.number,
    formatDate(nextLetter.day, { locale, parts: { day: "numeric", month: "long" } }),
  );
const sections = topics.map(({ name, href }) => ({ label: name, href }));
const search = { label: front.search, href: pages.archive.href };
const subscribe = { label: front.letters, href: pages.letters.href };

/** What is around every page: the name or the slim bar above it, and below it the water with the foot. */
export function Frame({
  path,
  isFront = false,
  article = null,
  hasLetter = true,
  below,
  children,
}: {
  /** The address of the page, by which the menu shows where one is. */
  path: string;
  /** The front page has the name as large as it gets. */
  isFront?: boolean;
  /** On the page of an article: the bar then says its title, and how far one has read. */
  article?: { id: string; title: string } | null;
  /** The form for the Sunday letter in the foot. A page that asks for an address itself goes without. */
  hasLetter?: boolean;
  /** What stands in the water before the foot. */
  below?: ReactNode;
  children: ReactNode;
}) {
  const correction = latestCorrection();
  const newest = articles()
    .slice(0, 7)
    .map(({ id, href, title, published, topics }) => ({ id, href, title, published, topics }));
  return (
    <>
      <SiteHeaderPublication
        name={paper.name}
        home={pages.home.href}
        path={path}
        isFront={isFront}
        article={article}
        slim={!isFront}
        lettering={isFront ? <Lettering /> : undefined}
        motto={
          // To the left of the last letter, which hangs down there.
          <span className="piece-below flex flex-wrap gap-x-10 pr-[22%] pt-2 text-start">
            <span>{paper.motto}</span>
            <span>{paper.level.says}</span>
          </span>
        }
        date={articleDay(now, { timeZone: paper.timeZone })}
        ears={null}
        sections={sections}
        search={search}
        signIn={null}
        subscribe={subscribe}
        locale={paper.locale}
        className={isFront ? "front in-sky" : "in-sky"}
      />
      <main id="main" className="flex-1">
        {children}
      </main>
      <div className="dark in-water print:hidden">
        {below}
        <SiteFooterPublication
          name={paper.name}
          motto={paper.motto}
          home={pages.home.href}
          action={subscribe}
          pieces={newest}
          reading={article?.id}
          topics={topics.map(({ id, name, href }) => ({ id, name, href }))}
          paper={{
            masthead: { label: foot.masthead, href: pages.about.href },
            corrections: { label: foot.corrections, href: `${pages.about.href}#corrections` },
            more: [
              ...aboutParts()
                .slice(0, 3)
                .map(({ id, label }) => ({ label, href: `${pages.about.href}#${id}` })),
              { label: pages.archive.title, href: pages.archive.href },
            ],
          }}
          correction={
            correction
              ? {
                  date: correction.date,
                  text: textOf(correction.inside),
                  link: { label: foot.corrected, href: correction.piece.href },
                }
              : null
          }
          letter={hasLetter}
          letterText={next ? `${foot.letter} ${next}` : foot.letter}
          privacyHref={pages.privacy.href}
          rights={isSample ? `${rights}. ${sampleNote}` : rights}
          legal={[
            { label: pages.privacy.title, href: pages.privacy.href },
            { label: foot.imprint, href: `${pages.about.href}#imprint` },
            { label: foot.feed, href: feeds.all },
          ]}
          locale={paper.locale}
          timeZone={paper.timeZone}
          className="in-water is-deep"
        />
      </div>
    </>
  );
}
