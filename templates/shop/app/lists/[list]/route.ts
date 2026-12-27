import { articles } from "@/content/goods";
import { departments } from "@/content/shop";
import { toShelf } from "@/lib/goods";
import { entries } from "@/lib/lists";

/**
 * Files that a page fetches when it needs them, written once as the site is built: `find.json` for the search, and
 * for each wall that has too many goods to be sent with its page, all of them.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

export const generateStaticParams = () =>
  ["find", "all", ...departments.map(({ id }) => id)].map((name) => ({ list: `${name}.json` }));

export async function GET(_: Request, { params }: { params: Promise<{ list: string }> }) {
  const name = (await params).list.replace(/\.json$/, "");
  if (name === "find") return Response.json(entries());
  return Response.json(
    articles.filter(({ department }) => name === "all" || department === name).map(toShelf),
  );
}
