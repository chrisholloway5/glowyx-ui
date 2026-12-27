import type {
  ColorFieldOwnProps,
  ColorPickerContrastOwnProps,
  ColorPickerInputOwnProps,
  ColorPickerOwnProps,
  ColorPickerTriggerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const pickerProps: PropDocs<ColorPickerOwnProps> = {
  value: {
    type: "string | null",
    description: "The colour, in any form CSS knows, when you control it. null is none.",
  },
  defaultValue: {
    type: "string | null",
    default: "null",
    description: "The colour at the start, and after a form's reset.",
  },
  onValueChange: {
    type: "(value: string | null, details) => void",
    description:
      "Runs with every new colour, many times while something is dragged. details.reason says how: drag, keyboard, input, swatch, eye-dropper or cancel. null comes from an emptied ColorField, and from a drag called off that began without a colour.",
  },
  onValueCommitted: {
    type: "(value: string | null) => void",
    description:
      "Runs once at the end of a drag, of a key press or of typing. This is the moment to save.",
  },
  format: {
    type: '"hex" | "rgb" | "hsl" | "oklch"',
    default: '"hex"',
    description: "How the value is written. People may look at it in another format.",
  },
  alpha: {
    type: "boolean",
    default: "false",
    description: "Lets colours be see-through. Without it, a pasted colour loses its opacity.",
  },
  open: { type: "boolean", description: "Whether the popup is open, when you control it." },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether the popup is open at the start.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Runs when the popup wants to open or close.",
  },
  required: {
    type: "boolean",
    default: "false",
    description: "Holds the form back until there is a colour.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Takes it out of use. Nothing is sent.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Shows everything and changes nothing. The colour is sent.",
  },
  name: {
    type: "string",
    description: "The name in the form's data. The name of a Field comes first.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  labels: {
    type: "Partial<ColorPickerLabels>",
    description:
      "The words, for another language: open, none, name, current, saturation, brightness, hue, opacity, amount, code, format, red, green, blue, lightness, chroma, refused, eyeDropper, swatches and contrast.",
  },
};

const triggerProps: PropDocs<ColorPickerTriggerOwnProps> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height, as Button's: 32, 40 or 44px.",
  },
  variant: fieldVariantRow,
  swatchOnly: {
    type: "boolean",
    default: "false",
    description: "A square with the colour alone. Its name still says which one it is.",
  },
};

const inputProps: PropDocs<ColorPickerInputOwnProps> = {
  channels: {
    type: "boolean",
    default: "false",
    description: "A field for each number, such as red, green and blue. Hex stays one text.",
  },
  showFormat: {
    type: "boolean",
    default: "true",
    description: "Lets people see the colour in another format. The value keeps its own.",
  },
};

const contrastProps: PropDocs<ColorPickerContrastOwnProps> = {
  against: {
    type: "string",
    default: '"#ffffff"',
    description: "The colour that a text of the chosen one stands on.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the number. Default: the visitor's.",
  },
};

const fieldProps: PropDocs<ColorFieldOwnProps> = {
  size: triggerProps.size,
  variant: fieldVariantRow,
  swatches: {
    type: "readonly ColorSwatchPickerColor[] | readonly ColorSwatchPickerGroup[]",
    description: "Colours to choose with one press, last in the popup.",
  },
  placeholder: {
    type: "string",
    default: '"#000000"',
    description: "Shown while there is no colour.",
  },
  inputRef: { type: "Ref<HTMLInputElement>", description: "The text input." },
};

