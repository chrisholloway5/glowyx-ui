import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "merge-duplicates",
  title: "Merge Duplicates",
  description: "Two records of the same person or thing side by side, to keep the best of both.",
  category: "app-templates",
  family: "work-queues",
  keywords: ["deduplicate", "merge records", "duplicates", "data cleanup", "crm", "merge contacts"],
  makeItYours: [
    {
      text: "Pass `pairs`, `fields` and `actions`. It finds no doubles itself. `merge` gets the pair, the record that stays and the values to keep; `notSame` remembers that they differ; `undo` takes either back. Each may answer `{ ok: false, message }`.",
      code: `const actions = {
  merge: ({ pair, keep, values }) => post(\`/api/doubles/\${pair}/merge\`, { keep, values }),
  notSame: (pair) => post(\`/api/doubles/\${pair}/apart\`),
  undo: (pair) => post(\`/api/doubles/\${pair}/undo\`),
};`,
    },
    {
      text: "There is no second question, so keep what `undo` needs until the next merge at least. The oldest record stays; make the others lead to it on your server.",
    },
    {
      text: "A field with `many` keeps all values unless somebody unticks one. `edit` lets the chosen text be mended, and `render` draws a value of your own kind.",
    },
    {
      text: "When a pair changes or is settled by somebody else, pass your new `pairs`. The page says so, and the choice begins anew.",
    },
  ],
  accessibility:
    "Each field is a group of radio buttons or check boxes named by the record. After a merge the focus goes to the next pair's title, and how many are left is said. Differences are underlined and said.",
  motion: "None.",
} as const satisfies Item;
