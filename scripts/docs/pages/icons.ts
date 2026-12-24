import { iconGroups } from "../../../apps/docs/src/lists/groups.ts";
import { iconFacts } from "../icons.ts";
import { HEAD } from "./route.ts";
import type { PageWriter } from "./types.ts";

/** The names of all drawn icons. Their tags and shapes are fetched, and app/docs/icons has the routes. */
export const iconPages: PageWriter = () => {
  const facts = iconFacts();
  const groups = Object.keys(iconGroups).map((category) => {
    const rows = facts
      .filter((one) => one.category === category)
      .map(({ id, title, mirror }) => JSON.stringify([id, title, ...(mirror ? [1] : [])]));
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
