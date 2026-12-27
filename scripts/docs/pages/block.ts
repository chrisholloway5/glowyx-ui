import type { BlockItem } from "../../../apps/docs/src/content/item.ts";
import { itemHref } from "../../../apps/docs/src/content/kinds.ts";
import {
  docsPage,
  entryImport,
  pageFileOf,
  pascal,
  quote,
  route,
  templateImport,
} from "./route.ts";
import type { PageWriter } from "./types.ts";

function pagesOf(item: BlockItem): [string, string][] {
  const { id } = item;
  const drawn = item.stage ? "Stage" : pascal(id);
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
          item.stage
            ? `import Stage from "@/stages/${id}.tsx";`
            : `import { ${drawn} } from "@/blocks/${id}/${id}.tsx";`,
          templateImport("FullPage", "full-page"),
        ],
        page: `(\n    <FullPage id=${quote(id)}>\n      <${drawn} />\n    </FullPage>\n  )`,
      }),
    ],
  ];
}

const gallery: [string, string] = [
  docsPage("blocks"),
  route({
    path: "/docs/blocks/",
    imports: [templateImport("BlocksPage", "blocks-page")],
    page: "<BlocksPage />",
  }),
];

/** The gallery of sections, each section's page, and the page where it stands alone. */
export const blockPages: PageWriter = (all) => {
  const templates = all.filter((item) => item.kind === "block");
  return new Map(templates.length > 0 ? [gallery, ...templates.flatMap(pagesOf)] : []);
};
