import type { CompanyLookupOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<CompanyLookupOwnProps> = {
  load: {
    type: "({ query, cursor, signal }) => Promise<{ items: Company[]; cursor?: string | null }>",
    required: true,
    description: "Asks your register. The query is what was typed or pasted, without changes.",
  },
  value: { type: "Company | null", description: "The chosen company, null for none." },
  defaultValue: { type: "Company | null", description: "The company chosen to begin with." },
  onValueChange: {
    type: "(company: Company | null, details) => void",
    description:
      'details.reason is "choose", "clear" or "by-hand". details.cancel() refuses the change.',
  },
  allowClosed: {
    type: "boolean",
    default: "true",
    description: "Whether a closed company can be chosen, with a warning.",
  },
  byHand: {
    type: "ReactNode | (name: string) => ReactNode",
    description: "Your fields for a company that isn't in the register. Adds a button to them.",
  },
  country: { type: "string", description: "The country that the card leaves out." },
  minLength: { type: "number", default: "2", description: "How many letters it takes to search." },
  delay: {
    type: "number",
    default: "250",
    description: "How long the typing has to pause, in milliseconds. A paste searches at once.",
  },
  name: { type: "string", description: "The name in a form, which gets the company's id." },
  form: { type: "string", description: "The id of a form that isn't around it." },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height of the field.",
  },
  required: { type: "boolean", default: "false", description: "Whether one must be chosen." },
  readOnly: { type: "boolean", default: "false", description: "Whether the choice is fixed." },
  disabled: { type: "boolean", default: "false", description: "Whether it is out of use." },
  placeholder: { type: "string", description: "What shows while nothing is typed." },
  locale: { type: "string", description: "The language of the day. By default the browser's." },
  labels: { type: "Partial<CompanyLookupLabels>", description: "The words, English by default." },
  onError: {
    type: "(error: unknown) => void",
    description: "Called with what load threw. Without it, that goes to the console.",
  },
};

export default {
  kind: "component",
  id: "company-lookup",
  title: "Company Lookup",
  description: "Finds a firm in a register and fills in its legal name, address and state.",
  category: "forms",
  keywords: [
    "business search",
    "company register",
    "vat lookup",
    "supplier search",
    "organisation",
  ],
  imports: ["CompanyLookup", "Field", "FieldLabel"],
  clientUsage: true,
  usage:
    'export function Supplier() {\n  return (\n    <Field>\n      <FieldLabel>Company</FieldLabel>\n      <CompanyLookup\n        name="company"\n        load={async ({ query, signal }) => {\n          const answer = await fetch("/api/companies?" + new URLSearchParams({ query }), { signal });\n          if (!answer.ok) throw new Error("The register could not be reached");\n          return answer.json();\n        }}\n      />\n    </Field>\n  );\n}',
  examples: ["company-lookup-basic", "company-lookup-closed", "company-lookup-by-hand"],
  exampleTitles: {
    "company-lookup-closed": "Closed companies",
    "company-lookup-by-hand": "One that isn't in the register",
  },
  notes: [
    {
      id: "register",
      title: "Your register",
      text: "The picker knows no register and checks no number. People paste numbers with blanks, dots or a country in front: the text reaches `load` as it is, so tidy it there.",
    },
    {
      id: "form",
      title: "In a form",
      text: "A form gets the id of the company. Fields of your own from `byHand` post themselves, and the id is empty then.",
    },
    {
      id: "clear",
      title: "Taking it away",
      text: "Change, empty the field and leave it: then there is no company, with the reason `clear`. Half a word that is left gives the name back.",
    },
  ],
  props: [
    {
      component: "CompanyLookup",
      rows,
      inherits: {
        text: "Every other prop goes to the input; className styles the root. More on the input in",
        label: "Base UI Combobox",
        href: baseUi("combobox"),
      },
    },
  ],
  variants: {
    axes: { size: ["sm", "md", "lg"], state: ["field", "active", "closed"] },
    except: [
      {
        when: { state: ["active", "closed"], size: ["sm", "lg"] },
        why: "The card is the same at every size.",
      },
    ],
  },
  keyboard: [
    { keys: "Typing or pasting", action: "Searches. A pasted text searches at once." },
    { keys: "Arrow Down or Arrow Up", action: "Moves between the companies." },
    { keys: "Enter", action: "Chooses. The focus goes to Change on the card." },
    { keys: "Escape", action: "After Change, gives back the company that was there." },
  ],
  accessibility:
    "A combobox with a list. An option reads name, legal form, town, number and state. The card is a group named by the company. Closed and closing are words, not colour alone. Give the field a FieldLabel or an aria-label.",
  motion: "The list fades in as every popup does; with reduced motion it appears at once.",
} as const satisfies Item;
