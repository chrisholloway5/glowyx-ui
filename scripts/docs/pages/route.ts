/** What the writers of pages share: the text of a route. */
import type { DrawnItem, HookItem, PageItem } from "../../../apps/docs/src/content/item.ts";
import { isDrawn, itemHref, kinds } from "../../../apps/docs/src/content/kinds.ts";
import { controlId, TEXT } from "../../../apps/docs/src/site/panel/control.ts";
import { type Panel, panelOf } from "../panel/scene.ts";

/** The first line of every written file. */
export const HEAD = "// Written by scripts/docs/write-pages.ts. Don't edit it.\n";

export const quote = (text: string) => JSON.stringify(text);

/** "button-in-a-form" → "ButtonInAForm" */
export const pascal = (id: string) =>
  id.replace(/(?:^|-)(\w)/g, (_, first: string) => first.toUpperCase());

/** The page.tsx of an address under /docs/, such as "hooks/use-in-view". */
export const docsPage = (path: string) => `app/docs/(pieces)/${path}/page.tsx`;

/** The page.tsx of a piece's own page. */
export const pageFileOf = ({ kind, id }: PageItem) => docsPage(`${kinds[kind].page}/${id}`);

export const entryImport = ({ id }: PageItem) => `import item from "@/content/items/${id}.ts";`;

/** An import from site/pages. */
export const templateImport = (name: string, file: string) =>
  `import { ${name} } from "@/site/pages/${file}";`;

export interface Route {
  /** The page's address: its title and description come from content/pages.ts. */
  path: string;
  imports: readonly string[];
  /** Code before the page's component. */
  before?: string;
  page: string;
  /** For a template where it stands alone. */
  full?: true;
}

export function route({ path, imports, before, page, full }: Route): string {
  const name = full ? "fullPageMetadata" : "pageMetadata";
  const all = [...imports, `import { ${name} } from "@/site/page-metadata";`];
  // Where it stands alone a template is left out of search engines, so there is nothing to tell them.
  if (!full) all.push(`import { StructuredData } from "@/site/structured-data";`);
  const drawn = full
    ? page
    : `(\n    <>\n      <StructuredData path=${quote(path)} />\n      ${page}\n    </>\n  )`;
  return `${HEAD}${all.join("\n")}
${before ? `\n${before}\n` : ""}
export const metadata = ${name}(${quote(path)});

export default function Page() {
  return ${drawn};
}
`;
}

/** The page that lists all pieces whose pages stand in one folder of /docs/, when there are some. */
export function overviewOf(folder: string, all: readonly PageItem[]): [string, string][] {
  if (!all.some(({ kind }) => kinds[kind].page === folder)) return [];
  return [
    [
      docsPage(folder),
      route({
        path: `/docs/${folder}/`,
        imports: [templateImport("Overview", "overview")],
        page: `<Overview page=${quote(folder)} />`,
      }),
    ],
  ];
}

/** The live panel as a page's prop: its scene, and the id of each control by part and prop. */
function panelProp({ scene, controls }: Panel): string {
  const ids: Record<string, Record<string, string>> = {};
  for (const { part, prop } of controls) {
    // The words between two tags are no prop of its table.
    if (prop !== TEXT) ids[part] = { ...ids[part], [prop]: controlId(part, prop) };
  }
  return ` panel={{ Panel, scene: ${quote(scene)}, controls: ${JSON.stringify(ids)} }}`;
}

/**
 * The route of a piece with examples. One route with a parameter would do for all of them, but Next.js
 * puts whatever a route can show into the script of each page made from it. So each imports its own.
 */
export function withExamples(
  item: DrawnItem | HookItem,
  template: { name: string; file: string },
): [string, string][] {
  const { id } = item;
  const main = pageFileOf(item);
  const panel = panelOf(item);
  // The panel has its scene already.
  const shown = item.examples.filter((example) => example !== panel?.scene);
  const examples = shown.map(
    (example) => `import ${pascal(example)} from "@/examples/${example}.tsx";`,
  );
  const drawn = shown.map((example) => `${quote(example)}: ${pascal(example)}`).join(", ");
  const variants = isDrawn(item) && item.variants !== null;
  const page: [string, string] = [
    main,
    route({
      path: itemHref(item),
      imports: [
        entryImport(item),
        ...examples,
        templateImport(template.name, template.file),
        ...(panel ? [`import Panel from "@/generated/panels/${id}.tsx";`] : []),
        ...(variants ? [`import { Variants } from "./variants";`] : []),
      ],
      page: `<${template.name} item={item} examples={{ ${drawn} }}${variants ? " variants={Variants}" : ""}${panel ? panelProp(panel) : ""} />`,
    }),
  ];
  if (!variants) return [page];
  return [
    page,
    [
      main.replace("page.tsx", "variants.tsx"),
      // A client file, so that the drawings are loaded when somebody opens the table.
      `${HEAD}"use client";

import { VariantsTable, type VariantsTableProps } from "@/site/variants-table";

const load = () => import("@/variants/${id}.tsx");

export function Variants(props: Omit<VariantsTableProps, "load">) {
  return <VariantsTable load={load} {...props} />;
}
`,
    ],
  ];
}
