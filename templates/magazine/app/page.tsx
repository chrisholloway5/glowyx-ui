import { articleDay } from "glowyx-ui";
import { BlogMagazine } from "@/components/blog-magazine/blog-magazine";
import { Cover } from "@/components/cover";
import { Frame } from "@/components/frame";
import { NewsletterPreview } from "@/components/newsletter-preview/newsletter-preview";
import { Picture } from "@/components/picture";
import { WithoutScripts } from "@/components/without-scripts";
import { now, paper } from "@/content/paper";
import { pages } from "@/content/site";
import { topics } from "@/content/topics";
import { front } from "@/content/words";
import { writers } from "@/content/writers";
import { articles, inShort, type Piece, placedAt } from "@/lib/articles";
import { briefs } from "@/lib/briefs";
import { publisher } from "@/lib/facts";
import { letters } from "@/lib/letters";
import { textOf } from "@/lib/markdown";
import { metadataOf } from "@/lib/metadata";
import { StructuredData } from "@/lib/structured-data";

export const metadata = { ...metadataOf(pages.home), title: { absolute: pages.home.title } };

/** What the first page shows of a piece. */
const asPiece = (piece: Piece) => ({
  ...inShort(piece),
  media: piece.drawing ? <Picture name={piece.drawing} /> : null,
  updates: piece.updates.map(({ time, inside }) => ({ time, text: textOf(inside) })),
});

export default function FrontPage() {
  const [cover] = placedAt("cover");
  const [lead] = placedAt("lead");
  const pieces = articles().filter(({ id }) => id !== cover?.id);
  const [latest, ...earlier] = letters();
  return (
    <Frame path={pages.home.href} isFront hasLetter={false}>
      <StructuredData data={publisher()} />
      {cover && <Cover piece={cover} />}
      <BlogMagazine
        title={front.title}
        now={now}
        pieces={pieces.map(asPiece)}
        lead={lead?.id ?? pieces[0]?.id ?? null}
        beside={placedAt("beside").map(({ id }) => id)}
        opinions={placedAt("opinion").map(({ id }) => id)}
        topics={topics.map(({ id, name, href }) => ({ id, name, href }))}
        briefs={briefs().map(({ id, href, title, published }) => ({ id, href, title, published }))}
        briefsHref={pages.briefs.href}
        portraits={Object.fromEntries(
          writers.map(({ id, tool }) => [id, <Picture key={id} name={tool} />]),
        )}
        fresh={0}
        locale={paper.locale}
        timeZone={paper.timeZone}
      />
      {latest && (
        <>
          <NewsletterPreview
            className="in-sky"
            separate
            latest={{
              number: latest.number,
              subject: latest.subject,
              sent: latest.sent,
              href: latest.href,
              from: latest.from.name,
              paragraphs: latest.blocks.flatMap((block) =>
                block.kind === "paragraph" ? [textOf([block])] : [],
              ),
              ...(latest.drawing && { picture: <Picture name={latest.drawing} /> }),
            }}
            earlier={earlier
              .slice(0, 4)
              .map(({ number, subject, sent, href }) => ({ number, subject, sent, href }))}
            first={articleDay(now, { timeZone: paper.timeZone })}
            privacyHref={pages.privacy.href}
            locale={paper.locale}
          />
          <WithoutScripts className="pt-16" />
        </>
      )}
    </Frame>
  );
}
