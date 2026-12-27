import { existsSync } from "node:fs";
import { join } from "node:path";
import { functionsOf, isHelper } from "../../../apps/docs/src/content/helpers.ts";
import type { Item } from "../../../apps/docs/src/content/item.ts";
import type { HelperRow } from "../../../apps/docs/src/site/helpers/rows.ts";
import { docsPage, HEAD, route, templateImport } from "./route.ts";
import type { PageWriter } from "./types.ts";

const REPO = join(import.meta.dirname, "..", "..", "..");

/** Where shared code may stand. Only the file system knows which of them a file is in. */
const places = ["lib", "hooks", "components/ui", "components"].flatMap((folder) =>
  [".ts", ".tsx"].map((ending) => [`packages/ui/src/${folder}/`, ending] as const),
);

const sourceOf = (id: string) =>
  places
    .map(([folder, ending]) => `${folder}${id}${ending}`)
    .find((file) => existsSync(join(REPO, file)));

/** Every file of helper functions, by title. */
export const helperRows = (all: readonly Item[]): readonly HelperRow[] =>
  all
    .filter(isHelper)
    .map((item) => {
      const { id, title, description } = item;
      const source = sourceOf(id) ?? "packages/ui/src/lib";
      return { id, title, description, functions: functionsOf(item), source };
    })
    .sort((one, other) => one.title.localeCompare(other.title, "en"));

/** The page of helper functions, and what stands on it. */
export const helperPages: PageWriter = (all) => {
  const rows = helperRows(all);
  if (rows.length === 0) return new Map();
  return new Map([
    [
      "generated/helpers.ts",
      `${HEAD}import type { HelperRow } from "../site/helpers/rows.ts";\n\nexport const helpers: readonly HelperRow[] = ${JSON.stringify(rows)};\n`,
    ],
    [
      docsPage("helpers"),
      route({
        path: "/docs/helpers/",
        imports: [templateImport("HelpersPage", "helpers-page")],
        page: "<HelpersPage />",
      }),
    ],
  ]);
};
