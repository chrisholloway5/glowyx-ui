import type { ScrollStoryOwnProps, ScrollStoryStageProps, ScrollStoryStepProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const storyProps: PropDocs<ScrollStoryOwnProps> = {
  value: {
    type: "string",
    description:
      "The step that is read, when you hold it yourself. Another one scrolls to that step, without visiting those between.",
  },
  defaultValue: {
    type: "string",
    default: "the first step",
    description:
      "The step that a server draws, before anybody knows where the page stands. In the browser the scrolling says it.",
  },
  onValueChange: {
    type: "(value: string, details: ScrollStoryValueChangeDetails) => void",
    description:
      'Called when another step has reached the line, with the `reason`: `"scroll"`, or `"focus"` for a link that somebody came to with the Tab key.',
  },
  side: {
    type: '"start" | "end"',
    default: '"end"',
    description: "On which side the picture stands.",
  },
  layout: {
    type: '"beside" | "behind"',
    default: '"beside"',
    description:
      "Puts the picture beside the steps, or behind them at full width with the steps as cards over it.",
  },
  narrow: {
    type: '"inline" | "sticky"',
    default: '"inline"',
    description:
      "What becomes of a picture beside the steps where there are less than 48rem: every step shows its own under its text, or the one stays at the top.",
  },
  line: {
    type: "number",
    default: "0.5",
    description:
      "How far down the view a step has to come to be the one that is read, from 0 to 1. Where the picture stays above the steps, only the room below it counts.",
  },
};

const stageProps: PropDocs<Pick<ScrollStoryStageProps, "children">> = {
  children: {
    type: "ReactNode | ((value: string, index: number) => ReactNode)",
    description:
      "The picture: one for all steps, or a function that draws it for the step that is read.",
  },
};

const stepProps: PropDocs<Pick<ScrollStoryStepProps, "value">> = {
  value: { type: "string", required: true, description: "Its name, once in the story." },
};

export default {
  kind: "effect",
  id: "scroll-story",
  title: "Scroll Story",
  description: "Steps of text scroll past a picture that stays and follows along.",
  category: "interactive-effects",
  keywords: [
    "scrollytelling",
    "sticky scroll",
    "scroll steps",
    "product tour",
    "feature walkthrough",
    "narrative",
  ],
  imports: ["ScrollStory", "ScrollStoryStage", "ScrollStoryStep", "ScrollStorySteps"],
  usage: `const pictures = { sow: "/sow.jpg", wait: "/wait.jpg", cut: "/cut.jpg" };

export function Harvest() {
  return (
    <ScrollStory>
      <ScrollStorySteps>
        <ScrollStoryStep value="sow">Rye goes into the ground in October.</ScrollStoryStep>
        <ScrollStoryStep value="wait">Under the snow it waits for March.</ScrollStoryStep>
        <ScrollStoryStep value="cut">In August it is as high as you are.</ScrollStoryStep>
      </ScrollStorySteps>
      <ScrollStoryStage>
        {(step) => <img src={pictures[step as keyof typeof pictures]} alt="" />}
      </ScrollStoryStage>
    </ScrollStory>
  );
}`,
  clientUsage: true,
  notes: [
    {
      id: "words",
      title: "The words carry it",
      text: "Nobody is told when the picture changes. What matters in it has to stand in the step's own text too.",
    },
    {
      id: "one-picture",
      title: "One picture that moves",
      text: 'The picture is given a new step and isn\'t drawn anew, so a chart goes from one view to the next by itself. Only on a narrow screen, with `narrow="inline"`, each step has a copy that keeps its own step. Give nothing in it an `id` of its own.',
    },
    {
      id: "own-components",
      title: "Steps in components of your own",
      text: "The story reads the names of its steps from what stands in it, also from a list that you map. It can't look into a component of your own. If your steps are inside one, set `defaultValue`, and draw the picture by its first argument and not by the number.",
    },
    {
      id: "nothing-sticks",
      title: "If the picture doesn't stay",
      text: "Nothing sticks inside an element with `overflow: hidden` or `auto` that doesn't scroll itself. Use `overflow: clip` there, which cuts off in the same way.",
    },
  ],
  examples: ["scroll-story-tour", "scroll-story-chart", "scroll-story-behind"],
  exampleTitles: {
    "scroll-story-tour": "A tour of a product",
    "scroll-story-chart": "A chart that gains a line with each step",
    "scroll-story-behind": "Cards over a picture",
  },
  props: [
    { component: "ScrollStory", rows: storyProps, inherits: renderNote("div") },
    { component: "ScrollStoryStage", rows: stageProps, inherits: renderNote("div") },
    {
      component: "ScrollStoryStep",
      rows: stepProps,
      inherits: { ...renderNote("div"), text: "Also takes any li attribute. More on render in" },
    },
  ],
  variables: [
    {
      name: "--glowyx-scroll-story-gap",
      default: "40svh",
      description: "The air between two steps.",
      part: "scroll-box>ol",
    },
    {
      name: "--glowyx-scroll-story-height",
      default: "100svh",
      description: "How high the picture behind the steps is, with the bars above it.",
      part: "scroll-box>div",
    },
  ],
  panel: { controls: { ScrollStory: { line: { range: [0.2, 0.8, 0.1] }, value: false } } },
  size: {
    limit: 2_800,
    why: "It tells the reader's own scrolling from that of a new value, of the Tab key and of a window that comes back, and has the picture in three places.",
  },
  variants: {
    axes: {
      side: ["start", "end"],
      layout: ["beside", "behind"],
      narrow: ["inline", "sticky"],
    },
    except: [
      {
        when: { layout: ["behind"], narrow: ["sticky"] },
        why: "Behind the steps the picture has the same place on every screen.",
      },
    ],
  },
  accessibility:
    'The steps are an ordered list, and all of their text is in the page and can be read at any time. The one that is read has `aria-current="step"`. Coming to a link in a step with the Tab key makes that step the current one. The page scrolls as it always does, by wheel, finger, keys and scroll bar.',
  motion:
    "Nothing moves by itself. With reduced motion a new `value` goes to its step without a glide, and colours change at once. Whether the picture moves when it is given another step is up to what you put there.",
} as const satisfies Item;
