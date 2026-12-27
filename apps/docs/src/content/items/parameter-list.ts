import type {
  ParameterGroupOwnProps,
  ParameterLabels,
  ParameterListItem,
  ParameterListOwnProps,
  ParameterOwnProps,
  ParameterTypeOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const facts = {
  name: {
    type: "string",
    required: true,
    description: "As people write it in code, such as size or X-Request-Id.",
  },
  type: {
    type: "string",
    description: 'As TypeScript writes it: \'"sm" | "md"\'. A union over 80 characters is folded.',
  },
  required: {
    type: "boolean",
    default: "false",
    description: "Whether it can't be left out. The word stands beside the name.",
  },
  default: {
    type: "string | number | boolean | null",
    description:
      'What counts when it is left out, as code. An empty text is shown as "", and undefined not at all.',
  },
  description: { type: "ReactNode", description: "What it is for. May hold code and links." },
  deprecated: {
    type: "ReactNode",
    description: "`true`, or the reason and what to use instead, which then stands first.",
  },
  since: { type: "string", description: "The version that brought it." },
  example: { type: "string", description: "A value that somebody could write, as code." },
} as const;

const typeLinks = {
  type: "Record<string, string>",
  description: 'Where the names of types lead: { Money: "/docs/money" }.',
} as const;

const listRows: PropDocs<ParameterListOwnProps> = {
  items: {
    type: "readonly ParameterListItem[]",
    description: "The parameters as data, in place of Parameters. With none, nothing is drawn.",
  },
  layout: {
    type: '"columns" | "stacked"',
    default: '"columns"',
    description:
      "Name, type and description beside each other, and below each other in a list narrower than 40rem. Or always the description below.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The text and the room of a row." },
  sort: {
    type: '"given" | "required-first" | "by-name"',
    default: '"given"',
    description: "The order of the items, and of the fields in them.",
  },
  idPrefix: {
    type: "string",
    description:
      "Gives each of the items an address of its own, and a link to it: button makes #button-size.",
  },
  openDepth: {
    type: "number",
    default: "0",
    description: "How many levels of fields are open at first.",
  },
  typeLinks,
  labels: { type: "Partial<ParameterLabels>", description: "The words of the items." },
};

const itemRows: PropDocs<ParameterListItem> = {
  ...facts,
  id: {
    type: "string",
    description: "Its address on the page, in place of the one made from idPrefix and its name.",
  },
  fields: {
    type: "readonly ParameterListItem[]",
    description: "What stands in it, such as the fields of an object. They open below it.",
  },
};

const parameterRows: PropDocs<ParameterOwnProps> = {
  ...facts,
  id: { type: "string", description: "Its address on the page. With one it has a link to itself." },
  parent: {
    type: "string",
    description: "What it is a field of, written before its name: address.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether the fields in it are open at first.",
  },
  typeLinks,
  labels: { type: "Partial<ParameterLabels>", description: "Its words." },
  children: { type: "ReactNode", description: "The Parameters that stand in it." },
};

const groupRows: PropDocs<ParameterGroupOwnProps> = {
  title: { type: "ReactNode", required: true, description: "What they have in common: Query." },
  description: { type: "ReactNode", description: "A sentence about all of them." },
  headingLevel: { type: "2 | 3 | 4 | 5 | 6", default: "3", description: "The level of the title." },
  children: { type: "ReactNode", description: "A ParameterList." },
};

const typeRows: PropDocs<ParameterTypeOwnProps> = {
  children: { type: "string", required: true, description: "The type, as TypeScript writes it." },
  links: typeLinks,
  limit: {
    type: "number",
    default: "80",
    description: "A union that is longer than so many characters is folded after them.",
  },
  moreLabel: {
    type: "(count: number) => string",
    default: '"12 more values"',
    description: "What opens the rest.",
  },
};

const labelRows: PropDocs<ParameterLabels> = {
  required: { type: "string", default: '"Required"', description: "Beside the name." },
  deprecated: { type: "string", default: '"Deprecated"', description: "Beside the name." },
  type: { type: "string", default: '"Type"', description: "Before a type, for screen readers." },
  default: { type: "string", default: '"Default"', description: "Before the default." },
  example: { type: "string", default: '"Example"', description: "Before an example." },
  since: {
    type: "(version: string) => string",
    default: '"Since 2.1"',
    description: "Beside the name.",
  },
  fields: {
    type: "(count: number, name: string) => string",
    default: '"3 fields of address"',
    description: "What opens the fields.",
  },
  more: {
    type: "(count: number) => string",
    default: '"12 more values"',
    description: "What opens the rest of a long type.",
  },
  link: {
    type: "(name: string) => string",
    default: '"Link to size"',
    description: "The name of the link to its address.",
  },
};

export default {
  kind: "component",
  id: "parameter-list",
  title: "Parameter List",
  description: "Documents props, settings or an API's fields with type, default and meaning.",
  category: "data-display",
  keywords: [
    "props table",
    "api reference",
    "api documentation",
    "arguments",
    "options",
    "schema",
    "environment variables",
    "response fields",
  ],
  imports: ["ParameterList"],
  usage:
    '<ParameterList\n  idPrefix="button"\n  items={[\n    { name: "size", type: \'"sm" | "md"\', default: \'"md"\', description: "The height." },\n    { name: "onSend", type: "() => Promise<void>", required: true },\n  ]}\n/>',
  examples: [
    "parameter-list-props",
    "parameter-list-fields",
    "parameter-list-groups",
    "parameter-list-elements",
  ],
  exampleTitles: {
    "parameter-list-props": "The props of a component",
    "parameter-list-fields": "An answer with fields in fields",
    "parameter-list-groups": "Under headings",
    "parameter-list-elements": "As elements",
  },
  notes: [
    {
      id: "addresses",
      title: "Addresses",
      text: "With `idPrefix` each parameter has an address of its own, `#button-size`, and one in another `#order-address.city`. The link to it shows when the mouse or the focus is on the row. When an address leads into something closed, today's browsers open it by themselves. An older one stays where it is then: for that, set `openDepth`.",
    },
    {
      id: "defaults",
      title: "Defaults",
      text: 'A default is shown as you write it, so put the quotes in when you document code: `default=\'"md"\'`. For the settings of a server or the fields of an API, leave them out. Only an empty text is always shown as `""`, since nobody would see it otherwise.',
    },
    {
      id: "schema",
      title: "From a schema",
      text: "Make the items out of what you have, such as an OpenAPI file, on your server or while the site is built. The list is drawn there too, and sends no script to the browser.",
      code: 'const items = Object.entries(schema.properties).map(([name, field]) => ({\n  name,\n  type: field.enum ? field.enum.map((one) => JSON.stringify(one)).join(" | ") : field.type,\n  required: schema.required?.includes(name),\n  default: field.default,\n  description: field.description,\n}));',
    },
  ],
  props: [
    {
      component: "ParameterList",
      rows: listRows,
      inherits: { ...renderNote("div"), text: "Also takes any dl attribute. More on render in" },
    },
    { component: "ParameterListItem", rows: itemRows },
    { component: "Parameter", rows: parameterRows, inherits: renderNote("div") },
    { component: "ParameterGroup", rows: groupRows, inherits: renderNote("div") },
    { component: "ParameterType", rows: typeRows, inherits: renderNote("div") },
    { component: "ParameterLabels", rows: labelRows },
  ],
  variants: {
    axes: {
      layout: ["columns", "stacked"],
      size: ["sm", "md"],
      state: ["plain", "required", "deprecated", "nested"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "To the next link, or to the next line that opens something." },
    { keys: "Enter, Space", action: "On such a line: opens or closes it." },
  ],
  accessibility:
    "A list of terms: the name is the term, and its type, default and meaning belong to it. A screen reader hears “Type” before a type, which others tell by its colours. Required and deprecated are words and not only colours. What opens says what is in it, “3 fields of address”, and the browser itself tells whether it is open. The link of a row is called “Link to size”.",
  motion: "The arrow of what opens turns. With reduced motion it is simply turned.",
  size: {
    limit: 3700,
    why: "Names, types, defaults, limits, choices and examples of a parameter are drawn here, with the parameters inside it at any depth.",
  },
  variables: [
    {
      name: "--glowyx-parameter-list-gap",
      default: "0.75rem",
      description: "The room above and below each parameter.",
      part: "parameter",
    },
    {
      name: "--glowyx-parameter-list-indent",
      default: "1rem",
      description: "How far the fields in a parameter stand in.",
      part: "parameter-inner",
    },
  ],
} as const satisfies Item;
