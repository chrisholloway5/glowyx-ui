import type { BlockItem } from "../../../apps/docs/src/content/item.ts";
import { hasPage, itemHref } from "../../../apps/docs/src/content/kinds.ts";
import { entryImport, overviewOf, pageFileOf, pascal, route, templateImport } from "./route.ts";
import type { PageWriter } from "./types.ts";

function pagesOf(item: BlockItem): [string, string][] {
  const { id } = item;
  return [
    [
      pageFileOf(item),
      route({
        path: itemHref(item),
        imports: [entryImport(item), templateImport("BlockPage", "block-page")],
        page: "<BlockPage item={item} />",
      }),
    ],
    [
      `app/blocks/(pieces)/${id}/page.tsx`,
      route({
        path: itemHref(item),
        full: true,
        imports: [
          `import { ${pascal(id)} } from "@/blocks/${id}/${id}.tsx";`,
          templateImport("FullPage", "full-page"),
        ],
        page: `(\n    <FullPage>\n      <${pascal(id)} />\n    </FullPage>\n  )`,
      }),
    ],
  ];
}

/** The gallery of templates, each template's page, and the page where it stands alone. */
export const blockPages: PageWriter = (all) =>
  new Map([
    ...overviewOf("blocks", all.filter(hasPage)),
    ...all.flatMap((item) => (item.kind === "block" ? pagesOf(item) : [])),
  ]);
