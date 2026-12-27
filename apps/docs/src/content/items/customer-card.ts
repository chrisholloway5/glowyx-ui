import type {
  CustomerCardFactsOwnProps,
  CustomerCardOwnProps,
  CustomerCardSectionOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ofElement = (element: string) => ({
  ...renderNote("div"),
  text: `Also takes any attribute of its ${element}. More on render in`,
});

const cardProps: PropDocs<CustomerCardOwnProps> = {
  name: {
    type: "string",
    description: "Required. Who it is. For somebody unknown, the number or the address.",
  },
  customerId: {
    type: "string",
    description:
      "Tells one customer from the next: what was open, waiting or refused is forgotten. Without it the name tells.",
  },
  src: { type: "string", description: "A picture. Without it the initials show." },
  href: { type: "string", description: "Where the name leads." },
  detail: { type: "ReactNode", description: "Firm, plan and since when, under the name." },
  notice: { type: "ReactNode", description: "A warning on top, such as Payment overdue." },
  tone: {
    type: '"default" | "info" | "success" | "warning" | "error" | "brand"',
    default: '"warning"',
    description: "The tone of the warning, which has an icon of its own.",
  },
  unknown: {
    type: "boolean",
    default: "false",
    description:
      "Says Not in your customers under the name. The children are room for what to do then.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The space and the picture." },
  labels: { type: "Partial<CustomerCardLabels>", description: "The words, for its parts too." },
  locale: {
    type: "Intl.LocalesArgument",
    description: "For the counts. Without it the reader's own.",
  },
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5",
    default: "2",
    description: "The level of the name's heading. Sections are one deeper.",
  },
  children: { type: "ReactNode", description: "Sections, facts and what else belongs to it." },
};

const factsProps: PropDocs<CustomerCardFactsOwnProps> = {
  items: {
    type: "{ label: string; value: ReactNode; copy?: string }[]",
    description: "Required. The facts, no two labels alike. `copy` gives a fact a button.",
  },
};

const sectionProps: PropDocs<CustomerCardSectionOwnProps> = {
  title: { type: "string", description: "Required. The heading, such as Open cases." },
  count: { type: "number", description: "How many there are, beside the heading." },
  status: {
    type: '"ready" | "loading" | "error"',
    default: '"ready"',
    description: "Where its own loading stands. A failed one takes nothing else away.",
  },
  onRetry: {
    type: "() => unknown",
    description:
      "Loads it again. A promise keeps the button busy, and a refusal is said under it. Without it there is no button.",
  },
  href: { type: "string", description: "Where all of it is. Draws View all." },
  emptyText: {
    type: "ReactNode",
    default: '"Nothing yet"',
    description: "What stands there with no children or a count of 0.",
  },
  defaultOpen: { type: "boolean", default: "true", description: "Whether it starts open." },
  open: { type: "boolean", description: "Whether it is open." },
  onOpenChange: { type: "(open: boolean) => void", description: "Called when it is folded." },
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6",
    description: "The level of its heading. Without it, one below the name.",
  },
  children: { type: "ReactNode", description: "What stands in it." },
};

export default {
  kind: "component",
  id: "customer-card",
  title: "Customer Card",
  description: "Who is writing or calling: plan, orders, open cases and notes, beside the chat.",
  category: "data-display",
  keywords: ["customer profile", "caller card", "contact summary", "customer sidebar", "crm card"],
  imports: ["CustomerCard", "CustomerCardFacts", "CustomerCardSection"],
  usage:
    '<CustomerCard name="Ana Ruiz" detail="Nordwind · Team plan since 2023">\n  <CustomerCardSection title="Open cases" count={1}>\n    <a href="/cases/42">Parcel is late</a>\n  </CustomerCardSection>\n</CustomerCard>',
  examples: ["customer-card-basic", "customer-card-loading", "customer-card-narrow"],
  exampleTitles: {
    "customer-card-loading": "Parts that load by themselves",
    "customer-card-narrow": "In a narrow column, and an unknown caller",
  },
  notes: [
    {
      id: "allowed",
      title: "Only what may be seen",
      text: "Names, phone numbers, money and notes are about real people. The app gives the card only what this reader is allowed to see; what is handed to it reaches the browser, shown or not.",
    },
    {
      id: "loading",
      title: "Loading is yours",
      text: "Each section says where it stands with `status`. Set it from your own requests, and give the card a `customerId`, so that a slow answer about the last caller never lands on the next one: forget that request when the id changes.",
    },
  ],
  props: [
    { component: "CustomerCard", rows: cardProps, inherits: ofElement("article") },
    { component: "CustomerCardFacts", rows: factsProps, inherits: ofElement("dl") },
    { component: "CustomerCardSection", rows: sectionProps, inherits: ofElement("section") },
  ],
  variants: { axes: { size: ["sm", "md"], tone: ["warning", "info", "error"] } },
  accessibility:
    "An article named by the customer. Each section is a heading with a button that folds it, and the number stands before the title and is part of the heading, as in 3 Open cases. The warning begins with the word for its tone. A section that fails, and one that is back, are said once. Where what had the focus goes, the focus moves to the section's heading or to the name.",
} as const satisfies Item;
