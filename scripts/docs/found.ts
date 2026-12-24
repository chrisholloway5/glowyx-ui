/** Whether search engines, chats and assistants can find each page of a finished export. */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { allPages, type SitePage } from "../../apps/docs/src/content/pages.ts";
import { SITE_URL } from "../../apps/docs/src/content/site.ts";
import { hasTwin, twinUrl } from "../../apps/docs/src/content/twins.ts";
import { loadItems } from "../items/load.ts";

/** The value of the first tag that has all of these in it. */
function contentOf(html: string, tag: RegExp, name: "href" | "content"): string | undefined {
  const found = html.match(tag)?.[0];
  return found && new RegExp(`\\s${name}="([^"]*)"`).exec(found)?.[1];
}

/** The file of an address on the site, or undefined for another site's. */
const fileOf = (url: string) =>
  url.startsWith(`${SITE_URL}/`)
    ? url.slice(SITE_URL.length + 1).replace(/(^|\/)$/, "$1index.html")
    : undefined;

function pageProblems(html: string, page: SitePage, there: (file: string) => boolean): string[] {
  const { path } = page;
  const head = html.slice(0, html.indexOf("</head>"));
  const problems: string[] = [];
  const canonical = contentOf(head, /<link[^>]*\srel="canonical"[^>]*>/, "href");
  if (canonical !== `${SITE_URL}${path}`) problems.push(`its canonical link is ${canonical}`);
  if (!/<title>[^<]{4,}<\/title>/.test(head)) problems.push("it has no title");
  if (!contentOf(head, /<meta[^>]*\sname="description"[^>]*>/, "content"))
    problems.push("it has no description");
  const image = contentOf(head, /<meta[^>]*\sproperty="og:image"[^>]*>/, "content");
  if (!image || !there(fileOf(image) ?? ""))
    problems.push(`the image of its links is missing: ${image}`);
  const twin = contentOf(head, /<link[^>]*\stype="text\/markdown"[^>]*>/, "href");
  if (hasTwin(page) && (twin !== twinUrl(path) || !there(fileOf(twin) ?? "")))
    problems.push(`its Markdown is missing: ${twin}`);
  for (const [, data = ""] of html.matchAll(
    /<script type="application\/ld\+json">(.*?)<\/script>/gs,
  )) {
    try {
      JSON.parse(data);
    } catch {
      problems.push("its structured data can't be read");
    }
  }
  if (path.startsWith("/docs/") && path.split("/").length > 4 && !html.includes('"BreadcrumbList"'))
    problems.push("it doesn't say what it is a part of");
  return problems;
}

/** A line for each page, and each address in the sitemap and llms.txt, that something is wrong with. */
export async function foundProblems(out: string, only?: readonly SitePage[]): Promise<string[]> {
  const pages = only ?? allPages(await loadItems()).filter(({ soon }) => !soon);
  const there = (file: string) => file !== "" && existsSync(join(out, file));
  const problems: string[] = [];
  for (const page of pages) {
    const file = `${page.path.slice(1)}index.html`;
    if (!there(file)) problems.push(`${page.path} isn't in the export`);
    else {
      const html = readFileSync(join(out, file), "utf8");
      problems.push(...pageProblems(html, page, there).map((line) => `${page.path}: ${line}`));
    }
  }
  for (const [list, address] of [
    ["sitemap.xml", /<loc>([^<]+)<\/loc>/g],
    ["llms.txt", /\]\(([^)]+)\)/g],
  ] as const) {
    if (!there(list)) {
      problems.push(`${list} is missing`);
      continue;
    }
    for (const [, url = ""] of readFileSync(join(out, list), "utf8").matchAll(address)) {
      const file = fileOf(url);
      if (file !== undefined && !there(file))
        problems.push(`${list} names ${url}, which isn't there`);
    }
  }
  return problems;
}
