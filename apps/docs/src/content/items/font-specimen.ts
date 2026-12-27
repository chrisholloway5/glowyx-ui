import type {
  FontGlyphsOwnProps,
  FontPartOwnProps,
  FontSpecimenOwnProps,
  FontTesterOwnProps,
  FontWaterfallOwnProps,
  FontWeightsOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const divNote = {
  text: "Also takes",
  label: "every prop of a div",
  href: "https://react.dev/reference/react-dom/components/common",
};

const partRows: PropDocs<FontPartOwnProps> = {
  font: {
    type: "WebFont",
    default: "the font of the FontSpecimen around it",
    description:
      "An entry of Font List or System Fonts, or a font of your own: { family, class, scripts, weights }.",
  },
  source: {
    type: "(font: WebFontRequest) => string | null | Promise<string | null>",
    description:
      "Says where the font's files are, as in useWebFont. Without it, the page has to have the font.",
  },
  fontFamily: {
    type: "string",
    description: "In place of font: a font-family that the page has already.",
  },
  size: {
    type: '"md" | "lg"',
    default: '"md"',
    description: "How large the samples are.",
  },
  labels: {
    type: "Partial<FontSpecimenLabels>",
    description: "The words and the names of weights, to translate them.",
  },
};
const textRow = {
  type: "string",
  default: "a sentence in the font's script",
  description: "The line that is shown.",
};

const wholeRows: PropDocs<FontSpecimenOwnProps> = {
  font: { type: "WebFont", description: partRows.font.description },
  source: partRows.source,
  size: { ...partRows.size, description: "How large the samples of all parts are." },
  labels: partRows.labels,
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5",
    default: "2",
    description: "The level of the font's name. The headings of the parts are one below it.",
  },
  children: {
    type: "ReactNode",
    default: "the name and all four parts",
    description: "The parts that you want, in your order. They take the font from here.",
  },
};

const testerRows: PropDocs<Omit<FontTesterOwnProps, keyof FontPartOwnProps>> = {
  value: { type: "string", description: "The text. Use with onValueChange to control it." },
  defaultValue: {
    type: "string",
    default: "a sentence in the font's script",
    description: "The text at the start.",
  },
  onValueChange: { type: "(text: string) => void", description: "Called when the text changes." },
  placeholder: {
    type: "string",
    default: "the text at the start",
    description: "Shown while the field is empty.",
  },
  multiline: {
    type: "boolean",
    default: "false",
    description: "A block of text, in which Enter begins a line.",
  },
  controls: {
    type: '("size" | "weight" | "width" | "spacing" | "line" | "align" | "features")[]',
    default: 'all but "features"',
    description:
      "What can be changed. Weight and width show only for a font that has several, the line height only for a block.",
  },
  features: {
    type: "{ tag: string; label: string }[]",
    default: "old-style and tabular figures, slashed zero",
    description: 'What "features" switches, by the OpenType tag. Name those that your font has.',
  },
  defaultSettings: {
    type: "Partial<FontTesterSettings>",
    description: "Where the controls stand at the start: { size: 64, weight: 700 }.",
  },
  onSettingsChange: {
    type: "(settings: FontTesterSettings) => void",
    description: "Called with all settings when one changes.",
  },
};

const glyphRows: PropDocs<Omit<FontGlyphsOwnProps, keyof FontPartOwnProps>> = {
  sets: {
    type: '("letters" | "figures" | "punctuation" | "accents" | string)[]',
    default: '["letters", "figures", "punctuation"]',
    description:
      "Names of sets, or a text whose letters are taken. letters is the font's alphabet.",
  },
  value: { type: "string", description: "The large letter. Use with onValueChange to control it." },
  defaultValue: {
    type: "string",
    default: "the first letter",
    description: "The large letter at the start.",
  },
  onValueChange: {
    type: "(letter: string) => void",
    description: "Called when somebody chooses a letter.",
  },
};

const waterfallRows: PropDocs<Omit<FontWaterfallOwnProps, keyof FontPartOwnProps>> = {
  text: textRow,
  sizes: {
    type: "number[]",
    default: "eight from 12 to 72, in lg from 16 to 96",
    description: "In px at the browser's normal text size. They grow with it.",
  },
  weight: { type: "number", default: "400", description: "The weight of all lines." },
};

const weightRows: PropDocs<Omit<FontWeightsOwnProps, keyof FontPartOwnProps>> = {
  weights: {
    type: "number[]",
    default: "those of the font, or 400 and 700",
    description: "The weights to show.",
  },
  italic: {
    type: "boolean",
    default: "false",
    description: "Shows the italics below each weight, if the font has them.",
  },
  text: textRow,
};