export default {
  kind: "component",
  id: "color-picker",
  title: "Color Picker",
  description: "Chooses any colour by area, sliders, number, swatch or from the screen.",
  category: "forms",
  keywords: ["colour", "hex", "rgb", "hsl", "oklch", "eye dropper", "opacity", "contrast"],
  imports: ["ColorField", "Field", "FieldLabel"],
  usage:
    '<Field name="accent">\n  <FieldLabel>Accent colour</FieldLabel>\n  <ColorField defaultValue="#1d4ed8" />\n</Field>',
  examples: [
    "color-picker-basic",
    "color-picker-inline",
    "color-picker-alpha",
    "color-picker-contrast",
    "color-picker-swatches",
    "color-picker-commit",
  ],
  picture: { example: "color-picker-inline" },
  exampleTitles: {
    "color-picker-inline": "Always open, in a side panel",
    "color-picker-alpha": "With opacity",
    "color-picker-contrast": "A text that has to be readable",
    "color-picker-swatches": "The brand's colours first",
    "color-picker-commit": "Saved at the end of a drag",
  },
  notes: [
    {
      id: "which-one",
      title: "Field, button or panel",
      text: "ColorField is for forms: a text input with the popup behind its swatch. For a toolbar, put a ColorPickerTrigger and a ColorPickerContent into a ColorPicker. Without a trigger the parts stand on the page, in any order.",
      code: '<ColorPicker aria-label="Fill" defaultValue="#1d4ed8">\n  <ColorPickerTrigger swatchOnly size="sm" />\n  <ColorPickerContent />\n</ColorPicker>',
    },
    {
      id: "saving",
      title: "Follow with one, save with the other",
      text: "`onValueChange` runs up to once a frame while somebody drags. Send the colour to your server in `onValueCommitted`, which waits for the end.",
      code: "<ColorPicker\n  value={color}\n  onValueChange={setColor}\n  onValueCommitted={(color) => save({ color })}\n/>",
    },
    {
      id: "formats",
      title: "What the value looks like",
      text: "Always as `format` says, whatever somebody typed or looks at: hex, also without its #, `rgb()`, `hsl()`, `oklch()` and the names of CSS are all understood. The colours are those of sRGB, so a stronger `oklch()` is drawn in to the nearest one.",
    },
    {
      id: "recent",
      title: "The last colours",
      text: "The picker stores nothing. Keep the colours of `onValueCommitted` yourself, and pass them to ColorPickerSwatches.",
    },
    {
      id: "eye-dropper",
      title: "From the screen",
      text: "Only some browsers can pick a colour from the screen: Chrome and Edge on a computer. Elsewhere ColorPickerEyeDropper isn't there, so nothing on the page should speak of it.",
    },
  ],
  props: [
    { component: "ColorPicker", rows: pickerProps },
    {
      component: "ColorPickerTrigger",
      rows: triggerProps,
      inherits: everyPropOf("popover", "Base UI Popover.Trigger"),
    },
    { component: "ColorPickerInput", rows: inputProps },
    { component: "ColorPickerContrast", rows: contrastProps },
    { component: "ColorField", rows: fieldProps },
  ],
  variants: {
    axes: {
      trigger: ["field", "button", "swatch", "inline"],
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft", "plain"],
      format: ["hex", "rgb", "hsl", "oklch"],
      alpha: ["no", "yes"],
      state: ["default", "invalid", "disabled", "read-only"],
    },
    except: [
      {
        when: { trigger: ["inline"], size: ["sm", "lg"] },
        why: "Without a trigger there is one size. Its width is yours.",
      },
      {
        when: { trigger: ["inline"], variant: ["soft", "plain"] },
        why: "Without a trigger there is no frame.",
      },
      {
        when: { trigger: ["inline"], state: ["invalid"] },
        why: "Without a trigger there is no frame to turn red. The Field's message says it.",
      },
      {
        when: { trigger: ["swatch"], format: ["rgb", "hsl", "oklch"] },
        why: "It shows no text.",
      },
      {
        when: { format: ["rgb", "hsl", "oklch"], size: ["sm", "lg"] },
        why: "Only the text differs, so the formats are drawn once.",
      },
      {
        when: { format: ["rgb", "hsl", "oklch"], variant: ["soft", "plain"] },
        why: "Only the text differs, so the formats are drawn once.",
      },
      {
        when: { format: ["rgb", "hsl", "oklch"], state: ["invalid", "disabled", "read-only"] },
        why: "Only the text differs, so the formats are drawn once.",
      },
      {
        when: { alpha: ["yes"], size: ["sm", "lg"] },
        why: "Only the text and the swatch differ, so it is drawn once.",
      },
      {
        when: { alpha: ["yes"], variant: ["soft", "plain"] },
        why: "Only the text and the swatch differ, so it is drawn once.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Tab",
      action: "Moves from part to part. The area is one stop, where it was used last.",
    },
    {
      keys: "Arrow keys",
      action:
        "In the area: change the saturation or the brightness by 1. On a slider and in a number: change it by 1.",
    },
    { keys: "Shift with an arrow key", action: "Changes it by 10." },
    { keys: "Page Up or Page Down", action: "In the area and on a slider: changes it by 10." },
    { keys: "Home or End", action: "In the area and on a slider: goes to the least or the most." },
    { keys: "Enter", action: "In the text: takes the colour, and sends the form around it." },
    { keys: "Escape", action: "Puts back what is being dragged, or closes the popup." },
  ],
  accessibility:
    'Name it with FieldLabel in a Field, or with `aria-label`. The trigger says its colour too: "Accent colour, dark vivid blue, #1d4ed8". The area holds two sliders, Saturation and Brightness, and each slider says its number and the colour in words. Dragging is never needed: the keys and the text do the same. The thumbs have a white and a dark ring, so one of them is seen on any colour. A text that is no colour goes back, and a line below says so, read out too. For words in another language, give `labels.name` a function of your own.',
  motion: "The popup fades and grows as every Popover does. The thumbs follow the hand at once.",
  size: {
    limit: 8_000,
    why: "The mathematics of four colour formats, a popup, an area, two sliders and the reading of any colour somebody types.",
  },
  variables: [
    {
      name: "--glowyx-color-picker-width",
      default: "16rem",
      description: "How wide the picker is, on the page and in its popup.",
    },
    {
      name: "--glowyx-color-picker-height",
      default: "9rem",
      description: "The height of the area with the shades of a colour.",
      part: "color-picker-area",
    },
    {
      name: "--glowyx-color-picker-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner of the area with the shades.",
      part: "color-picker-area",
    },
    {
      name: "--glowyx-color-picker-gap",
      default: "0.75rem",
      description: "The space between the area, the sliders and the fields.",
      part: "color-picker-parts",
    },
  ],
} as const satisfies Item;
