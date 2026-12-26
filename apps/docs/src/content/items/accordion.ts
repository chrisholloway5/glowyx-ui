import type {
  AccordionContentProps,
  AccordionItemProps,
  AccordionProps,
  AccordionTriggerProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { panelClassNameRow } from "../shared/panels.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const accordionProps = {
  value: {
    type: "string[]",
    description:
      "The values of the open sections. Use with onValueChange to control the accordion. Both keep the type of your values, such as a union of strings.",
  },
  defaultValue: {
    type: "string[]",
    description: "The values of the sections that start open, when you do not control it.",
  },
  onValueChange: {
    type: "(value: string[], details) => void",
    description: "Called with the values of the open sections when one opens or closes.",
  },
  multiple: {
    type: "boolean",
    default: "false",
    description: "Lets several sections be open at once. By default opening one closes the others.",
  },
  hiddenUntilFound: {
    type: "boolean",
    default: "true",
    description:
      "Keeps closed panels in the page, hidden until found, so find in page and search engines reach their text. Set false to leave closed panels out.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Dims every section and keeps them from opening or closing.",
  },
} satisfies Partial<PropDocs<AccordionProps>>;

const accordionItemProps = {
  value: {
    type: "string",
    description: "Names the section. Appears in the accordion's value while the section is open.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Dims the section and keeps it from opening or closing.",
  },
} satisfies Partial<PropDocs<AccordionItemProps>>;

const accordionTriggerProps = {
  className: {
    type: "string | (state) => string",
    description:
      "Classes for the button. Its focus ring is an outline on ::before: change it with focus-visible:before:outline-*, such as focus-visible:before:outline-red-600. The usual focus-visible:ring-* adds a second ring.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description:
      "The level of the heading that holds the trigger. Choose the one that fits your page.",
  },
} satisfies Partial<PropDocs<AccordionTriggerProps>>;

const accordionContentProps = {
  className: panelClassNameRow,
} satisfies Partial<PropDocs<AccordionContentProps>>;

export default {
  kind: "component",
  id: "accordion",
  title: "Accordion",
  description: "A stack of sections that each open to show more.",
  category: "navigation",
  keywords: ["faq", "expansion panel", "disclosure group", "collapse", "questions and answers"],
  imports: ["Accordion", "AccordionContent", "AccordionItem", "AccordionTrigger"],
  usage:
    'export function Faq() {\n  return (\n    <Accordion>\n      <AccordionItem value="free">\n        <AccordionTrigger>Is there a free plan?</AccordionTrigger>\n        <AccordionContent>The free plan covers one project.</AccordionContent>\n      </AccordionItem>\n      <AccordionItem value="cancel">\n        <AccordionTrigger>Can I cancel at any time?</AccordionTrigger>\n        <AccordionContent>You keep access until the end of the billing period.</AccordionContent>\n      </AccordionItem>\n    </Accordion>\n  );\n}',
  picture: { press: "Is there a free plan?" },
  examples: ["accordion-basic", "accordion-multiple"],
  props: [
    {
      component: "Accordion",
      rows: accordionProps,
      inherits: everyPropOf("accordion", "Base UI Accordion"),
    },
    { component: "AccordionItem", rows: accordionItemProps },
    { component: "AccordionTrigger", rows: accordionTriggerProps },
    { component: "AccordionContent", rows: accordionContentProps },
  ],
  variants: { axes: { open: ["closed", "one open", "all open"], state: ["default", "disabled"] } },
  keyboard: [
    { keys: "Enter or Space", action: "Opens or closes the focused section." },
    { keys: "Tab", action: "Moves to the next trigger, or into an open section." },
  ],
  accessibility:
    "Each trigger is a button inside a heading, level 3 unless you set headingLevel to fit your page. An open panel is a region named by its trigger. Closed panels stay in the page, hidden until found, so the browser's find in page and search engines reach their text; pass hiddenUntilFound={false} to leave them out. Form fields in a closed section are still sent with their form. If the first invalid field is in one, the section opens and the field takes the focus. Leave at least 8px free at each side of the accordion, also in a box that scrolls: a trigger's focus ring reaches that far past its text.",
  motion:
    "A section opens and closes over 150 ms, and its arrow turns; with reduced motion both happen at once.",
  variables: [
    {
      name: "--glowyx-accordion-pad",
      default: "1rem",
      description: "The space above and below in a section.",
      part: ["accordion-trigger", "accordion-body"],
    },
    {
      name: "--glowyx-accordion-gap",
      default: "revert-layer",
      description: "Between the sections; by itself they touch.",
    },
    {
      name: "--glowyx-accordion-line",
      default: "var(--glowyx-line, 1px)",
      description: "The line between the sections.",
      part: "accordion-item",
    },
  ],
} as const satisfies Item;
