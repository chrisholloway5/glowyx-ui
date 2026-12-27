import { Container, formatDate } from "glowyx-ui";
import { Frame } from "@/components/frame";
import { NewsletterTopics } from "@/components/newsletter-topics/newsletter-topics";
import { WithoutScripts } from "@/components/without-scripts";
import { newsletters } from "@/content/newsletters";
import { paper } from "@/content/paper";
import { pages } from "@/content/site";
import { letters as words } from "@/content/words";
import { letters } from "@/lib/letters";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.letters);

export default function Letters() {
  const sent = letters();
  return (
    <Frame path={pages.letters.href} hasLetter={false}>
      <NewsletterTopics
        headingLevel={1}
        className="afloat"
        letters={newsletters()}
        privacyHref={pages.privacy.href}
        locale={paper.locale}
      />
      <WithoutScripts />
      {sent.length > 0 && (
        <Container render={<section />} aria-labelledby="sent" className="pb-20">
          <div className="border-foreground border-t-2 pt-4 md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-x-20">
            <div>
              <h2 id="sent" className="text-2xl/8 tracking-tight">
                {words.sent}
              </h2>
              <p className="mt-2 max-w-sm text-pretty text-muted-foreground">{words.sentText}</p>
            </div>
            <ol reversed className="m-0 list-none p-0 max-md:mt-4">
              {sent.map(({ number, subject, sent: day, href }) => (
                <li
                  key={number}
                  className="group relative grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 border-border border-b py-3 last:border-0 sm:grid-cols-[2.5rem_minmax(0,1fr)_auto]"
                >
                  <span className="text-muted-foreground tabular-nums">{number}</span>
                  <a
                    href={href}
                    className="text-pretty font-medium underline-offset-4 after:absolute after:inset-0 group-hover:underline"
                  >
                    {subject}
                  </a>
                  <time
                    dateTime={day}
                    className="text-muted-foreground tabular-nums max-sm:col-start-2"
                  >
                    {formatDate(day, { locale: paper.locale, dateStyle: "medium" })}
                  </time>
                </li>
              ))}
            </ol>
          </div>
        </Container>
      )}
    </Frame>
  );
}
