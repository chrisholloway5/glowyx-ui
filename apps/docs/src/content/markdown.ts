/**
 * The site as plain text, for coding assistants and for whoever reads in a terminal: a page's
 * Markdown says all that somebody needs to install and use the piece, made from the same entry as the
 * page. For scripts: it reads the pieces' own files.
 */
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { files } from "../lists/files.ts";
import { iconGroups } from "../lists/groups.ts";
import { items } from "../lists/items.ts";
import {
  cssSnippet,
  fontUses,
  nextSnippet,
  npmSnippet,
  rulesSnippet,
} from "../site/fonts/install.ts";
import type { HelperRow } from "../site/helpers/rows.ts";
import { elsewhere } from "./addresses.ts";
import { CHANGELOG } from "./changelog.ts";
import { copiedFrom } from "./copied.ts";
import type {
  BlockItem,
  DrawnItem,
  FontItem,
  HookItem,
  Key,
  Note,
  PageItem,
  StylesItem,
  TemplateItem,
  ThemeItem,
} from "./item.ts";
import { categories, hasPage, isDrawn, itemHref, themeSort } from "./kinds.ts";
import { isNew, isReleased, notOnNpm, npmVersion, onNpm } from "./on-npm.ts";
import type { SitePage } from "./pages.ts";
import { readRepo, repoRoot } from "./repo.ts";
import { GITHUB_URL, REGISTRY_URL, SITE_URL, sourceUrl } from "./site.ts";
import { usageSnippet } from "./snippets.ts";
import { sourceOf } from "./source-file.ts";
import { isOut, liveHref, notOutYet, startCommand, zipHref } from "./templates.ts";
import { twinUrl } from "./twins.ts";
import type { PropRow, PropsTable } from "./types.ts";

/** Parts of a text, each a paragraph, a heading, a list or a block of code. */
type Parts = readonly string[];

