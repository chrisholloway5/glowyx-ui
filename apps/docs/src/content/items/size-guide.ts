import type {
  SizeGuideFinderOwnProps,
  SizeGuideMeasure,
  SizeGuideOwnProps,
  SizeGuideSize,
  SizeGuideTableOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const root: PropDocs<SizeGuideOwnProps> = {
  sizes: {
    type: "readonly SizeGuideSize[]",
    required: true,
    description: "The sizes, the smallest first, with their measures in metric units.",
  },
  measures: {
    type: "readonly SizeGuideMeasure[]",
    required: true,
    description: "The measures, in the order of the columns.",
  },
  unit: {
    type: '"cm" | "mm"',
    default: '"cm"',
    description: "What the measures of the sizes are in.",
  },
  units: { type: '"cm" | "in"', description: "What people see, when you control it." },
  defaultUnits: {
    type: '"cm" | "in"',
    description:
      "What people see at first. Default: inches where the locale's region has them, as in the United States and the United Kingdom, or centimetres.",
  },
  onUnitsChange: {
    type: '(units: "cm" | "in") => void',
    description: "Runs when somebody takes the other unit, so that you can remember it.",
  },
  system: {
    type: "string",
    description: "The system that leads, when you control it: a key of the sizes' labels.",
  },
  defaultSystem: {
    type: "string",
    description: "The system that leads at first. Default: the first one.",
  },
  onSystemChange: {
    type: "(system: string) => void",
    description: "Runs when somebody takes another system.",
  },
  value: {
    type: "string | null",
    description: "The id of the size that is chosen, null for none. Its row is marked.",
  },
  defaultValue: {
    type: "string | null",
    default: "null",
    description: "The size at the start.",
  },
  onValueChange: {
    type: "(size: string) => void",
    description: "Lets people choose a size here, and runs with its id.",
  },
  available: {
    type: "readonly string[]",
    description:
      "The ids of the sizes that there are. The others are marked as sold out. Default: all.",
  },
  density: {
    type: '"comfortable" | "compact"',
    default: '"comfortable"',
    description: "Rows of 40 or 32px.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the numbers. Default: the visitor's.",
  },
  labels: {
    type: "Partial<SizeGuideLabels>",
    description:
      "The words, for another language: size, unit, system, yours, soldOut, missing, hint and unclear are text, units has one for each unit, and caption, range, inches, unreadable, fits, between, differs, outside, gone and choose are functions.",
  },
  children: {
    type: "ReactNode",
    description: "The parts. Default: the switches with the table below them.",
  },
};

const size: PropDocs<SizeGuideSize> = {
  id: { type: "string", required: true, description: "What your shop knows it by." },
  labels: {
    type: "Record<string, string>",
    required: true,
    description: 'What it is called in each system: { EU: "38", UK: "10" }.',
  },
  measures: {
    type: "Record<string, number | [from: number, to: number] | null>",
    required: true,
    description: "Its measures by their ids. One that is left out reads “Not given”.",
  },
};

const measure: PropDocs<SizeGuideMeasure> = {
  id: { type: "string", required: true, description: "Its key in the measures of each size." },
  label: {
    type: "string",
    required: true,
    description: "What people call it, such as “Chest”.",
  },
  help: {
    type: "ReactNode",
    description: "How to measure it. SizeGuideFinder shows it below the field.",
  },
};

const table: PropDocs<SizeGuideTableOwnProps> = {
  caption: {
    type: "ReactNode",
    default: '"Measures in centimetres"',
    description: "What the table is about.",
  },
  otherSystems: {
    type: "boolean",
    default: "true",
    description: "Whether the other systems have columns of their own.",
  },
  narrow: {
    type: '"scroll" | "list"',
    default: '"scroll"',
    description:
      "What happens in less than 384px: the table scrolls below its first column, or each size becomes a short list of its own.",
  },
};

const finder: PropDocs<SizeGuideFinderOwnProps> = {
  measures: {
    type: "readonly string[]",
    description: "The ids of the measures to ask for. Default: all of them.",
  },
  fit: {
    type: '"close" | "regular" | "loose"',
    default: '"regular"',
    description:
      "What to take when the measures leave two sizes: the smaller for a close fit, or the larger. A loose fit takes one more where they leave no doubt.",
  },
  picture: {
    type: "ReactNode",
    description: "A drawing of where to measure, beside the fields.",
  },
  onAnswer: {
    type: "(answer: SizeGuideAnswer | null) => void",
    description:
      "Runs with each new answer: its reason, the size, the two it lies between and where each measure lies. The measures aren't in it.",
  },
};

export default {
  kind: "component",
  id: "size-guide",
  title: "Size Guide",
  description: "A table of sizes in centimetres and inches that finds the size for your measures.",
  category: "commerce",
  keywords: [
    "size chart",
    "size table",
    "fit finder",
    "clothing sizes",
    "shoe sizes",
    "measurements",
    "size advisor",
  ],
  imports: ["SizeGuide"],
  usage:
    '<SizeGuide\n  measures={[{ id: "chest", label: "Chest" }]}\n  sizes={[\n    { id: "s", labels: { EU: "46", UK: "36" }, measures: { chest: [88, 95] } },\n    { id: "m", labels: { EU: "48", UK: "38" }, measures: { chest: [96, 103] } },\n  ]}\n/>',
  examples: ["size-guide-basic", "size-guide-finder", "size-guide-shoes", "size-guide-in-a-dialog"],
  exampleTitles: {
    "size-guide-basic": "Shirts in both units",
    "size-guide-finder": "Your size from two measures",
    "size-guide-shoes": "Four systems of numbers",
    "size-guide-in-a-dialog": "Opened beside the sizes",
  },
  notes: [
    {
      id: "inches",
      title: "How inches are rounded",
      text: "Give centimetres or millimetres. Inches are worked out from them and written as a tape has them: 95 cm is 37½. They are rounded to halves, and to quarters or eighths only where two sizes would come out the same, as with shoes. Ranges in whole centimetres that follow each other, 88 to 95 and 96 to 103, share an end in inches, so no length lies between two rows.",
    },
    {
      id: "finder",
      title: "What the finder answers",
      text: "It compares each measure with the table and hides no conflict: “Chest M, Waist L. For a regular fit take L.” A length between two sizes names both, and one outside of the table is said to be so. A single number for a size stands for its middle: up to a quarter of the way to the next one it is still that size. What is the same in several sizes, such as a sleeve, decides nothing alone.",
      code: '<SizeGuide sizes={sizes} measures={measures} onValueChange={setSize}>\n  <SizeGuideUnits />\n  <SizeGuideFinder measures={["chest", "waist"]} fit="close" />\n  <SizeGuideTable />\n</SizeGuide>',
    },
    {
      id: "private",
      title: "Measures stay where they are",
      text: "What people type is kept in the page while it is open. The component sends nothing and stores nothing, and `onAnswer` tells you sizes, not measures.",
    },
    {
      id: "small-screens",
      title: "On a phone",
      text: 'The column with the sizes stays in view while the others scroll. With `narrow="list"` each size is a short list instead, where there is less room than 384px. Give the table a `maxHeight`, and its head stays in view too.',
    },
  ],
  props: [
    { component: "SizeGuide", rows: root, inherits: renderNote("div") },
    { component: "SizeGuideSize", rows: size },
    { component: "SizeGuideMeasure", rows: measure },
    {
      component: "SizeGuideTable",
      rows: table,
      inherits: {
        text: "Also takes any other prop of",
        label: "Table",
        href: "/docs/components/table/",
      },
    },
    {
      component: "SizeGuideFinder",
      rows: finder,
      inherits: {
        text: "Also takes any div attribute. See",
        label: "HTML's global attributes",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes",
      },
    },
    {
      component: "SizeGuideUnits",
      rows: {
        "aria-label": {
          type: "string",
          description: 'The name of the group. Default "Unit", from `labels`.',
        },
        size: { type: '"sm" | "md" | "lg"', default: '"sm"', description: "The height." },
      },
      inherits: {
        text: "Takes the props of",
        label: "Segmented Control",
        href: "/docs/components/segmented-control/",
      },
    },
    {
      component: "SizeGuideSystems",
      rows: {
        "aria-label": {
          type: "string",
          description: 'The name of the group. Default "Size system", from `labels`.',
        },
        size: { type: '"sm" | "md" | "lg"', default: '"sm"', description: "The height." },
      },
      inherits: {
        text: "Draws nothing where the sizes have one system. Takes the props of",
        label: "Segmented Control",
        href: "/docs/components/segmented-control/",
      },
    },
  ],
  variants: {
    axes: {
      units: ["cm", "in"],
      density: ["comfortable", "compact"],
      state: ["plain", "your size", "to choose from", "sold out"],
    },
  },
  size: {
    limit: 5400,
    why: "It is a table in two units and two shapes, two switches, and a finder that explains its answer.",
  },
  keyboard: [
    {
      keys: "Arrow keys",
      action: "Take the other unit, or another system, when the focus is on its switch.",
    },
    { keys: "Enter in a field of the finder", action: "Looks at once, without the short pause." },
    { keys: "Enter or Space on a size", action: "Chooses it, where sizes can be chosen." },
  ],
  accessibility:
    "A real table with a caption that says the unit, and heads for its rows and columns. The box around it can be reached with Tab while it scrolls. The chosen row says “Your size” in words. A fraction is read as “37 and a half”, a range as “88 to 95”, and an empty cell as “Not given”. The finder's answer is read once people stop typing.",
  motion:
    "The mark of the unit slides to the other one, as in Segmented Control. With reduced motion it is there at once.",
  variables: [
    {
      name: "--glowyx-size-guide-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of the field with the answer, and of a size on a narrow screen.",
      part: "size-guide-answer",
    },
  ],
} as const satisfies Item;
