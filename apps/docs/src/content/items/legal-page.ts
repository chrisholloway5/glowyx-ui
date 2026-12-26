import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "legal-page",
  title: "Legal Page",
  description: "Terms or a privacy notice with numbered clauses, contents and dates of change.",
  category: "website-templates",
  family: "legal",
  keywords: [
    "terms of use",
    "terms and conditions",
    "privacy policy",
    "privacy notice",
    "contract page",
    "cookie policy",
    "imprint",
  ],
  makeItYours: [
    {
      text: "The texts stand in `legal-page-data.tsx`, and all of them are samples. Have your own checked by a lawyer, then delete the notice that says so.",
    },
    {
      text: "For a privacy notice, copy the data file and pass its lists as props: `<LegalPage title=… parts={privacy} />`. Both pages share one design.",
    },
    {
      text: "The numbers aren't in the data. Move a part, and its number, the contents, the summary and each `ClauseRef` follow. The `id` is the address that people have sent around, so it stays.",
    },
    {
      text: "Take a part out with `removed: true` instead of deleting it: its number stays, and with it those of all parts after it.",
    },
    {
      text: "On the page of an old version, pass a notice that says until when it held, with a link to the one that holds now.",
    },
  ],
  accessibility:
    "Each part has a heading of its own and each clause its number as text, so both are read aloud, found by a search and copied. The contents are a landmark, and mark the part that is on the screen. The page needs a header with a link past it, since the text is long.",
} as const satisfies Item;
