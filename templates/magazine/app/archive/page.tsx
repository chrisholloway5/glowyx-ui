import { BlogArchive } from "@/components/blog-archive/blog-archive";
import { Frame } from "@/components/frame";
import { addressOf, paper } from "@/content/paper";
import { pages } from "@/content/site";
import { topics } from "@/content/topics";
import { archive as words } from "@/content/words";
import { articles } from "@/lib/articles";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.archive);

export default function Archive() {
  return (
    <Frame path={pages.archive.href}>
      <BlogArchive
        className="afloat"
        title={pages.archive.title}
        description={words.text}
        gaps={words.gaps}
        pieces={articles().map(({ id, href, title, published, topics }) => ({
          id,
          href,
          title,
          published,
          topics,
        }))}
        topics={topics.map(({ id, name, href }) => ({ id, name, href }))}
        inside={addressOf("/words.json")}
        locale={paper.locale}
        timeZone={paper.timeZone}
      />
    </Frame>
  );
}
