import { iconFacts, listOf } from "../icons.ts";
import { HEAD } from "./route.ts";
import type { PageWriter } from "./types.ts";

/**
 * The names of all drawn icons, for the files that make the pages. A browser gets those of its page,
 * and fetches the others with their tags and shapes. app/docs/icons has the routes.
 */
export const iconPages: PageWriter = () => {
  const groups = listOf(iconFacts()).map(([category, names]) => {
    const rows = names.map((name) => JSON.stringify(name));
    return `  [${JSON.stringify(category)}, [\n    ${rows.join(",\n    ")},\n  ]],\n`;
  });
  return new Map([
    [
      "generated/icons.ts",
      `${HEAD}import type { IconList } from "../site/icons/rows";

export const icons: IconList = [\n${groups.join("")}];
`,
    ],
  ]);
};
