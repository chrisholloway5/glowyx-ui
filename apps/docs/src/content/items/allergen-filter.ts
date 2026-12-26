import type {
  Allergen,
  AllergenChoice,
  AllergenFacts,
  AllergenFilterOwnProps,
  AllergenKeyOwnProps,
  AllergenMarksOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const facts: PropDocs<AllergenFacts> = {
  contains: {
    type: "readonly string[] | null",
    description:
      "The ids of what is in it, and [] for none of them. Leave it out where nobody has said.",
  },
  traces: {
    type: "readonly string[] | null",
    description:
      "The ids of what may be in it in traces. A dish that names none is taken to have none.",
  },
  suits: {
    type: "readonly string[] | null",
    description:
      "The ids of the diets that it suits, and [] for none of them. Leave it out where nobody has said.",
  },
};

const filter: PropDocs<AllergenFilterOwnProps> = {
  allergens: {
    type: "readonly Allergen[]",
    default: "euAllergens",
    description:
      "What can be left out: the fourteen that food is labelled with in the EU and the UK.",
  },
  diets: {
    type: "readonly AllergenDiet[]",
    default: "[]",
    description: "The diets that a dish can suit, such as vegan.",
  },
  value: { type: "AllergenChoice", description: "What is chosen, when you control it." },
  defaultValue: {
    type: "AllergenChoice",
    default: "{ without: [], diets: [] }",
    description: "What is chosen at the start.",
  },
  onValueChange: {
    type: "(value: AllergenChoice) => void",
    description: "Runs with each choice, and with one that storageKey has brought back.",
  },
  mode: {
    type: '"mark" | "hide"',
    default: '"mark"',
    description:
      "What your page does with the dishes that don't fit. With hide, the line below says how many are hidden.",
  },
  view: {
    type: '"chips" | "list"',
    default: '"chips"',
    description: "Chips, or checkboxes with their words in columns.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Chips of 28, 32 or 40px, and rows to match.",
  },
  count: {
    type: "{ all: number; fit: number; unknown?: number }",
    description:
      "How many dishes there are and fit, as allergenCount gives it. Without it no line says so.",
  },
  storageKey: {
    type: "string",
    description:
      "Keeps the choice under this name in the visitor's own browser, and nowhere else. Not together with value.",
  },
  disabled: { type: "boolean", default: "false", description: "Nothing can be chosen." },
  labels: {
    type: "Partial<AllergenFilterLabels>",
    description:
      "The words, for another language: allergens, diets, clear and kept are text, and result is a function that gets the counts.",
  },
  children: {
    type: "ReactNode",
    description: "What stands below, such as a sentence for people with an allergy.",
  },
};

const marks: PropDocs<AllergenMarksOwnProps> = {
  ...facts,
  avoid: {
    type: "AllergenChoice",
    description:
      "What the reader leaves out: those marks stand out. The value of an AllergenFilter.",
  },
  strict: {
    type: "boolean",
    default: "true",
    description: "Whether traces of what they leave out stand out as well.",
  },
  allergens: {
    type: "readonly Allergen[]",
    default: "euAllergens",
    description: "The names.",
  },
  diets: {
    type: "readonly AllergenDiet[]",
    default: "[]",
    description: "The names of the diets in suits.",
  },
  view: {
    type: '"words" | "letters"',
    default: '"words"',
    description: "Words, or letters for a dense menu, which AllergenKey explains.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "20 or 24px high." },
  labels: {
    type: "Partial<AllergenMarksLabels>",
    description:
      "The words, for another language: name, avoided, unknown and unknownDiet are text, and traces, unsuited and none are functions.",
  },
};

const key: PropDocs<AllergenKeyOwnProps> = {
  allergens: {
    type: "readonly Allergen[]",
    default: "euAllergens",
    description: "What the letters stand for.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "20 or 24px high, as the marks." },
  traces: {
    type: "ReactNode",
    default: '"Traces"',
    description: "What a dashed frame means. null leaves it out.",
  },
};

const allergen: PropDocs<Allergen> = {
  id: { type: "string", required: true, description: "What a dish names it by." },
  label: { type: "string", required: true, description: "Its name, such as “Milk”." },
  code: {
    type: "string",
    description:
      "What stands for it where there is no room for its name. Default: the first two letters.",
  },
  icon: { type: "ReactNode", description: "A picture before its name on a chip." },
};

const choice: PropDocs<AllergenChoice> = {
  without: {
    type: "readonly string[]",
    required: true,
    description: "The ids of what they leave out.",
  },
  diets: {
    type: "readonly string[]",
    description: "The ids of the diets that a dish has to suit.",
  },
};

export default {
  kind: "component",
  id: "allergen-filter",
  title: "Allergen Filter",
  description: "Asks what somebody can't eat, and marks what is in each dish of a menu.",
  category: "commerce",
  keywords: [
    "allergens",
    "allergy",
    "food",
    "restaurant",
    "diet",
    "vegan",
    "gluten free",
    "traces",
  ],
  imports: ["AllergenFilter", "AllergenMarks"],
  usage:
    '<>\n  <AllergenFilter storageKey="allergens" />\n  <AllergenMarks contains={["milk"]} traces={["nuts"]} />\n</>',
  examples: [
    "allergen-filter-basic",
    "allergen-filter-hide",
    "allergen-filter-letters",
    "allergen-filter-list",
  ],
  exampleTitles: {
    "allergen-filter-basic": "A menu that marks what doesn't fit",
    "allergen-filter-hide": "Hidden dishes, diets, and a choice that is kept",
    "allergen-filter-letters": "Letters, and what they mean",
    "allergen-filter-list": "Checkboxes, with fewer allergens",
  },
  notes: [
    {
      id: "not-stated",
      title: "Not stated is never good news",
      text: "`allergenFit` answers `fits`, `out` or `unknown`. A dish without `contains` is unknown to everybody who leaves something out, and one without `suits` to everybody with a diet. It isn't counted among those that fit, and its marks say “Allergens not stated”. Pass `[]` only where the kitchen has said that none of them are in it. Write the ids as `allergens` has them: one that it doesn't know can't be left out by anybody, and the marks warn of it while you develop.",
      code: 'allergenFit({ contains: ["milk"], traces: ["nuts"] }, { without: ["nuts"] });\n// { verdict: "out", contains: [], traces: ["nuts"], diets: [] }\n\nallergenFit({}, { without: ["nuts"] });\n// { verdict: "unknown", contains: [], traces: [], diets: [] }',
    },
    {
      id: "traces",
      title: "Traces",
      text: "Traces count as much as what is in a dish, for a trace is enough to make some people ill. Set `strict` to `false`, in `allergenFit`, `allergenCount` and the marks alike, only where the reader has said that traces don't matter to them. The marks still name them. Where `traces` is left out nothing marks the dish, so ask the kitchen about them as well.",
    },
    {
      id: "diets",
      title: "Diets",
      text: "Whether a dish is vegan or halal can't be told from fourteen allergens: honey and gelatine are none of them. So a dish suits a diet only where `suits` names it.",
    },
    {
      id: "privacy",
      title: "Where the choice goes",
      text: "What somebody can't eat tells about their health. The filter sends nothing, and a form around it gets nothing of it. With `storageKey` the choice stays in the browser's own storage, a line says so, and an empty choice is taken out of it again.",
    },
    {
      id: "kitchen",
      title: "What it can't promise",
      text: "It repeats what you say of a dish and knows nothing about your kitchen. Tell people with an allergy whom to ask, in `children`, and check what the law of your country wants named, and in which words.",
    },
  ],
  props: [
    { component: "AllergenFilter", rows: filter, inherits: renderNote("div") },
    {
      component: "AllergenMarks",
      rows: marks,
      inherits: { ...renderNote("div"), text: "Also takes any ul attribute. More on render in" },
    },
    {
      component: "AllergenKey",
      rows: key,
      inherits: { ...renderNote("div"), text: "Also takes any dl attribute. More on render in" },
    },
    { component: "Allergen", rows: allergen },
    { component: "AllergenChoice", rows: choice },
    { component: "AllergenFacts", rows: facts },
  ],
  variants: {
    axes: {
      view: ["chips", "list"],
      mode: ["mark", "hide"],
      size: ["sm", "md", "lg"],
      state: ["none", "some"],
    },
    except: [
      {
        when: { mode: ["hide"], state: ["none"] },
        why: "Without a choice nothing is hidden.",
      },
    ],
  },
  size: {
    limit: 3500,
    why: "It is three parts: the filter, the marks of a dish, and the key to their letters.",
  },
  accessibility:
    "The allergens and the diets are two groups of checkboxes with names of their own. How many dishes fit is read out after each choice, but not when the page opens. The marks are a list with a name. Each says its word, also where only letters are seen, and one that stands out says “you leave this out”: it isn't told by its colour alone. After Clear the focus goes to the first checkbox.",
  motion: "Nothing moves by itself. Chips and checkboxes change as they do elsewhere.",
} as const satisfies Item;
