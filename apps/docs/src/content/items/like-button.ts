import type { LikeButtonOwnProps, LikeButtonProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<LikeButtonOwnProps> = {
  count: {
    type: "number | null",
    description:
      "The number, shown exactly as you give it, the visitor's own like included. 0 shows no number, and so does null, for one that you don't know yet.",
  },
  defaultCount: {
    type: "number",
    description:
      "The number before the first press. The button then moves it by one itself. With defaultPressed it has the visitor's own like in it already.",
  },
  icon: {
    type: '"heart" | "star" | "bookmark" | "thumb"',
    default: '"heart"',
    description: "What is drawn, and the colour it takes when it is chosen.",
  },
  label: {
    type: "string",
    default: '"Like"',
    description:
      "What a press does. It is the button's name for screen readers, together with the number.",
  },
  showBurst: {
    type: "boolean",
    default: "true",
    description: "A small burst of light when somebody chooses it.",
  },
  variant: {
    type: '"ghost" | "outline"',
    default: '"ghost"',
    description: "outline has a border and a background of its own.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "32, 40 or 44px high.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the number. Default: the visitor's.",
  },
  format: {
    type: "Intl.NumberFormatOptions",
    default: '{ notation: "compact" }',
    description: "How the number is written. Shortened by default, so that 12,400 is 12K.",
  },
};

const likeButtonProps = {
  pressed: {
    type: "boolean",
    description: "Whether it is chosen, when you control it.",
  },
  defaultPressed: {
    type: "boolean",
    default: "false",
    description: "Whether it is chosen at the start.",
  },
  onPressedChange: {
    type: "(pressed, details) => void",
    description:
      "Runs on each press with the new state. details.cancel() leaves everything as it was.",
  },
  ...ownProps,
  disabled: {
    type: "boolean",
    default: "false",
    description: "Dims the button and takes it out of use.",
  },
} satisfies Partial<PropDocs<LikeButtonProps>>;

export default {
  kind: "component",
  id: "like-button",
  title: "Like Button",
  description: "A like with its count, that answers at once and can be taken back.",
  category: "forms",
  keywords: ["heart", "favourite", "favorite", "upvote", "star", "bookmark", "reaction", "counter"],
  imports: ["LikeButton"],
  usage: "<LikeButton defaultCount={128} />",
  picture: { example: "like-button-icons" },
  examples: [
    "like-button-basic",
    "like-button-saved-by-a-server",
    "like-button-icons",
    "like-button-on-a-card",
  ],
  exampleTitles: {
    "like-button-saved-by-a-server": "Saved by a server",
    "like-button-icons": "Star, thumb and bookmark",
    "like-button-on-a-card": "On a card that is a link",
  },
  notes: [
    {
      id: "count",
      title: "count or defaultCount",
      text: "With `defaultCount` the button counts for you: give it the number you loaded, and `defaultPressed` if the visitor's own like is among them. If you hold `pressed` yourself, it has to be right from the first render, since a like that is loaded later would be counted once more. With `count` it shows your number and never changes it, so add the visitor's like yourself. Take `count` when the number or the visitor's like arrives later, or changes while people watch.",
      code: "// The button counts\n<LikeButton defaultCount={post.likes} defaultPressed={post.likedByMe} />\n\n// You count\n<LikeButton count={likes} pressed={liked} onPressedChange={save} />",
    },
    {
      id: "failed",
      title: "When saving fails",
      text: "Set `pressed` back. The number follows if it came from `defaultCount`, and nothing bursts, since a burst only ever answers a press. `useOptimisticValue` does the setting back, and sends only the last state when somebody presses quickly.",
    },
    {
      id: "links",
      title: "Beside a link, never in one",
      text: "A button inside a link is invalid HTML, and a press on it would open the page as well. For a card that is a link as a whole, use Link Overlay: the button stays above the link's surface.",
    },
    {
      id: "colour",
      title: "Another colour",
      text: "The chosen icon and the ring around it take the colour of one variable. Keep it at 3:1 or more beside what is behind it. The star has a lighter fill, which is `--glowyx-like-button-fill`.",
      code: '<LikeButton className="[--glowyx-like-button-chosen:var(--success)]" />',
    },
  ],
  props: [
    {
      component: "LikeButton",
      rows: likeButtonProps,
      inherits: everyPropOf("toggle", "Base UI Toggle"),
    },
  ],
  variants: {
    axes: {
      icon: ["heart", "star", "bookmark", "thumb"],
      variant: ["ghost", "outline"],
      size: ["sm", "md", "lg"],
      count: ["with", "without"],
      state: ["off", "on", "disabled"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "To the button." },
    { keys: "Enter or Space", action: "Likes, or takes the like back. Focus stays on the button." },
  ],
  accessibility:
    "A toggle button, which screen readers announce as pressed or not. Its name is the label and the number as it is shown, such as Like 12K, and the full number is its description. Keep the label the same in both states: Unlike and pressed together say the opposite of what is meant. In a list, name what is liked. The changed number isn't announced, since the person made it. Chosen is a filled shape as well as a colour.",
  motion:
    "The icon dips and fills in 260 ms, a ring and six specks fly out for half a second, and the digits that change roll up or down. The burst starts at most once in 300 ms and stays inside the button's height. With reduced motion everything changes at once, without a burst.",
  size: {
    limit: 3100,
    why: "The burst, the count that rolls and the words for a screen reader are one button.",
  },
  variables: [
    {
      name: "--glowyx-like-button-radius",
      type: "radius",
      default: "var(--glowyx-radius-control, calc(var(--radius) * 4))",
      description: "The corner.",
    },
    {
      name: "--glowyx-like-button-fill",
      type: "color",
      default:
        "color-mix(in oklab, var(--glow-2, oklch(0.7 0.19 30)) calc(88% + var(--glow-dark, 0) * 12%), var(--foreground))",
      description: "The icon once it is pressed, whichever `icon` it is.",
      part: "heart-toggle-icon",
    },
  ],
} as const satisfies Item;
