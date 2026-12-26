import { itemHref } from "../../../apps/docs/src/content/kinds.ts";
import { docsPage, entryImport, HEAD, pageFileOf, route, templateImport } from "./route.ts";
import type { PageWriter } from "./types.ts";

const LIST = "/docs/templates/";

const list: [string, string] = [
  docsPage("templates"),
  route({
    path: LIST,
    imports: [templateImport("TemplatesPage", "templates-page")],
    page: "<TemplatesPage />",
  }),
];

/** Below /templates/ stand the live ones, so whoever cuts such an address short gets to the list of them. */
const above: [string, string] = [
  "app/templates/(pieces)/page.tsx",
  `${HEAD}import { Moved, movedMetadata } from "@/site/moved";

export const metadata = movedMetadata("${LIST}");

export default function Page() {
  return (
    <main id="content" tabIndex={-1} className="mx-auto max-w-7xl px-(--gutter) py-10 outline-none">
      <Moved to="${LIST}" />
    </main>
  );
}
`,
];

/** The list of whole templates, and the page of each. */
export const templatePages: PageWriter = (all) => {
  const templates = all.filter((item) => item.kind === "template");
  if (templates.length === 0) return new Map();
  return new Map([
    list,
    above,
    ...templates.map((item): [string, string] => [
      pageFileOf(item),
      route({
        path: itemHref(item),
        imports: [entryImport(item), templateImport("TemplatePage", "template-page")],
        page: "<TemplatePage item={item} />",
      }),
    ]),
  ]);
};
