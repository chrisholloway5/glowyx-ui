import {
  AnchorHeading,
  articleDay,
  Container,
  formatDate,
  formatTimeOfDay,
  Prose,
} from "glowyx-ui";
import { Blocks } from "@/components/article-text";
import { Frame } from "@/components/frame";
import { PageHead } from "@/components/page-head";
import { paper } from "@/content/paper";
import { pages } from "@/content/site";
import { briefs as words } from "@/content/words";
import { briefs } from "@/lib/briefs";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.briefs);

/** News by the day, the newest first, each with an address of its own. */
export default function Briefs() {
  const all = briefs().map((brief) => ({
    ...brief,
    day: articleDay(brief.published, { timeZone: paper.timeZone }),
  }));
  const days = [...new Set(all.map(({ day }) => day))];
  return (
    <Frame path={pages.briefs.href}>
      <PageHead title={words.title}>{words.text}</PageHead>
      <Container className="grid gap-12 pt-12 pb-20">
        {days.length === 0 && <p>{words.none}</p>}
        {days.map((day) => (
          <section
            key={day}
            className="border-foreground border-t-2 pt-4 md:grid md:grid-cols-[13rem_minmax(0,1fr)] md:gap-x-12"
          >
            <h2 className="text-xl/7">
              <time dateTime={day}>
                {formatDate(day, { locale: paper.locale, dateStyle: "full" })}
              </time>
            </h2>
            <ol className="m-0 max-w-prose list-none p-0 max-md:mt-4">
              {all
                .filter((brief) => brief.day === day)
                .map(({ id, title, published, blocks }) => (
                  <li key={id} className="border-border border-b py-5 first:pt-0 last:border-0">
                    <Prose measure="none">
                      <AnchorHeading id={id} level={3} className="mt-0">
                        {title}
                      </AnchorHeading>
                      <Blocks blocks={blocks} />
                      <p className="text-muted-foreground text-sm">
                        <time dateTime={published}>
                          {formatTimeOfDay(published.slice(11, 16), { locale: paper.locale })}
                        </time>
                      </p>
                    </Prose>
                  </li>
                ))}
            </ol>
          </section>
        ))}
      </Container>
    </Frame>
  );
}
