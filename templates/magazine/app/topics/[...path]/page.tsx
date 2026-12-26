import { BlogTopic } from "@/components/blog-topic/blog-topic";
import { Frame } from "@/components/frame";
import { Picture } from "@/components/picture";
import { feeds } from "@/content/feeds";
import { paper } from "@/content/paper";
import { pageAt, pages } from "@/content/site";
import { topicOf } from "@/content/topics";
import { topic as words } from "@/content/words";
import type { Piece } from "@/lib/articles";
import { metadataOf } from "@/lib/metadata";
import { breadcrumbSchema, StructuredData } from "@/lib/structured-data";
import { contentsOf, PAGE_SIZE, subjectPages } from "@/lib/subjects";

export const dynamicParams = false;
export const generateStaticParams = () =>
  subjectPages().map(({ topic, page }) => ({
    path: page === 1 ? [topic.id] : [topic.id, String(page)],
  }));

interface Props {
  params: Promise<{ path: string[] }>;
}

async function find({ params }: Props) {
  const [id = "", page = "1"] = (await params).path;
  const found = subjectPages().find((each) => each.topic.id === id && each.page === Number(page));
  if (!found) throw new Error(`content/topics.ts has no ${id} with a page ${page}`);
  return found;
}

export async function generateMetadata(props: Props) {
  return metadataOf(pageAt((await find(props)).href));
}

const inList = ({ id, href, title, published, updated, words }: Piece) => ({
  id,
  href,
  title,
  published,
  ...(updated && { updated }),
  ...(words && { words }),
});

export default async function TopicRoute(props: Props) {
  const { topic, page, href } = await find(props);
  const { id, name, description, near } = topic;
  const { pieces, picks, series } = contentsOf(topic);
  const picked = new Set(picks.map(({ piece }) => piece.id));
  const trail = [{ label: paper.name, href: pages.home.href }];
  return (
    <Frame path={topic.href}>
      <StructuredData
        data={breadcrumbSchema([...trail, { label: name, href }], { site: paper.url })}
      />
      <link
        rel="alternate"
        type="application/atom+xml"
        title={words.feed(name)}
        href={feeds.of(id)}
      />
      <BlogTopic
        className="afloat"
        title={name}
        description={description}
        trail={trail}
        follow={{
          text: words.follow,
          mail: { label: words.letter, href: pages.letters.href },
          feed: { label: words.feed(name), href: feeds.of(id) },
        }}
        pieces={pieces.map((piece) => ({
          ...inList(piece),
          ...(picked.has(piece.id) && piece.drawing && { media: <Picture name={piece.drawing} /> }),
        }))}
        picks={picks.map(({ piece, why }) => ({ id: piece.id, why }))}
        parts={series.map((part) => ({ ...part, pieces: part.pieces.map(({ id }) => id) }))}
        near={near.flatMap((other) => {
          const found = topicOf(other);
          return found ? { id: found.id, name: found.name, href: found.href } : [];
        })}
        page={page}
        pageSize={PAGE_SIZE}
        home={topic.href}
        pageHref={`${topic.href}/{page}`}
        locale={paper.locale}
        timeZone={paper.timeZone}
      />
    </Frame>
  );
}
