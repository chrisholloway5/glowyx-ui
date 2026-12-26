import { feeds } from "@/content/feeds";
import { paper } from "@/content/paper";
import { topicOf, topics } from "@/content/topics";
import { writerOf, writers } from "@/content/writers";
import { about, writtenBy } from "@/lib/articles";
import { feedOf } from "@/lib/feed";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () =>
  [...topics, ...writers].map(({ id }) => ({ name: `${id}.xml` }));

/** One subject, or everything by one hand. */
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const id = (await params).name.replace(/\.xml$/, "");
  const topic = topicOf(id);
  const found = topic ?? writerOf(id);
  if (!found) return new Response(null, { status: 404 });
  return feedOf(topic ? about(id) : writtenBy(id), {
    title: `${paper.name}: ${found.name}`,
    href: found.href,
    feed: feeds.of(id),
  });
}
