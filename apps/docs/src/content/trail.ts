import type { PageItem } from "./item.ts";
import { isDrawn, kinds } from "./kinds.ts";
import type { SitePage } from "./pages.ts";

export interface Step {
  title: string;
  path: string;
}

/**
 * The pages above one, from the front page down, and the page itself at the end: Glowyx UI, All
 * components, Overlays, Dialog. A page that has no content yet is left out.
 */
export function trailOf(
  page: SitePage,
  pages: ReadonlyMap<string, SitePage>,
  item?: PageItem,
): Step[] {
  const folder = item
    ? `/docs/${kinds[item.kind].page}/`
    : // "/docs/icons/arrows/" stands under "/docs/icons/", a category under all components.
      page.path.replace(/^\/docs\/categories\/.+/, "/docs/components/").replace(/[^/]+\/$/, "");
  const above = [
    "/",
    folder,
    ...(item && isDrawn(item) ? [`/docs/categories/${item.category}/`] : []),
  ];
  const steps = [...new Set(above)].flatMap((path) => {
    const there = pages.get(path);
    return there && !there.soon && path !== page.path ? [there] : [];
  });
  return [...steps, page].map(({ title, path }) => ({ title, path }));
}
