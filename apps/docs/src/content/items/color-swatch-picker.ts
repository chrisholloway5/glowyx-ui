import type {
  ColorSwatchOwnProps,
  ColorSwatchPickerChoice,
  ColorSwatchPickerLook,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const pickerProps: PropDocs<ColorSwatchPickerLook & ColorSwatchPickerChoice> = {
  colors: {
    type: "readonly ColorSwatchPickerColor[] | readonly ColorSwatchPickerGroup[]",
    description:
      "The colours: { value, name, disabled, unavailable, split, image }. Or groups of them: { label, colors }.",
  },
  value: {
    type: "string | null | readonly string[]",
    description: "The chosen colour, when you control it. An array with multiple.",
  },
  defaultValue: {
    type: "string | null | readonly string[]",
    default: "null",
    description: "The colour at the start, and after a form's reset.",
  },
  onValueChange: {
    type: "(value, details) => void",
    description:
      "Runs with the colour somebody chose: a string, null for none, or an array with multiple.",
  },
  multiple: {
    type: "boolean",
    default: "false",
    description: "Lets people choose several.",
  },
  allowNone: {
    type: "boolean",
    default: "false",
    description: "Begins with a swatch for no colour. Not with multiple, where none is no tick.",
  },
  shape: {
    type: '"circle" | "square" | "bar"',
    default: '"circle"',
    description: "Circles, squares with small corners, or one joined strip.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "24, 32 or 40px." },
  columns: {
    type: "number",
    description:
      "How many stand in a row. The up and down arrows then go by rows. Default: as many as fit.",
  },
  showName: {
    type: "boolean",
    default: "false",
    description:
      "Writes its name under each swatch. Otherwise one line below names the chosen one. A bar has the line only.",
  },
  unavailableLabel: {
    type: "string",
    default: '"unavailable"',
    description: 'What an unavailable colour says after its name, such as "sold out".',
  },
  noneLabel: {
    type: "string",
    default: '"None"',
    description: "The name of the swatch for no colour.",
  },
  required: {
    type: "boolean",
    default: "false",
    description: "Holds the form back until a colour is chosen.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Shows the choice and lets nobody change it.",
  },
};

const swatchProps: PropDocs<ColorSwatchOwnProps> = {
  color: { type: "string", description: "The colour, in any form CSS knows." },
  name: {
    type: "string",
    description:
      'What it is called. Default: plain words, such as "dark blue". "" where a text beside it says it.',
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "24, 32 or 40px." },
  shape: { type: '"circle" | "square"', default: '"circle"', description: "Its shape." },
  split: {
    type: "readonly string[]",
    description: "Two colours or more, side by side, for something in two tones.",
  },
  image: {
    type: "string",
    description: "The address of a picture, for fabric or wood. It fills the swatch.",
  },
};

export default {
  kind: "component",
  id: "color-swatch-picker",
  title: "Color Swatch Picker",
  description: "Picks one colour, or several, from a set of swatches with names.",
  category: "forms",
  keywords: ["colour", "palette", "swatches", "variant", "shop", "label colour", "accent"],
  imports: ["ColorSwatchPicker"],
  usage:
    'const colors = [\n  { value: "#1d4ed8", name: "Blue" },\n  { value: "#15803d", name: "Green" },\n  { value: "#b91c1c", name: "Red" },\n];\n\nexport function LabelColor() {\n  return <ColorSwatchPicker aria-label="Colour of the label" name="color" colors={colors} />;\n}',
  examples: [
    "color-swatch-picker-basic",
    "color-swatch-picker-shop",
    "color-swatch-picker-groups",
    "color-swatch-picker-several",
    "color-swatch-picker-none",
    "color-swatch-picker-shown",
  ],
  exampleTitles: {
    "color-swatch-picker-shop": "A chair with one colour sold out",
    "color-swatch-picker-groups": "Groups in rows",
    "color-swatch-picker-several": "Several, as a filter",
    "color-swatch-picker-none": "No colour is a choice",
    "color-swatch-picker-shown": "Swatches that only show",
  },
  notes: [
    {
      id: "names",
      title: "Every colour has a name",
      text: 'People who don\'t see the colours, or don\'t tell them apart, choose by the name. A colour without one is called in plain words, such as "dark blue", and development warns you: "Midnight" from your own catalogue says more.',
    },
    {
      id: "unavailable",
      title: "Unavailable or disabled",
      text: "An `unavailable` colour has a line through it and says so, but can be chosen, so that a shop can offer to write when it is back. A `disabled` one can't be chosen at all.",
      code: '<ColorSwatchPicker\n  unavailableLabel="sold out"\n  colors={[{ value: "#3f6212", name: "Moss", unavailable: true }]}\n/>',
    },
    {
      id: "patterns",
      title: "Two tones and patterns",
      text: "With `split` or `image` a swatch shows something else than its `value`, which may then be any text of your own, such as an article number.",
      code: '{ value: "oak-01", name: "Light oak", image: "/oak.jpg" }',
    },
    {
      id: "many",
      title: "How many",
      text: "Up to about 40. A bar stays in one row, so give a long one `columns`.",
    },
  ],
  props: [
    {
      component: "ColorSwatchPicker",
      rows: pickerProps,
      inherits: everyPropOf("radio-group", "Base UI Radio Group"),
    },
    { component: "ColorSwatch", rows: swatchProps, inherits: renderNote("span") },
  ],
  variants: {
    axes: {
      shape: ["circle", "square", "bar"],
      size: ["sm", "md", "lg"],
      mode: ["one", "several"],
      names: ["below", "each"],
      state: ["default", "selected", "disabled", "unavailable"],
    },
    except: [
      { when: { shape: ["bar"], names: ["each"] }, why: "A strip has no room for them." },
      {
        when: { shape: ["bar"], state: ["unavailable"] },
        why: "A strip is for a palette, where nothing sells out.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves to the chosen swatch. With several, to each one in turn." },
    {
      keys: "Right or Left Arrow",
      action: "Moves to the next swatch or the one before, and chooses it if only one can be.",
    },
    {
      keys: "Down or Up Arrow",
      action: "With columns, moves by a row. Without, the same as Right and Left.",
    },
    { keys: "Space", action: "Chooses the swatch, or with several takes it back." },
  ],
  accessibility:
    "A radio group to a screen reader, or a group of checkboxes with `multiple`. Name it with FieldLabel in a Field, or with `aria-label`. The chosen one has a ring and a tick, never a colour alone, and its name stands below; a mouse or the keys show the name of the swatch they are at. The tick is black or white, whichever is seen better. The edge of a swatch is as dark or as light as it takes to be seen on the page, also white on white. Forced colours leave the swatches as they are, since the colour is what one chooses.",
  motion: "The ring fades in over 150 ms; with reduced motion it is there at once.",
  size: {
    limit: 4100,
    why: "Radio buttons and checkboxes in one, with arrow keys by row, and edges and ticks reckoned from each colour.",
  },
  variables: [
    {
      name: "--glowyx-color-swatch-picker-radius",
      type: "radius",
      default: "var(--glowyx-radius-mark, min(calc(var(--radius) / 3), 0.375rem))",
      description: "The corner of a square swatch, and of both ends of a bar.",
      part: ["color-swatch-picker-face", "color-swatch-picker-line"],
    },
    {
      name: "--glowyx-color-swatch-picker-gap",
      default: "0.625rem",
      description: "The space between two swatches, and between two lines of a bar.",
      part: "color-swatch-picker-colors",
    },
  ],
} as const satisfies Item;
