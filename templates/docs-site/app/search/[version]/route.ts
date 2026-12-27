import { versions } from "@/content/product";
import { searchIndex } from "@/lib/search-index";

export const dynamic = "force-static";
export const dynamicParams = false;

export const generateStaticParams = () => versions.map(({ id }) => ({ version: `${id}.json` }));

/** The words of a version for the search, which reads them in the browser. */
export async function GET(_: Request, { params }: { params: Promise<{ version: string }> }) {
  const { version } = await params;
  const known = versions.find(({ id }) => `${id}.json` === version);
  return known
    ? Response.json(searchIndex(known.id))
    : new Response("There is no such version.\n", { status: 404 });
}
