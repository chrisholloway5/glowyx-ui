import type { InstitutionPickerOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<InstitutionPickerOwnProps> = {
  load: {
    type: "({ query, cursor, signal }) => Promise<{ items: Institution[]; cursor?: string | null }>",
    description: "Asks your server. Without it, the given institutions are searched here.",
  },
  institutions: {
    type: "readonly Institution[]",
    description: "A list given whole, searched by name, short name and town.",
  },
  getHref: {
    type: "(institution) => string | undefined",
    description:
      "Its own sign-in, which choosing goes to. An address that runs a script is left out. With load, a remembered one comes with its id and name alone.",
  },
  onValueChange: {
    type: "(institution) => void",
    description: "Called with the one that was chosen.",
  },
  rememberKey: {
    type: "string",
    description: "Remembers the ids and names of those chosen on this device, under this key.",
  },
  rememberMax: { type: "number", default: "3", description: "How many are remembered." },
  notListed: { type: "ReactNode", description: "What is shown when nothing is found." },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "The height of the field." },
  disabled: { type: "boolean", default: "false", description: "Whether it is out of use." },
  placeholder: { type: "string", description: "What shows while nothing is typed." },
  delay: {
    type: "number",
    description: "The pause before load is asked, in milliseconds: 250, and 0 for a given list.",
  },
  onError: {
    type: "(error: unknown) => void",
    description: "Called with what load threw. Without it, that goes to the console.",
  },
  labels: {
    type: "Partial<InstitutionPickerLabels>",
    description: "The words, English by default.",
  },
};

export default {
  kind: "component",
  id: "institution-picker",
  title: "Institution Picker",
  description: "Finds a school, clinic or firm among thousands and goes on to its sign-in.",
  category: "forms",
  keywords: ["school picker", "university login", "organisation finder", "sso discovery"],
  imports: ["InstitutionPicker", "Field", "FieldLabel"],
  clientUsage: true,
  usage:
    'export function SignIn() {\n  return (\n    <Field>\n      <FieldLabel>Your school</FieldLabel>\n      <InstitutionPicker\n        institutions={[{ id: "north", name: "Northfield College", town: "Leeds" }]}\n        getHref={(institution) => "/sign-in/" + institution.id}\n        rememberKey="school"\n      />\n    </Field>\n  );\n}',
  examples: [
    "institution-picker-basic",
    "institution-picker-remembered",
    "institution-picker-not-listed",
  ],
  exampleTitles: {
    "institution-picker-remembered": "Remembered on this device",
    "institution-picker-not-listed": "One that isn't there",
  },
  notes: [
    {
      id: "sign-in",
      title: "No sign-in of its own",
      text: "It only leads on. The page behind `getHref` signs people in. Choosing an option in the list goes there at once; the remembered ones are real links.",
    },
    {
      id: "privacy",
      title: "What is kept",
      text: "Only with `rememberKey`, and only ids and names, in the browser of this device. A button next to each forgets it.",
    },
  ],
  props: [
    {
      component: "InstitutionPicker",
      rows,
      inherits: {
        text: "Every other prop goes to the input; className styles the root. More on the input in",
        label: "Base UI Combobox",
        href: baseUi("combobox"),
      },
    },
  ],
  variants: { axes: { size: ["sm", "md", "lg"] } },
  keyboard: [
    { keys: "Typing", action: "Searches by name, short name and town." },
    { keys: "Arrow Down or Arrow Up", action: "Moves between the options." },
    { keys: "Enter", action: "Chooses and goes on." },
    { keys: "Tab", action: "Goes on to the remembered ones and their buttons." },
  ],
  accessibility:
    "A combobox with a list. An option reads name, short name, town and country. The remembered ones are a list of links, each with a button that forgets it, and the focus moves on when one goes. That the page is changing is a status. Give the field a FieldLabel or an aria-label.",
  motion: "The list fades in as every popup does; with reduced motion it appears at once.",
} as const satisfies Item;