export default {
  kind: "component",
  id: "font-specimen",
  title: "Font Specimen",
  description: "A page about one font: its weights, sizes, letters and a line to type in.",
  category: "typography",
  keywords: ["font preview", "type tester", "glyphs", "waterfall", "typeface", "character map"],
  imports: ["FontSpecimen", "systemFonts"],
  usage: "<FontSpecimen font={systemFonts.bookish} />",
  size: {
    limit: 7000,
    why: "Four parts are in it: a grid of letters with its keys and the search for missing ones, a field with seven controls, and two lists of samples.",
  },
  examples: [
    "font-specimen-whole-page",
    "font-specimen-weights",
    "font-specimen-tester",
    "font-specimen-arabic",
    "font-specimen-compare",
  ],
  exampleTitles: {
    "font-specimen-whole-page": "All of it",
    "font-specimen-weights": "The weights alone",
    "font-specimen-tester": "A text to type in",
    "font-specimen-arabic": "A font for another script",
    "font-specimen-compare": "Two fonts with the same words",
  },
  notes: [
    {
      id: "parts",
      title: "All of it, or one part",
      text: "FontSpecimen by itself draws the name and all four parts. With children it draws those, in your order. Each part also works alone, with a `font` or a `fontFamily` of its own.",
      code: '<FontWaterfall fontFamily="Georgia, serif" text="Open on Sundays" />',
    },
    {
      id: "files",
      title: "Where the font comes from",
      text: "Without `source`, the page has to have the font already, from your stylesheet or from next/font. With it, the font is loaded when the specimen is there. Until then a quiet bar stands in place of each sample, and not the wrong font. If the font can't be had, a line says so.",
      code: 'const inter = fontList.find((font) => font.id === "font-inter");\n\n<FontSpecimen\n  font={inter}\n  source={() => "/fonts/inter-latin-wght-normal.woff2"}\n/>;',
    },
    {
      id: "missing-letters",
      title: "Letters that a font lacks",
      text: "A browser draws a letter that a font lacks from another font, without a word. FontGlyphs measures each letter against two other fonts and greys out those that aren't there. It looks once the font is ready, a few letters at a time.",
    },
    {
      id: "scripts",
      title: "Other scripts",
      text: "The first of the font's `scripts` decides the sentence, the alphabet, the language and the direction. There are sentences for fifteen scripts. For another one, pass your own `text` and `sets`.",
    },
  ],
  props: [
    {
      component: "FontSpecimen",
      rows: wholeRows,
      inherits: { ...divNote, label: "every prop of an article" },
    },
    { component: "FontTester", rows: { ...partRows, ...testerRows }, inherits: divNote },
    { component: "FontWeights", rows: { ...partRows, ...weightRows }, inherits: divNote },
    { component: "FontWaterfall", rows: { ...partRows, ...waterfallRows }, inherits: divNote },
    { component: "FontGlyphs", rows: { ...partRows, ...glyphRows }, inherits: divNote },
  ],
  variants: {
    axes: { part: ["waterfall", "weights", "glyphs", "tester"], size: ["md", "lg"] },
  },
  keyboard: [
    {
      keys: "Tab",
      action: "To the field, to each control, and to the letters, which are one stop.",
    },
    { keys: "Arrow keys", action: "From letter to letter, by row and by column." },
    { keys: "Home, End", action: "To the first and the last letter of the row." },
    { keys: "Enter, Space", action: "Shows the letter large." },
    { keys: "Any letter", action: "Goes to that letter in the grid, if it is there." },
  ],
  accessibility:
    "The letters are a grid with one Tab stop, and each is named by itself and its code, with a word when the font lacks it. A sample is read once and not in every size or weight. Samples have the language of their script. The controls say their values in words, such as Semibold 600. While a font loads, its text is there for screen readers.",
  motion: "Nothing moves.",
  variables: [
    {
      name: "--glowyx-font-specimen-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of the field to try the font in, and of the large letter.",
      part: ["font-tester-field", "font-glyphs-drawing"],
    },
    {
      name: "--glowyx-font-specimen-gap",
      default: "2.5rem",
      description: "The space between two parts.",
    },
    {
      name: "--glowyx-font-specimen-cell-size",
      default: "2.75rem",
      description: "The least size of the box round each letter.",
      part: "font-glyphs-cell",
    },
  ],
} as const satisfies Item;
