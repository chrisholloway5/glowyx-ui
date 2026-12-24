/**
 * Writes a route for every piece into apps/docs/src/app, and the sidebar's list into
 * apps/docs/src/generated. `npm run dev` and `npm run build` in apps/docs run it first, and Git
 * ignores what it writes.
 *
 * One route with a parameter would do for all of them, but Next.js puts whatever a route can show
 * into the script of each page made from it. With a route of its own, a page holds its own examples.
 */
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Item, PageItem } from "../../apps/docs/src/content/item.ts";
import {
  categories,
  hasPage,
  isDrawn,
  itemHref,
  kinds,
} from "../../apps/docs/src/content/kinds.ts";
import { loadItems, repo } from "../items/load.ts";

const HEAD = "// Written by scripts/docs/write-pages.ts. Don't edit it.\n";

/** The route groups that hold nothing but what is written here. */
const ROUTES = ["app/docs/(pieces)", "app/blocks/(pieces)"];

const quote = (text: string) => JSON.stringify(text);

/** "button-in-a-form" → "ButtonInAForm" */
const pascal = (id: string) =>
  id.replace(/(?:^|-)(\w)/g, (_, first: string) => first.toUpperCase());

function route(imports: string[], metadata: string, page: string): string {
  return `${HEAD}${imports.join("\n")}

export const metadata = ${metadata};

export default function Page() {
  return ${page};
}
`;
}

/** The files of a piece's own pages, by their path in apps/docs/src. */
function pagesOf(item: PageItem): [path: string, text: string][] {
  const { id, kind } = item;
  const folder = `app/docs/(pieces)/${kinds[kind].page}/${id}`;
  const entry = `import item from "@/content/items/${id}.ts";`;
  const template = (name: string, file: string) =>
    `import { ${name} } from "@/site/pages/${file}";`;
  const tools = `import { metadataOf } from "@/site/pages/metadata";`;
  const main = `${folder}/page.tsx`;

  if (kind === "block") {
    const block = `import { ${pascal(id)} } from "@/blocks/${id}/${id}.tsx";`;
    return [
      [
        main,
        route(
          [entry, template("BlockPage", "block-page"), tools],
          "metadataOf(item)",
          "<BlockPage item={item} />",
        ),
      ],
      [
        `app/blocks/(pieces)/${id}/page.tsx`,
        route(
          [block, entry, tools, template("FullPage", "full-page")],
          "metadataOf(item, { alone: true })",
          `<FullPage>\n      <${pascal(id)} />\n    </FullPage>`,
        ),
      ],
    ];
  }
  if (kind === "theme" && !("examples" in item)) {
    return [
      [
        main,
        route(
          [entry, template("ThemePage", "theme-page"), tools],
          "metadataOf(item)",
          "<ThemePage item={item} />",
        ),
      ],
    ];
  }
  if (kind === "font") {
    const { import: name, subsets, weights } = item.font;
    // Next.js reads the call as it stands here, and serves the files itself.
    const load = `const font = ${name}({ ${
      // A font without any to choose from takes no such option.
      subsets.length > 0 ? `subsets: ${JSON.stringify(subsets)}, ` : ""
    }${weights ? `weight: ${JSON.stringify(weights)}, ` : ""}display: "swap" });`;
    return [
      [
        main,
        route(
          [
            `import { ${name} } from "next/font/google";`,
            entry,
            template("FontPage", "font-page"),
            tools,
            "",
            load,
          ],
          "metadataOf(item)",
          "<FontPage item={item} className={font.className} />",
        ),
      ],
    ];
  }

  const [name, file] =
    kind === "hook"
      ? ["HookPage", "hook-page"]
      : kind === "theme"
        ? ["StylesPage", "styles-page"]
        : ["DrawnPage", "drawn-page"];
  const examples = item.examples.map(
    (example) => `import ${pascal(example)} from "@/examples/${example}.tsx";`,
  );
  const drawn = item.examples.map((example) => `${quote(example)}: ${pascal(example)}`).join(", ");
  const variants = isDrawn(item) && item.variants !== null;
  const table: [string, string][] = [
    [
      `${folder}/variants.tsx`,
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
  return [
    [
      main,
      route(
        [
          entry,
          ...examples,
          template(name, file),
          tools,
          ...(variants ? [`import { Variants } from "./variants";`] : []),
        ],
        "metadataOf(item)",
        `<${name} item={item} examples={{ ${drawn} }}${variants ? " variants={Variants}" : ""} />`,
      ),
    ],
    ...(variants ? table : []),
  ];
}

/** The folders of /docs/ that hold these pieces' pages. */
const foldersOf = (items: readonly PageItem[]) => [
  ...new Set(items.flatMap(({ kind }) => kinds[kind].page ?? [])),
];

/** The page that lists all pieces whose pages stand in one folder, such as /docs/hooks/. */
function overviewOf(folder: string): [path: string, text: string] {
  return [
    `app/docs/(pieces)/${folder}/page.tsx`,
    route(
      [`import { Overview, overviewMetadata } from "@/site/pages/overview";`],
      `overviewMetadata(${quote(folder)})`,
      `<Overview page=${quote(folder)} />`,
    ),
  ];
}

/** What the sidebar lists: each category with its pages, and the pages with all pieces of a kind. */
function navOf(items: readonly PageItem[]): string {
  const groups = Object.entries(categories).flatMap(([id, title]) => {
    const pages = items
      .filter((item) => item.category === id)
      .map((item) => [itemHref(item).replace("/docs/", ""), item.title]);
    return pages.length > 0 ? [JSON.stringify({ id, title, pages })] : [];
  });
  const overviews = foldersOf(items).map((folder) => {
    const kind = Object.values(kinds).find(({ page }) => page === folder);
    return JSON.stringify([`${folder}/`, kind?.title]);
  });
  return `${HEAD}import type { NavCategory, NavPage } from "../site/nav";

export const nav: readonly NavCategory[] = [
  ${groups.join(",\n  ")},
];

export const overviews: readonly NavPage[] = [${overviews.join(", ")}];
`;
}

/** Every file to write, by its path in apps/docs/src. */
export function generatedFiles(all: readonly Item[]): Map<string, string> {
  const items = all.filter(hasPage);
  return new Map([
    ...items.flatMap(pagesOf),
    ...foldersOf(items).map(overviewOf),
    ["generated/nav.ts", navOf(items)] as const,
  ]);
}

function filesIn(folder: string): string[] {
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));
}

/** What the file holds, or nothing when it isn't there. */
function textOf(path: string): string | undefined {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return undefined;
  }
}

/** Writes what changed and removes what no piece needs any more. Gives the number of each. */
export function writePages(all: readonly Item[], src = join(repo, "apps", "docs", "src")) {
  const files = new Map([...generatedFiles(all)].map(([path, text]) => [join(src, path), text]));
  let written = 0;
  let removed = 0;
  for (const [path, text] of files) {
    // A file that stays as it is keeps its date, so a running `next dev` doesn't compile it again.
    if (textOf(path) === text) continue;
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
    written += 1;
  }
  for (const root of ROUTES) {
    for (const path of filesIn(join(src, root))) {
      if (files.has(path)) continue;
      rmSync(path);
      removed += 1;
      if (readdirSync(dirname(path)).length === 0) rmdirSync(dirname(path));
    }
  }
  return { written, removed, pages: files.size };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { written, removed } = writePages(await loadItems());
  console.log(`docs pages: ${written} written, ${removed} removed`);
}
