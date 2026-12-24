import type { FontItem } from "../../../apps/docs/src/content/item.ts";
import { hasPage, itemHref } from "../../../apps/docs/src/content/kinds.ts";
import { entryImport, overviewOf, pageFileOf, route, templateImport } from "./route.ts";
import type { PageWriter } from "./types.ts";

function pageOf(item: FontItem): [string, string] {
  const { import: name, subsets, weights } = item.font;
  const load = [
    // Google doesn't cut every font into subsets, and Next.js takes no list for those.
    ...(subsets.length > 0 ? [`subsets: ${JSON.stringify(subsets)}`] : []),
    ...(weights ? [`weight: ${JSON.stringify(weights)}`] : []),
    'display: "swap"',
  ].join(", ");
  return [
    pageFileOf(item),
    route({
      path: itemHref(item),
      imports: [
        `import { ${name} } from "next/font/google";`,
        entryImport(item),
        templateImport("FontPage", "font-page"),
      ],
      // Next.js reads the call as it stands here, and serves the files itself.
      before: `const font = ${name}({ ${load} });`,
      page: "<FontPage item={item} className={font.className} />",
    }),
  ];
}

/** The gallery of fonts and pairings, and the page of each. */
export const fontPages: PageWriter = (all) =>
  new Map([
    ...overviewOf("fonts", all.filter(hasPage)),
    ...all.flatMap((item) => (item.kind === "font" ? [pageOf(item)] : [])),
  ]);
