import { feeds } from "@/content/feeds";
import { paper } from "@/content/paper";
import { pages } from "@/content/site";
import { articles } from "@/lib/articles";
import { feedOf } from "@/lib/feed";

export const dynamic = "force-static";

/** Everything that comes out, for feed readers. */
export const GET = () =>
  feedOf(articles(), { title: paper.name, href: pages.home.href, feed: feeds.all });