/** Code as it stands. A longer fence keeps code that has a fence of its own in one piece. */
export function fence(lang: string, code: string): string {
  const longest = Math.max(2, ...[...code.matchAll(/`{3,}/g)].map(([ticks]) => ticks.length));
  const ticks = "`".repeat(longest + 1);
  return `${ticks}${lang}\n${code.trimEnd()}\n${ticks}`;
}

const list = (lines: readonly string[]) => lines.map((line) => `- ${line}`).join("\n");

/** "a", "a and b", "a, b and c" */
const words = (all: readonly string[]) => all.join(", ").replace(/, ([^,]*)$/, " and $1");

/** A pipe would end the cell, between backticks too. */
const cell = (text: string) => text.replaceAll("|", "\\|").replace(/\s*\n\s*/g, " ");
const code = (text: string) => (text.includes("`") ? `\`\` ${text} \`\`` : `\`${text}\``);
const row = (cells: Parts) => `| ${cells.map(cell).join(" | ")} |`;
const table = (heads: Parts, rows: readonly Parts[]) =>
  [row(heads), row(heads.map(() => "---")), ...rows.map(row)].join("\n");

const add = (ids: Parts) =>
  `npx shadcn@latest add ${ids.map((id) => `${REGISTRY_URL}/${id}.json`).join(" ")}`;

function rowsTable(first: string, rows: Readonly<Record<string, PropRow>>): string {
  // Sorting keeps the order of what is equal.
  const sorted = Object.entries(rows).sort(
    ([, a], [, b]) => Number(b.required ?? false) - Number(a.required ?? false),
  );
  return table(
    [first, "Type", "Default", "Description"],
    sorted.map(([name, { type, default: value, required, description }]) => [
      code(name),
      code(type),
      required ? "required" : value === undefined ? "none" : code(value),
      description,
    ]),
  );
}

/** An address that an entry writes from its own page, whole. */
const whole = (href: string, path: string) => new URL(href, `${SITE_URL}${path}`).href;

const propsTable = ({ component, rows, inherits }: PropsTable, path: string): Parts => [
  `### ${component}`,
  ...(Object.keys(rows).length > 0 ? [rowsTable("Prop", rows)] : []),
  ...(inherits ? [`${inherits.text} [${inherits.label}](${whole(inherits.href, path)}).`] : []),
];

const notes = (all: readonly Note[] = []): Parts =>
  all.flatMap(({ title, text, code, lang }) => [
    `## ${title}`,
    text,
    ...(code ? [fence(lang ?? "tsx", code)] : []),
  ]);

const accessibility = (text: string | undefined, keyboard: readonly Key[] = []): Parts =>
  text
    ? [
        "## Keyboard and accessibility",
        ...(keyboard.length > 0
          ? [list(keyboard.map(({ keys, action }) => `${keys}: ${action}`))]
          : []),
        text,
      ]
    : [];

const motion = (text: string | undefined): Parts =>
  text ? ["## Motion and performance", text] : [];

const GETTING_STARTED = `First time? The theme and the project's setup: ${twinUrl("/docs/getting-started/")}`;
const COPY_NEEDS = "The project needs Tailwind CSS v4 and a `components.json`.";
const OUR_THEME = [
  "It takes the project's colours. For ours, add the theme as well:",
  fence("bash", add(["theme"])),
];

type WithExamples = DrawnItem | HookItem | StylesItem;

/** "button-loading" on Button's page → "Loading". The same heading as on the page. */
export function exampleTitle(key: string, { id, exampleTitles }: WithExamples): string {
  const titles: Readonly<Record<string, string>> | undefined = exampleTitles;
  const named = titles?.[key];
  if (named) return named;
  const text = key.slice(id.length + 1).replaceAll("-", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const stem = (path: string) => path.slice(path.lastIndexOf("/") + 1);

/** What some code needs beside React and the piece itself with all it brings: other pieces, packages from npm. */
export function neededFor(id: string, snippets: Parts) {
  const all = snippets.join("\n");
  const brought = new Set((files[id] ?? []).map(stem));
  const pieces = copiedFrom(all)
    .filter((path) => path.startsWith("@/"))
    .map(stem)
    .filter((piece) => !brought.has(piece));
  const packages = [...all.matchAll(/^(?:import|\} from) (?:[^"]* from )?"([^"]+)";$/gm)]
    .map(([, from = ""]) => from)
    .filter((from) => !/^(?:glowyx-ui|react|next)(?:\/|$)|^[.@]\//.test(from))
    .map((from) => /^(?:@[^/]+\/)?[^/]+/.exec(from)?.[0] ?? from);
  return {
    pieces: [...new Set(pieces)].filter((piece) => piece !== id).sort(),
    packages: [...new Set(packages)].sort(),
  };
}

const example = (key: string) => readRepo(`apps/docs/src/examples/${key}.tsx`);

/** The commands for what the code on a page needs beside the piece. */
function alsoNeeds({ pieces, packages }: ReturnType<typeof neededFor>): Parts {
  const others = [
    ...(pieces.length > 0 ? [add(pieces)] : []),
    ...(packages.length > 0 ? [`npm install ${packages.join(" ")}`] : []),
  ];
  return others.length > 0
    ? ["The usage and the examples below also need:", fence("bash", others.join("\n"))]
    : [];
}

function installation(item: DrawnItem | HookItem, snippets: Parts): Parts {
  const needed = neededFor(item.id, snippets);
  const { packages } = needed;
  return [
    "## Installation",
    "### Install the package",
    ...(onNpm(item.id) ? [] : [notOnNpm(item.title)]),
    fence("bash", ["npm install glowyx-ui", ...packages].join(" ")),
    ...(item.kind === "hook"
      ? []
      : [
          "Then add its styles, once for the whole app. With Tailwind CSS v4, after its import in the main stylesheet:",
          fence("css", '@import "tailwindcss";\n@import "glowyx-ui/theme.css";'),
          "Without Tailwind, in the root layout or entry file, above your own stylesheet:",
          fence("tsx", 'import "glowyx-ui/styles.css";'),
        ]),
    "### Copy the source",
    fence("bash", add([item.id])),
    COPY_NEEDS,
    ...alsoNeeds(needed),
    ...(item.kind === "hook" ? [] : OUR_THEME),
    GETTING_STARTED,
  ];
}

function usage(item: DrawnItem | HookItem): Parts {
  const text = usageSnippet(item);
  const paths = copiedFrom(text).map((path) => `\`${path}\``);
  return [
    "## Usage",
    fence("tsx", text),
    ...(paths.length > 0
      ? [`If you copied the source, import from ${words(paths)} instead of \`glowyx-ui\`.`]
      : []),
  ];
}

const examples = (item: WithExamples): Parts => [
  "## Examples",
  ...item.examples.flatMap((key) => [`### ${exampleTitle(key, item)}`, fence("tsx", example(key))]),
];

const snippetsOf = (item: DrawnItem | HookItem): Parts => [
  usageSnippet(item),
  ...item.examples.map(example),
];

const drawn = (item: DrawnItem): Parts => [
  ...installation(item, snippetsOf(item)),
  ...usage(item),
  ...examples(item),
  "## Props",
  ...item.props.flatMap((each) => propsTable(each, itemHref(item))),
  // They speak of "the example above".
  ...notes(item.notes),
  ...accessibility(item.accessibility, item.keyboard),
  ...motion(item.motion),
];

const hook = (item: HookItem): Parts => [
  ...installation(item, snippetsOf(item)),
  ...usage(item),
  "## Reference",
  fence("ts", item.signature),
  ...(Object.keys(item.parameters).length > 0 ? [rowsTable("Parameter", item.parameters)] : []),
  "### What it returns",
  `${code(item.returns.type)}: ${item.returns.description}`,
  ...(item.returns.rows ? [rowsTable("Name", item.returns.rows)] : []),
  ...examples(item),
  ...notes(item.notes),
  ...accessibility(item.accessibility),
  ...motion(item.motion),
];

/** "analytics-dashboard" → "AnalyticsDashboard" */
const pascal = (id: string) =>
  id.replace(/(?:^|-)(\w)/g, (_, first: string) => first.toUpperCase());

const byId = new Map(items.map((item) => [item.id, item]));

/** Links to pieces by their ids, without shared code, which has no page. */
const links = (ids: Parts) =>
  ids.flatMap((id) => {
    const item = byId.get(id);
    return item && hasPage(item) ? [`[${item.title}](${twinUrl(itemHref(item))})`] : [];
  });

/** The files of a template that hold code. */
function blockCode(id: string): string[] {
  const folder = `apps/docs/src/blocks/${id}`;
  return readdirSync(join(repoRoot(), folder))
    .filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name))
    .map((name) => readRepo(`${folder}/${name}`));
}

const changes = (all: BlockItem["makeItYours"]): Parts => [
  "## Make it yours",
  ...all.flatMap(({ text, code, lang }) => [text, ...(code ? [fence(lang ?? "tsx", code)] : [])]),
];

const block = (item: BlockItem): Parts => {
  const name = pascal(item.id);
  const { packages } = neededFor(item.id, blockCode(item.id));
  return [
    "## Installation",
    "The CLI copies the section's files into `components/` and the components they use beside them:",
    fence("bash", add([item.id])),
    COPY_NEEDS,
    ...OUR_THEME,
    `With the package instead of copied components, install it and take the files as they are from ${GITHUB_URL}/tree/main/apps/docs/src/blocks/${item.id}`,
    fence("bash", ["npm install glowyx-ui", ...packages].join(" ")),
    `The code of every file is in ${REGISTRY_URL}/${item.id}.json, under \`files\`.`,
    GETTING_STARTED,
    "## Usage",
    fence(
      "tsx",
      item.usage ??
        `import { ${name} } from "@/components/${item.id}/${item.id}";\n\nexport default function Page() {\n  return (\n    <main>\n      <${name} />\n    </main>\n  );\n}`,
    ),
    "## Built with",
    item.builtWith
      ? list(
          item.builtWith.map(({ region, components }) => `${region}: ${words(links(components))}`),
        )
      : `${words(links((files[item.id] ?? []).map(stem)))}.`,
    ...changes(item.makeItYours),
    ...notes(item.notes),
    ...accessibility(item.accessibility, item.keyboard),
    ...motion(item.motion),
  ];
};

const template = (item: TemplateItem): Parts => [
  "## Start with it",
  ...(isOut(item)
    ? [
        "It is a Next.js app with TypeScript and Tailwind CSS. This puts it into a folder of its own, here `my-site`, and installs what it needs:",
        fence("bash", startCommand(item)),
        `Or download it as a ZIP file, unpack it, and run \`npm install\` in its folder: ${SITE_URL}${zipHref(item)}`,
        "Then `npm run dev` starts it. It needs no key, no account and no server.",
      ]
    : [
        `${notOutYet(item)} From then on, one command makes a project of your own from it. Until then, copy the sections that it is made of into an app:`,
        fence("bash", add([...new Set(item.pages.flatMap(({ sections }) => [...sections]))])),
        COPY_NEEDS,
      ]),
  "## Its pages",
  `Each of them live: ${elsewhere(liveHref(item)) || SITE_URL}${liveHref(item)}`,
  list(
    item.pages.map(
      ({ title, path, does, sections }) =>
        `${title} (\`${path}\`): ${does}${sections.length > 0 ? ` Its sections: ${words(links(sections))}.` : ""}`,
    ),
  ),
  "## Its look",
  `The fonts of ${links([item.look.pairing])[0]}, and these settings of the theme, which stand in \`content/look.ts\`:`,
  fence("json", JSON.stringify(item.look.settings, null, 2)),
  ...changes(item.makeItYours),
  "## Licence",
  `Free for non-commercial use, like all of Glowyx UI: ${sourceUrl("LICENSE")}. Commercial use needs a licence: ${SITE_URL}/docs/pricing/. Its fonts have licences of their own, which their pages name.`,
  ...accessibility(item.accessibility),
  ...motion(item.motion),
];

/** The CSS of a theme, a preset, a mode or a style. What stands over it is for whoever changes it in the repository. */
const themeFile = (item: ThemeItem | StylesItem) =>
  readRepo(sourceOf(item) ?? "").replace(/^\s*\/\*[\s\S]*?\*\/\s*/, "");

/** Classes to use one by one: the CLI copies their file, where a theme's variables go into the app's stylesheet. */
const styles = (item: StylesItem): Parts => {
  const needed = neededFor(item.id, [item.usage, ...item.examples.map(example)]);
  // A preset and a mode are plain CSS already, so an app without Tailwind takes the same file.
  const ready = themeSort(item.id) === "style";
  return [
    "## Installation",
    "### Install the package",
    fence("bash", ["npm install glowyx-ui", ...needed.packages].join(" ")),
    ready
      ? "With Tailwind CSS v4, in the main stylesheet. Tailwind then writes only the classes that the project uses:"
      : "With Tailwind CSS v4, in the main stylesheet:",
    fence(
      "css",
      `@import "tailwindcss";\n@import "glowyx-ui/theme.css";\n@import "glowyx-ui/themes/${item.id}.css";`,
    ),
    ready
      ? "Without Tailwind, in the root layout or entry file. This file has every class, and none with `hover:` or `dark:` before it:"
      : "Without Tailwind, in the root layout or entry file:",
    fence(
      "tsx",
      `import "glowyx-ui/styles.css";\nimport "glowyx-ui/themes/${ready ? "plain/" : ""}${item.id}.css";`,
    ),
    "### Copy the source",
    fence("bash", add([item.id])),
    "The CLI puts the file into the folder `styles` beside `package.json`. Import it in the main stylesheet, after Tailwind:",
    fence("css", `@import "../styles/${item.id}.css";`),
    COPY_NEEDS,
    ...alsoNeeds(needed),
    GETTING_STARTED,
    "## Usage",
    fence("tsx", item.usage),
    ...notes(item.notes),
    ...examples(item),
    ...accessibility(item.accessibility),
    "## Its file",
    fence("css", themeFile(item)),
  ];
};

const theme = (item: ThemeItem): Parts => {
  // The default theme comes with the stylesheets themselves.
  const own = item.id !== "theme";
  const line = `"glowyx-ui/themes/${item.id}.css"`;
  const css = themeFile(item);
  const [, name] = /\.(theme-[\w-]+)\s*\{/.exec(css) ?? [];
  return [
    "## Installation",
    "### Install the package",
    fence("bash", "npm install glowyx-ui"),
    own
      ? "With Tailwind CSS v4, in the main stylesheet:"
      : "It comes with `theme.css` and with `styles.css`, so there is nothing to add. With Tailwind CSS v4, in the main stylesheet:",
    fence(
      "css",
      `@import "tailwindcss";\n@import "glowyx-ui/theme.css";${own ? `\n@import ${line};` : ""}`,
    ),
    "Without Tailwind, in the root layout or entry file:",
    fence("tsx", `import "glowyx-ui/styles.css";${own ? `\nimport ${line};` : ""}`),
    ...(own && name
      ? [
          "Then name it on the `html` element, or on any part of a page that should wear it:",
          fence("html", `<html class="${name}">`),
        ]
      : []),
    "### Copy the source",
    "The CLI writes the variables into the project's stylesheet:",
    fence("bash", add([item.id])),
    ...notes(item.notes),
    "## Its file",
    fence("css", css),
  ];
};

const licences: Readonly<Record<FontItem["font"]["licence"], string>> = {
  "OFL-1.1": "SIL Open Font License 1.1",
  "Apache-2.0": "Apache License 2.0",
  "UFL-1.0": "Ubuntu Font Licence 1.0",
};

const fontsById = new Map(
  items.flatMap((item) => (item.kind === "font" ? [[item.id, item as FontItem] as const] : [])),
);

const font = (item: FontItem): Parts => {
  const { font, about, pairing } = item;
  const uses = fontUses(item, fontsById);
  const them = uses.length > 1 ? "them" : "it";
  return [
    ...(pairing
      ? [
          "## Its fonts",
          list(
            (["heading", "body", "mono", "arabic", "script"] as const).flatMap((job) => {
              const id = pairing[job];
              const name = {
                heading: "Headings",
                body: "Text",
                mono: "Code",
                arabic: "Arabic",
                script: fontsById.get(id ?? "")?.about?.scripts[0],
              }[job];
              return id ? [`${name}: ${links([id])[0]}`] : [];
            }),
          ),
        ]
      : []),
    "## Installation",
    "### With the shadcn CLI",
    `The CLI loads ${them} with \`next/font\` in Next.js and from npm elsewhere, and sets the text in ${them}:`,
    fence("bash", add([item.id])),
    "### In Next.js",
    "In the root layout:",
    fence("tsx", nextSnippet(uses)),
    "In its stylesheet:",
    fence("css", rulesSnippet(uses)),
    "### From npm",
    fence("bash", npmSnippet(uses)),
    "In the main stylesheet:",
    fence("css", cssSnippet(uses)),
    // A pairing's list of fonts is above already.
    ...notes(item.notes?.filter(({ id }) => !pairing || id !== "fonts")),
    ...(about
      ? [
          "## About it",
          list([
            `It suits ${about.suits}.`,
            `Scripts: ${about.scripts.join(", ")}.`,
            font.weights
              ? `Weights: ${font.weights.join(", ")}.`
              : "A variable font, in every weight it has.",
            ...(about.italic ? ["It has italics of its own, which an app loads separately."] : []),
            `It goes with ${words(about.goesWith.map((each) => `${links([each.font])[0]} for ${each.for}`))}.`,
          ]),
        ]
      : []),
    "## Licence",
    `${font.family} is free to use under the ${licences[font.licence]}: ${about?.licenceText ?? font.source}`,
    ...(pairing ? ["The page of each of the other fonts names its licence."] : []),
    ...(about ? [about.copyright] : []),
  ];
};

function partsOf(item: PageItem): Parts {
  if (isDrawn(item)) return drawn(item);
  if (item.kind === "hook") return hook(item);
  if (item.kind === "block") return block(item);
  if (item.kind === "template") return template(item);
  if (item.kind === "font") return font(item);
  return "examples" in item ? styles(item) : theme(item);
}

const textOf = (parts: Parts) => `${parts.join("\n\n")}\n`;

/** The page of a piece as Markdown. */
export function pieceMarkdown(item: PageItem): string {
  const source = sourceOf(item);
  return textOf([
    `# ${item.title}`,
    item.description,
    list([
      `Page: ${SITE_URL}${itemHref(item)}`,
      ...(source ? [`Source: ${sourceUrl(source)}`] : []),
    ]),
    ...partsOf(item),
  ]);
}

/** One line for a piece in a list: its name, which leads to its Markdown, and what it is for. */
function pieceLine(item: PageItem): string {
  const inPackage = isDrawn(item) || item.kind === "hook";
  const isMissing = item.kind === "template" ? !isOut(item) : inPackage && isNew(item.id);
  const missing = isMissing ? " Not in the version on npm yet." : "";
  return `[${item.title}](${twinUrl(itemHref(item))}): ${item.description}${missing}`;
}

/** The page of a folder or a category as Markdown: every piece in it, by category. */
export function listMarkdown(
  { title, description, path }: SitePage,
  pieces: readonly PageItem[],
): string {
  const groups = Object.entries(categories).flatMap(([id, name]) => {
    const own = pieces.filter(({ category }) => category === id);
    return own.length > 0 ? [{ name, lines: list(own.map(pieceLine)) }] : [];
  });
  return textOf([
    `# ${title}`,
    description,
    list([`Page: ${SITE_URL}${path}`, `Setup: ${twinUrl("/docs/getting-started/")}`]),
    // One group says nothing that the title doesn't.
    ...groups.flatMap(({ name, lines }) => (groups.length > 1 ? [`## ${name}`, lines] : [lines])),
  ]);
}

const ICONS = "/docs/icons/";

/** The page of all drawn icons as Markdown: how to import one, and where the names of each category are. */
export function iconsMarkdown({ title, description, path }: SitePage): string {
  const groups = Object.entries(iconGroups).map(
    ([id, { title: name, count }]) => `[${name}](${twinUrl(`${ICONS}${id}/`)}): ${count} icons`,
  );
  return textOf([
    `# ${title}`,
    description,
    list([`Page: ${SITE_URL}${path}`]),
    "Each icon comes in five styles, and each style is a component. The files below name the outline ones. The others have the style's name before the word `Icon`: `CalendarIcon`, `CalendarThinIcon`, `CalendarBoldIcon`, `CalendarSolidIcon`, `CalendarDuotoneIcon`.",
    fence("bash", "npm install glowyx-ui"),
    fence("tsx", 'import { CalendarIcon } from "glowyx-ui/icons/calendar";'),
    "The path is the icon's name in small letters with hyphens. `glowyx-ui/icons` has all of them.",
    "## Categories",
    "Each leads to the names of its icons and what they are for.",
    list(groups),
  ]);
}

/** The page of one category of icons as Markdown: the name of each, and other words for it. */
export function iconCategoryMarkdown(
  { title, description, path }: SitePage,
  drawings: readonly { id: string; tags: readonly string[] }[],
): string {
  return textOf([
    `# ${title}`,
    description,
    list([`Page: ${SITE_URL}${path}`, `How to import one: ${twinUrl(ICONS)}`]),
    list(drawings.map(({ id, tags }) => `${pascal(id)}Icon: ${tags.join(", ")}`)),
  ]);
}

/** The page of helper functions as Markdown: each file with its names, and its source, which says the rest. */
export function helpersMarkdown(
  { title, description, path }: SitePage,
  rows: readonly HelperRow[],
): string {
  const [first] = rows;
  return textOf([
    `# ${title}`,
    description,
    list([`Page: ${SITE_URL}${path}`, `Setup: ${twinUrl("/docs/getting-started/")}`]),
    ...(first
      ? [
          "Import them from the package, or copy the file by its name in the registry:",
          fence("ts", `import { ${first.functions[0]} } from "glowyx-ui";`),
          fence("bash", `npx shadcn@latest add ${REGISTRY_URL}/${first.id}.json`),
        ]
      : []),
    list(
      rows.map(({ id, title, description, functions, source }) => {
        const missing = isNew(id) ? " Not in the version on npm yet." : "";
        return `[${title}](${sourceUrl(source)}) (${code(id)}): ${description} ${functions.map(code).join(", ")}.${missing}`;
      }),
    ),
  ]);
}

/** The page of all CSS variables as Markdown. */
export function variablesMarkdown(
  { title, description, path }: SitePage,
  rows: readonly {
    name: string;
    group: string;
    what: string;
    light: string;
    dark: string | null;
    wireframe: string | null;
  }[],
  groups: Readonly<Record<string, string>>,
): string {
  const tables = Object.entries(groups).flatMap(([id, name]) => {
    const own = rows.filter(({ group }) => group === id);
    if (own.length === 0) return [];
    const cells = own.map(({ name, what, light, dark, wireframe }) => [
      code(name),
      what,
      code(light),
      dark === null ? "as light" : code(dark),
      wireframe === null ? "as light" : code(wireframe),
    ]);
    return [`## ${name}`, table(["Variable", "What it sets", "Light", "Dark", "Wireframe"], cells)];
  });
  return textOf([
    `# ${title}`,
    description,
    list([`Page: ${SITE_URL}${path}`]),
    "Set one on `:root`, or on any element for what is inside it, after the theme's import. For dark mode, set it on `.dark`.",
    ...tables,
  ]);
}

/** llms.txt: what the library is, how to install it, and where each list is. Short, so that it can be read whole. */
export function llmsText(
  pages: readonly SitePage[],
  /** How many pieces a page lists. */
  count: (path: string) => number | undefined,
): string {
  const line = (page: SitePage) => {
    const number = count(page.path);
    const several = number === undefined ? "" : ` (${number})`;
    return `[${page.title}](${twinUrl(page.path)})${several}: ${page.description}`;
  };
  const of = (group: (page: SitePage) => boolean) => list(pages.filter(group).map(line));
  const sections: readonly [title: string, text: string][] = [
    ["Guides", of(({ group }) => group === "guides")],
    ["Everything there is", of(({ group }) => group === "browse")],
    ["Components by category", of(({ path }) => path.startsWith("/docs/categories/"))],
  ];
  return textOf([
    "# Glowyx UI",
    "> React components, charts, animated effects, page sections and whole templates, built on Base UI and Tailwind CSS v4.",
    `The licence is PolyForm Noncommercial 1.0.0. Commercial use, also at work or for a client, needs a paid licence: ${SITE_URL}/docs/pricing/. Versions up to 0.3.0 are under the MIT licence.`,
    `${isReleased() ? "" : "The package isn't on npm yet: until it is, copy the source. "}Install all components with \`npm install glowyx-ui\`, or copy the source of the ones you want. Import from \`glowyx-ui\`; each component also has a path of its own, such as \`glowyx-ui/button\`.`,
    `Every piece is a shadcn registry item too. Add one with \`${add(["button"])}\`. The full list: ${REGISTRY_URL}/registry.json`,
    `With \`"registries": { "@glowyx": "${REGISTRY_URL}/{name}.json" }\` in \`components.json\`, the short form works: \`npx shadcn@latest add @glowyx/button\`. Search by words with \`npx shadcn@latest search @glowyx -q dialog\`.`,
    `The docs are for version ${npmVersion()}. For an older one, the changelog leads to the docs of that time.`,
    "Every page of the docs has a Markdown copy at `index.md`, with all that is needed to install and use the piece: its code, its props, its keys.",
    ...sections.flatMap(([title, text]) => (text ? [`## ${title}`, text] : [])),
    "## Elsewhere",
    list([
      `[Source](${GITHUB_URL}): The repository, with the issues and the roadmap.`,
      `[Changelog](${twinUrl(CHANGELOG)}): What changed in each version.`,
      "[npm](https://www.npmjs.com/package/glowyx-ui): The package.",
    ]),
  ]);
}
