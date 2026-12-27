import type { ClauseOwnProps, ClauseRefOwnProps, ClausesOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const clauses: PropDocs<ClausesOwnProps> = {
  scheme: {
    type: '"legal" | "decimal" | "articles" | (path: readonly number[], inFull: boolean) => string',
    default: '"legal"',
    description:
      "How the numbers are written. legal: 1, 1.1, (a), (i). decimal: 1, 1.1, 1.1.1. articles: Article 1, 1., (a). Or a function of your own.",
  },
  start: { type: "number", default: "1", description: "The number of the first clause." },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The level of the titles of the first clauses. Those inside them are one below.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The size of the text, and the space between the clauses.",
  },
  anchors: {
    type: "boolean",
    default: "true",
    description:
      "Makes the number of each clause that has an id a link to it, for an address to send to somebody.",
  },
  removedLabel: {
    type: "string",
    default: '"Removed"',
    description: "What stands in the place of a clause that was taken out.",
  },
  articleLabel: {
    type: "string",
    default: '"Article"',
    description: "The word before the number, with articles.",
  },
};

const clause: PropDocs<ClauseOwnProps> = {
  title: {
    type: "ReactNode",
    description: "A few words that say what it is about. They are a heading.",
  },
  id: {
    type: "string",
    description:
      "Its address on the page, by which a ClauseRef finds it. Keep it when the number changes, so that old links go on working.",
  },
  value: {
    type: "number",
    description: "Its number, where it isn't the next one. Those after it go on from there.",
  },
  removed: {
    type: "boolean",
    default: "false",
    description:
      "Says that it was taken out, and keeps its number, so that all others keep theirs. Its text isn't drawn.",
  },
};

const reference: PropDocs<ClauseRefOwnProps> = {
  to: { type: "string", required: true, description: "The id of the clause." },
  children: {
    type: "ReactNode | (number: string) => ReactNode",
    description:
      "The words before the number, which belong to the link. Or a function that gets the number, for a language that puts it elsewhere. Without it the number stands alone.",
  },
};

export default {
  kind: "component",
  id: "numbered-clauses",
  title: "Numbered Clauses",
  description: "Terms and contracts with numbers like 2.1(a), and references that keep up.",
  category: "typography",
  keywords: ["terms", "contract", "legal text", "outline numbering", "cross reference", "statute"],
  imports: ["Clause", "ClauseRef", "Clauses"],
  usage:
    '<Clauses>\n  <Clause title="Payment" id="payment">\n    <Clause>We send a bill each month.</Clause>\n    <Clause id="late">After thirty days we remind you.</Clause>\n  </Clause>\n  <Clause title="Ending">\n    We may end this after the reminder in <ClauseRef to="late">clause</ClauseRef>.\n  </Clause>\n</Clauses>',
  examples: [
    "numbered-clauses-basic",
    "numbered-clauses-removed",
    "numbered-clauses-articles",
    "numbered-clauses-scheme",
  ],
  exampleTitles: {
    "numbered-clauses-removed": "A clause that was taken out",
    "numbered-clauses-articles": "Articles",
    "numbered-clauses-scheme": "Numbers of your own",
  },
  notes: [
    {
      id: "real-numbers",
      title: "Numbers that can be quoted",
      text: "The numbers are text in the page, on the server too: they are found by a search, come along when somebody copies the words, and are read aloud. Numbers that CSS writes can do none of that. They are worked out from what stands in what, so a new clause moves those after it, and every `ClauseRef` with them, also one that stands before the clause it names. For that, write the clauses themselves into `Clauses`: one that a client component of your own draws is numbered too, but a reference further up learns of it only once the page is awake.",
    },
    {
      id: "ids",
      title: "Addresses that stay",
      text: "Give each clause that people may quote an `id` made of words, such as `refunds`, and never of its number. The number is then a link to the clause. When the text changes, keep the ids: old links go on leading to the same thing, whatever its number is now.",
    },
    {
      id: "taken-out",
      title: "When a clause goes",
      text: "People quote terms by number for years. So don't delete a clause: set `removed`, and its number stays, and those of all others. `value` gives a clause a number of your own, and the next ones go on from it.",
    },
    {
      id: "words-of-your-own",
      title: "Other ways to count",
      text: "A function for `scheme` gets the place of a clause from the outside in: `[4, 2]` is the second part of the fourth. Its second argument is `true` in a reference, where the number has to name the clause without what stands around it. A function can't come from a server component, so the file that writes it begins with `use client`.",
    },
  ],
  props: [
    { component: "Clauses", rows: clauses, inherits: renderNote("ol") },
    {
      component: "Clause",
      rows: clause,
      inherits: {
        ...renderNote("ol"),
        text: "Also takes any attribute of a list item. More on render in",
      },
    },
    {
      component: "ClauseRef",
      rows: reference,
      inherits: {
        text: "Every other prop goes to our Link.",
        label: "Link",
        href: "/docs/components/link/",
      },
    },
  ],
  variables: [
    {
      name: "--glowyx-numbered-clauses-column",
      default: "3.25rem",
      description:
        "The width of the column with the numbers of the first two levels. A phone and the size sm take a part of it: 77 % and 85 %, and both together 70 %.",
      part: "clauses",
    },
    {
      name: "--glowyx-numbered-clauses-inner",
      default: "2rem",
      description: "The same for the levels below.",
      part: "clause-text",
    },
  ],
  size: {
    limit: 3400,
    why: "It works out each number twice, from the children for the server and from the page once there is one, so that a reference to a later clause is right in the first HTML. And it has a second layout for paper, where a grid lets a title stand alone at the foot of a page.",
  },
  variants: { axes: { scheme: ["legal", "decimal", "articles"], size: ["sm", "md"] } },
  accessibility:
    "The clauses are lists in lists, and their titles are headings, from `headingLevel` down. The browser's own numbers are off, so each number is read once, before its clause. The number of a clause with an `id` is a link, and a stop for the Tab key: in a long text give ids to the clauses that people quote, or set `anchors` to `false`. Write what a `ClauseRef` is about into the sentence around it, or into the link.",
} as const satisfies Item;
