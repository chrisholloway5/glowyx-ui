import { cn } from "cn";
import { Avatar, AvatarGroup, formatDate, formatTimeOfDay } from "glowyx-ui";
import { ArticleAuthor } from "@/components/article-author/article-author";
import { ArticlePage } from "@/components/article-page/article-page";
import { ArticleRelated } from "@/components/article-related/article-related";
import { Blocks } from "@/components/article-text";
import { Band } from "@/components/band";
import { Frame } from "@/components/frame";
import { Picture } from "@/components/picture";
import { paper } from "@/content/paper";
import { pageAt } from "@/content/site";
import { article as words } from "@/content/words";
import { writerOf } from "@/content/writers";
import {
  articleOf,
  articles,
  headingsOf,
  inShort,
  type Piece,
  partsOf,
  writtenBy,
} from "@/lib/articles";
import { dataOf } from "@/lib/facts";
import { metadataOfArticle } from "@/lib/metadata";
import { StructuredData } from "@/lib/structured-data";

export const dynamicParams = false;
export const generateStaticParams = () => articles().map(({ id }) => ({ name: id }));

interface Props {
  params: Promise<{ name: string }>;
}

async function find({ params }: Props): Promise<Piece> {
  const { name } = await params;
  const piece = articleOf(name);
  if (!piece) throw new Error(`content/articles/ has no ${name}.md that is out`);
  return piece;
}

export async function generateMetadata(props: Props) {
  const piece = await find(props);
  return metadataOfArticle(pageAt(piece.href), piece);
}

/** News of a story that goes on, above its text. */
function Updates({ updates }: Pick<Piece, "updates">) {
  if (updates.length === 0) return null;
  return (
    <ul aria-label={words.updates} className="not-prose mb-8 border-primary border-s-4 ps-4">
      {updates.map(({ time, inside }) => {
        const [day = "", clock = ""] = time.split("T");
        return (
          <li key={time} className="mt-3 first:mt-0">
            <time dateTime={time} className="text-muted-foreground text-sm">
              {formatDate(day, { locale: paper.locale, dateStyle: "long" })},{" "}
              {formatTimeOfDay(clock.slice(0, 5), { locale: paper.locale })}
            </time>
            <Blocks blocks={inside} />
          </li>
        );
      })}
    </ul>
  );
}

const linkTo = ({ title, href, series }: Piece) => ({
  title,
  href,
  label: `Part ${series?.part}`,
});

export default async function ArticleRoute(props: Props) {
  const piece = await find(props);
  const { id, title, href, authors, series, blocks, notes, corrections, updates, drawing } = piece;
  const parts = series ? partsOf(series.id) : [];
  const at = parts.findIndex((part) => part.id === id);
  const [previous, next] = [parts[at - 1], parts[at + 1]];
  const headings = headingsOf(piece);
  // A piece with so few has none of the contents beside it.
  const hasColumn = headings.length > 2;
  const faces = authors.flatMap(({ id, name }) => {
    const writer = writerOf(id);
    return writer ? (
      <Avatar key={id} role="img" aria-label={name}>
        <Picture name={writer.tool} />
      </Avatar>
    ) : (
      []
    );
  });
  return (
    <Frame
      path={href}
      article={{ id, title }}
      below={
        <ArticleRelated
          look="lead"
          article={inShort(piece)}
          pieces={articles().map((each) => ({
            ...inShort(each),
            media: each.drawing ? <Picture name={each.drawing} /> : null,
          }))}
          locale={paper.locale}
          timeZone={paper.timeZone}
        />
      }
    >
      <StructuredData data={dataOf(piece)} />
      {drawing && (
        <Band name={drawing} alt={piece.drawingAlt} caption={piece.caption} credit={piece.credit} />
      )}
      <ArticlePage
        article={inShort(piece)}
        seriesHref={piece.topics[0]?.href ?? null}
        portraits={faces.length > 1 ? <AvatarGroup>{faces}</AvatarGroup> : faces}
        contents={headings}
        corrections={corrections.map(({ date, inside }) => ({
          date,
          text: <Blocks blocks={inside} />,
        }))}
        previous={previous ? linkTo(previous) : null}
        next={next ? linkTo(next) : null}
        progress={false}
        locale={paper.locale}
      >
        <Updates updates={updates} />
        <Blocks blocks={blocks} notes={notes} />
        <p className="hidden text-sm print:block">
          {words.printed(paper.name, new URL(href, paper.url).href)}
        </p>
      </ArticlePage>
      <ArticleAuthor
        authors={authors.flatMap(({ id: writer }) => {
          const found = writerOf(writer);
          if (!found) return [];
          return {
            id: found.id,
            name: found.name,
            role: found.role,
            text: found.bio.split("\n\n")[0],
            href: found.href,
            picture: <Picture name={found.tool} />,
            articles: writtenBy(writer)
              .filter((each) => each.id !== id)
              .slice(0, 2)
              .map((each) => ({ title: each.title, href: each.href })),
          };
        })}
        checker={null}
        locale={paper.locale}
        // As wide as the text above it, and where that stands.
        width="lg"
        className={cn(
          "print:hidden",
          hasColumn ? "*:*:max-w-2xl lg:*:*:ms-64 xl:*:*:ms-68" : "*:*:mx-auto *:*:max-w-220",
        )}
      />
    </Frame>
  );
}
