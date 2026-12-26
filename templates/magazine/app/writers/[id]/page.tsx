import { Band } from "@/components/band";
import { BlogAuthor } from "@/components/blog-author/blog-author";
import { Frame } from "@/components/frame";
import { Picture } from "@/components/picture";
import { feeds } from "@/content/feeds";
import { paper } from "@/content/paper";
import { pageAt } from "@/content/site";
import { writerOf, writers } from "@/content/writers";
import { inShort, writtenBy } from "@/lib/articles";
import { profileOf } from "@/lib/facts";
import { metadataOf } from "@/lib/metadata";
import { StructuredData } from "@/lib/structured-data";

export const dynamicParams = false;
export const generateStaticParams = () => writers.map(({ id }) => ({ id }));

interface Props {
  params: Promise<{ id: string }>;
}

async function find({ params }: Props) {
  const { id } = await params;
  const writer = writerOf(id);
  if (!writer) throw new Error(`content/writers.ts has no ${id}`);
  return writer;
}

export async function generateMetadata(props: Props) {
  return metadataOf(pageAt((await find(props)).href));
}

export default async function WriterRoute(props: Props) {
  const writer = await find(props);
  const { id, name, role, bio, desk, until, ways, tool, band, href } = writer;
  return (
    <Frame path={href}>
      <StructuredData data={profileOf(writer)} />
      {band && <Band name={band} alt="" />}
      <link
        rel="alternate"
        type="application/atom+xml"
        title={`${name}: ${paper.name}`}
        href={feeds.of(id)}
      />
      <BlogAuthor
        person={{
          id,
          name,
          role,
          bio,
          feed: feeds.of(id),
          ...(!band && { picture: <Picture name={tool} isFirst /> }),
          ...(desk && { desk }),
          ...(until && { until }),
          ...(ways && { links: ways }),
        }}
        pieces={writtenBy(id).map((piece) => ({
          ...inShort(piece),
          media: piece.drawing ? <Picture name={piece.drawing} /> : null,
        }))}
        locale={paper.locale}
        timeZone={paper.timeZone}
      />
    </Frame>
  );
}
