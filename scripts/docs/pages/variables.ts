import { hasPage, itemHref } from "../../../apps/docs/src/content/kinds.ts";
import type {
  VariableGroup,
  VariablePart,
  VariableRow,
} from "../../../apps/docs/src/site/variables/rows.ts";
import { styleWords } from "../../items/variable-words.ts";
import { groupWords, type VariableRow as Row, variableRows } from "../../items/variables.ts";
import { docsPage, HEAD, quote, route, templateImport } from "./route.ts";
import type { PageWriter } from "./types.ts";

const FILE = "generated/variables.ts";

/** Without its dashes, and without the values at the end that are as they were before. */
function short({ name, type, what, light, dark, wireframe, wireframeDark }: Row): VariableRow {
  const others = [dark ?? "", wireframe ?? "", wireframeDark ?? ""];
  while (others.at(-1) === "") others.pop();
  return [name.slice(2), type, what, light, ...others] as unknown as VariableRow;
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const TEXT = /^--(glowyx-text-([\w-]+))-\w+$/;

/** The rows under what they belong to: a text style, a piece, or nothing. */
export function variablesByPart(all: Parameters<PageWriter>[0]): VariableGroup[] {
  const pages = new Map(all.filter(hasPage).map((item) => [item.id, item]));
  const partOf = (row: Row): Omit<VariablePart, "rows"> => {
    const [owner] = row.usedBy;
    const item = owner === undefined ? undefined : pages.get(owner);
    if (item) return { id: item.id, title: item.title, href: itemHref(item) };
    const [, style, name] = (row.group === "text" && TEXT.exec(row.name)) || [];
    if (style && name) return { id: name, title: capital(styleWords(name)), style };
    return { id: "", title: "" };
  };
  const rows = variableRows(all);
  return Object.entries(groupWords()).flatMap(([id, words]) => {
    const parts = new Map<string, Omit<VariablePart, "rows"> & { rows: VariableRow[] }>();
    for (const row of rows.filter(({ group }) => group === id)) {
      const about = partOf(row);
      const part = parts.get(about.id) ?? { ...about, rows: [] };
      part.rows.push(short(row));
      parts.set(about.id, part);
    }
    return parts.size > 0 ? [{ id, ...words, parts: [...parts.values()] }] : [];
  });
}

/** /docs/variables/, the list of components that have some, and a page for each group of variables. */
export const variablePages: PageWriter = (all) => {
  const groups = variablesByPart(all);
  return new Map([
    [
      FILE,
      `${HEAD}import type { VariableGroup } from "../site/variables/rows.ts";\n\nexport const variables: readonly VariableGroup[] = ${JSON.stringify(groups)};\n`,
    ],
    [
      docsPage("variables"),
      route({
        path: "/docs/variables/",
        imports: [templateImport("VariablesPage", "variables-page")],
        page: "<VariablesPage />",
      }),
    ],
    [
      docsPage("variables/components"),
      route({
        path: "/docs/variables/components/",
        imports: [templateImport("ComponentVariablesPage", "variables-page")],
        page: "<ComponentVariablesPage />",
      }),
    ],
    ...groups.map(({ id }): [string, string] => [
      docsPage(`variables/${id}`),
      route({
        path: `/docs/variables/${id}/`,
        imports: [templateImport("VariableGroupPage", "variables-page")],
        page: `<VariableGroupPage group=${quote(id)} />`,
      }),
    ]),
  ]);
};
