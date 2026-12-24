import type { FontItem } from "../../../apps/docs/src/content/item.ts";
import { itemHref } from "../../../apps/docs/src/content/kinds.ts";
import type { FontFileFacts } from "../../../apps/docs/src/site/fonts/facts.ts";
import { type FontFiles, readFontFiles } from "../assets/fonts.ts";
import { docsPage, entryImport, HEAD, pageFileOf, quote, route, templateImport } from "./route.ts";
import type { PageWriter } from "./types.ts";

const pageOf = (item: FontItem): [string, string] => {
  const name = item.pairing ? "PairingPage" : "FontPage";
  return [
    pageFileOf(item),
    route({
      path: itemHref(item),
      imports: [entryImport(item), templateImport(name, "font-page")],
      page: `<${name} item={item} />`,
    }),
  ];
};

const sum = (sizes: Readonly<Record<string, number>>) =>
  Object.values(sizes).reduce((all, size) => all + size, 0);

const factsOf = ({ version, files, axes, italic, own, signs }: FontFiles): FontFileFacts => ({
  version,
  files: Object.keys(files).length,
  bytes: sum(files),
  ...(axes && { axesBytes: sum(axes) }),
  ...(italic && { italicBytes: sum(italic) }),
  ...(own && { ownBytes: own }),
  signs,
});

/** What the pages say of a font's files, from scripts/docs/font-files.json. */
function listOf(fonts: readonly FontItem[]): string {
  const known = readFontFiles();
  const rows = fonts.flatMap(({ id, font, pairing }) => {
    const row = known[font.dependency];
    return row && !pairing ? [`  ${quote(id)}: ${JSON.stringify(factsOf(row))},`] : [];
  });
  return `${HEAD}import type { FontFileFacts } from "../site/fonts/facts";

export const fontFiles: Readonly<Record<string, FontFileFacts>> = {
${rows.join("\n")}
};
`;
}

/** The gallery of fonts and pairings, the page of each, and what they say of the files. */
export const fontPages: PageWriter = (all) => {
  const fonts = all.filter((item) => item.kind === "font");
  const list: [string, string] = ["generated/font-files.ts", listOf(fonts)];
  if (fonts.length === 0) return new Map([list]);
  const gallery = route({
    path: "/docs/fonts/",
    imports: [templateImport("FontsPage", "fonts-page")],
    page: "<FontsPage />",
  });
  return new Map([list, [docsPage("fonts"), gallery], ...fonts.map(pageOf)]);
};
