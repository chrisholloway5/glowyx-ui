import { site } from "@/content/site";
import { allSheets, fullTitle } from "@/lib/handbook";

export const dynamic = "force-static";
export const dynamicParams = false;

/** The address below /text/, such as "3/start/first-plot.md". */
const pathOf = ({ version, path }: { version: string; path: string }) => `${version}/${path}.md`;

export const generateStaticParams = () =>
  allSheets().map((sheet) => ({ page: pathOf(sheet).split("/") }));

/** Every sheet as plain text, for an editor, for a script, and for reading where there is no browser. */
export async function GET(_: Request, { params }: { params: Promise<{ page: string[] }> }) {
  const { page } = await params;
  const sheet = allSheets().find((each) => pathOf(each) === page.join("/"));
  if (!sheet) return new Response("There is no such sheet.\n", { status: 404 });
  const { description, changed, href, text } = sheet;
  const from = `${new URL(href, site.url).href}, changed ${changed}`;
  return new Response(`# ${fullTitle(sheet)}\n\n${description}\n\n<!-- ${from} -->\n\n${text}`, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
