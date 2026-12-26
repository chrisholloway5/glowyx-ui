import { items } from "../lists/items.ts";
import { movedSections } from "./moved.ts";
import { allPages } from "./pages.ts";
import { SITE_URL } from "./site.ts";

/** The site's address, and the one that it had until 0.2.0. */
const HOMES = [`${SITE_URL}/`, "https://chrisholloway5.github.io/glowyx-ui/"];

let there: ReadonlySet<string> | undefined;

/**
 * Where a link of the changelog leads from a page of the site: to the same page here, to a part that
 * has moved since, or to another site. `undefined` for a page that isn't there any more.
 */
export function ownAddress(href: string): string | undefined {
  const home = HOMES.find((each) => href.startsWith(each));
  if (!home) return href;
  const [path = "", part] = `/${href.slice(home.length)}`.split("#");
  const moved: string | undefined =
    path === "/docs/getting-started/" && part
      ? (movedSections as Readonly<Record<string, string>>)[part]
      : undefined;
  if (moved) return moved;
  there ??= new Set(allPages(items).flatMap(({ path, soon }) => (soon ? [] : [path])));
  if (!there.has(path)) return undefined;
  return part ? `${path}#${part}` : path;
}
