import type {
  SliderBubbleOwnProps,
  SliderInputOwnProps,
  SliderMarkOwnProps,
  SliderMarksOwnProps,
  SliderOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const marksProps: PropDocs<SliderMarksOwnProps> = {
  values: {
    type: 'readonly number[] | "steps"',
    description:
      'Where the marks stand. "steps" puts one at every step; when there are more than 50, at every 2nd, 5th or 10th.',
  },
  labels: {
    type: "boolean | readonly ReactNode[] | ((value: number) => ReactNode)",
    default: "false",
    description:
      "What is written at the marks: a list in their order, a function of the value, or true for the formatted number. A label that is only text is also what a screen reader says for the value.",
  },
  snap: {
    type: "boolean",
    default: "false",
    description: "Makes the thumb stop at the marks only, whatever the distance between them.",
  },
};

const markProps: PropDocs<SliderMarkOwnProps> = {
  value: {
    type: "number",
    description: "Where it stands. One outside the slider's min and max isn't drawn.",
  },
  children: {
    type: "ReactNode",
    description: "Its label. Pressing it moves the nearest thumb there.",
  },
};

const bubbleProps: PropDocs<SliderBubbleOwnProps> = {
  show: {
    type: '"drag" | "hover" | "always"',
    default: '"drag"',
    description:
      "When it shows: while a thumb is dragged or has the keyboard's focus, also while a mouse is over the slider, or always.",
  },
  format: {
    type: "(value: number) => ReactNode",
    description:
      "What it says for a value. By default the label of a mark there, or the number in the slider's format.",
  },
  rangeLabel: {
    type: "(from: string, to: string) => string",
    description:
      'What the one bubble says that stands for two values close together. Default: "20 to 24".',
  },
};

const inputProps: PropDocs<SliderInputOwnProps> = {
  index: {
    type: "number",
    default: "0",
    description: "Which thumb it belongs to: 0 for the first.",
  },
  label: {
    type: "string | ((name: string) => string)",
    description:
      'Its accessible name, or a function that makes it from the thumb\'s. Default: "Price from, exact value".',
  },
};

const sliderRows = {
  scale: {
    type: "readonly number[] | { toValue, toPosition }",
    description:
      "Uneven steps. A list of stops from min to max stands at equal distances, with even steps between two of them. Or two functions, where a position goes from 0 to 1.",
  },
  startPoint: {
    type: "number",
    default: "min",
    description: "With one thumb, the value the fill begins at.",
  },
  tone: {
    type: '"primary" | "gradient" | "neutral"',
    default: '"primary"',
    description: "The colour of the filled part. gradient runs through two of the theme's lights.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The thickness of the track and the size of the thumb: 16, 20 or 24px.",
  },
  getAriaValueText: {
    type: "(formattedValue: string, value: number, index: number) => string",
    description:
      "What a screen reader says for a value, in place of the label of a mark or the number.",
  },
} satisfies Partial<PropDocs<SliderOwnProps>>;

export default {
  kind: "component",
  id: "slider-scale",
  title: "Slider Scale",
  description: "Adds marks, labels, a value bubble and a number field to a slider.",
  category: "forms",
  keywords: [
    "slider marks",
    "ticks",
    "slider labels",
    "slider tooltip",
    "logarithmic slider",
    "slider with input",
    "stepped slider",
    "range",
  ],
  imports: ["Slider", "SliderInput", "SliderLabel", "SliderMarks"],
  usage:
    "export function Distance() {\n  return (\n    <Slider defaultValue={25} max={100} step={5}>\n      <SliderLabel>Distance</SliderLabel>\n      <SliderInput />\n      <SliderMarks values={[0, 25, 50, 75, 100]} labels />\n    </Slider>\n  );\n}",
  examples: [
    "slider-scale-labels",
    "slider-scale-input",
    "slider-scale-centre",
    "slider-scale-uneven",
    "slider-scale-snap",
    "slider-scale-vertical",
  ],
  exampleTitles: {
    "slider-scale-centre": "From the middle",
    "slider-scale-uneven": "Prices that grow faster and faster",
    "slider-scale-snap": "Only certain amounts",
  },
  notes: [
    {
      id: "placement",
      title: "Where the parts go",
      text: "Put `SliderMarks` and `SliderBubble` straight into `Slider`, beside `SliderLabel` and `SliderValue`: the slider then lays them out around its track. `SliderInput` may stand anywhere in it.",
    },
    {
      id: "uneven",
      title: "Uneven steps",
      text: "For values that grow faster and faster, name the stops in `scale`. They stand at equal distances, and the arrow keys and the pointer move by round numbers: by 10 near 200, by 1,000 near 20,000. The form still gets the value itself. For a curve of your own, pass two functions, defined outside the component so that they stay the same:",
      code: 'const curve = {\n  toValue: (position: number) => position ** 3 * 10_000,\n  toPosition: (value: number) => Math.cbrt(value / 10_000),\n};\n\n<Slider min={0} max={10_000} scale={curve} aria-label="Distance" />',
    },
    {
      id: "crowded",
      title: "Too many labels",
      text: "Labels that would touch make room by themselves: every second one goes, then every second of the rest. The ends and the label of the chosen value stay longest. The marks themselves stay.",
    },
    {
      id: "typing",
      title: "While somebody types",
      text: "The thumb follows the number field as soon as no further digit could be meant: with a maximum of 500, at 120 but not yet at 12. Enter, or leaving the field, takes what is there, rounded to a step and kept inside the limits.",
    },
  ],
  props: [
    { component: "SliderMarks", rows: marksProps },
    { component: "SliderMark", rows: markProps },
    { component: "SliderBubble", rows: bubbleProps },
    {
      component: "SliderInput",
      rows: inputProps,
      inherits: {
        text: "Takes the look and the words of a number field too, such as size and variant. More on them in",
        label: "Number Field",
        href: "/docs/components/number-field/",
      },
    },
    {
      component: "Slider",
      rows: sliderRows,
      inherits: {
        text: "What Slider takes for these parts. All of its props are in",
        label: "Slider",
        href: "/docs/components/slider/",
      },
    },
  ],
  variants: {
    axes: {
      marks: ["none", "ticks", "labels"],
      bubble: ["none", "always"],
      tone: ["primary", "gradient", "neutral"],
      size: ["sm", "md", "lg"],
      thumbs: ["one", "range"],
      orientation: ["horizontal", "vertical"],
      state: ["default", "invalid", "disabled"],
    },
    except: [
      {
        when: { marks: ["none"], bubble: ["none"] },
        why: "That is a plain slider, which has a table of its own.",
      },
      {
        when: { orientation: ["vertical"], tone: ["gradient", "neutral"] },
        why: "An upright slider is drawn in one tone.",
      },
      {
        when: { state: ["invalid", "disabled"], tone: ["gradient", "neutral"] },
        why: "The states look the same in every tone.",
      },
      {
        when: { state: ["invalid", "disabled"], size: ["sm", "lg"] },
        why: "The states look the same at every size.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Arrow keys",
      action:
        "Change the value by one step. With snap they go to the next mark, and on an uneven scale to the next round number.",
    },
    {
      keys: "Page Up, Page Down or Shift + Arrow keys",
      action: "Change it by largeStep, on an uneven scale by about a tenth of the slider.",
    },
    { keys: "Home or End", action: "Jumps to the minimum or maximum." },
    { keys: "Enter in SliderInput", action: "Takes over the number that was typed." },
  ],
  accessibility:
    'Marks and bubbles are hidden from screen readers, because the thumb says the same: at a mark whose label is text, its value is read as that label, "Medium" and not 2. SliderInput is named after its thumb, "Budget, exact value", and is a way to set the value without dragging. For a range, give every SliderInput the index of its thumb. An error or a hint of a Field around the slider belongs to the thumbs, not to the number field.',
  motion: "The bubble fades and grows in over 120 ms; with reduced motion it appears at once.",
  size: {
    limit: 4_000,
    why: "Four parts: marks that make room for each other, bubbles, and a number field that follows a thumb.",
  },
} as const satisfies Item;
