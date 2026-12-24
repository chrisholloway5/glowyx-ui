import type { SliderOwnProps, SliderProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const sliderOwnProps: PropDocs<SliderOwnProps> = {
  thumbLabels: {
    type: "readonly string[]",
    description:
      "An accessible name for each thumb, in order. Needed for every thumb of a range. One thumb can take its name from SliderLabel or aria-label instead.",
  },
  inputRef: {
    type: "React.Ref<HTMLInputElement>",
    description:
      "A ref to the first thumb's input, for moving the focus to the slider from code. ref is the root element, which can't take the focus.",
  },
};

const sliderProps = {
  value: {
    type: "number | readonly number[]",
    description:
      "The value. An array makes a range, with one thumb per entry. Use with onValueChange to control it.",
  },
  defaultValue: {
    type: "number | readonly number[]",
    description:
      "The starting value, when you do not control it. The slider goes back to it when its form resets, unless it is being dragged at that moment.",
  },
  onValueChange: {
    type: "(value, details) => void",
    description:
      "Called with the new value as the user drags or presses a key: a number for one thumb, an array for a range.",
  },
  min: { type: "number", default: "0", description: "The lowest value." },
  max: { type: "number", default: "100", description: "The highest value." },
  step: { type: "number", default: "1", description: "How far one arrow key press moves a thumb." },
  largeStep: {
    type: "number",
    default: "10",
    description: "How far Page Up, Page Down and Shift with an arrow key move a thumb.",
  },
  format: {
    type: "Intl.NumberFormatOptions",
    description: "How SliderValue and the thumbs' value text write a number, such as a currency.",
  },
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description: "The direction the slider runs.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description:
      "Stops the thumbs from being moved. A disabled Fieldset around it does so only when the slider is in a Field, and a native disabled fieldset never does: pass disabled here or to its Field.",
  },
  name: {
    type: "string",
    description: "The name the value is submitted under in a form.",
  },
} satisfies Partial<PropDocs<SliderProps>>;

export default {
  kind: "component",
  id: "slider",
  title: "Slider",
  description: "Pick a value or a range by dragging or with the arrow keys.",
  category: "forms",
  keywords: ["range input", "range", "price range", "volume", "thumb"],
  imports: ["Slider", "SliderLabel", "SliderValue"],
  usage:
    "export function Volume() {\n  return (\n    <Slider defaultValue={40}>\n      <SliderLabel>Volume</SliderLabel>\n      <SliderValue />\n    </Slider>\n  );\n}",
  examples: ["slider-basic", "slider-range"],
  props: [
    {
      component: "Slider",
      rows: { ...sliderOwnProps, ...sliderProps },
      inherits: everyPropOf("slider", "Base UI Slider"),
    },
  ],
  variants: {
    axes: {
      orientation: ["horizontal", "vertical"],
      thumbs: [1, 2],
      state: ["default", "disabled"],
    },
  },
  keyboard: [
    { keys: "Arrow keys", action: "Change the value by one step." },
    {
      keys: "Page Up, Page Down or Shift + Arrow keys",
      action: "Changes it by largeStep, 10 by default.",
    },
    { keys: "Home or End", action: "Jumps to the minimum or maximum." },
  ],
  accessibility:
    "Name it with SliderLabel. Without a visible label, aria-label or aria-labelledby on Slider names its one thumb, and aria-describedby describes it. A range needs a name for each thumb: pass thumbLabels, and SliderLabel, aria-label or aria-labelledby names the group. A right-to-left page needs DirectionProvider around it as well as dir: without it the pointer and the arrow keys run the wrong way. Getting started shows how.",
  motion: "The thumb's focus ring changes over 150 ms; at once with reduced motion.",
} as const satisfies Item;
